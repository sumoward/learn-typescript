#!/usr/bin/env node
import { constants } from "node:fs";
import { lstat, open, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describeManifest, manifestJsonSchema, validateManifest, type ValidationResult } from "./manifest.js";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface Options {
  json: boolean;
  schema: boolean;
  root: string | undefined;
  files: string[];
}

type ParsedArgs =
  | { kind: "run"; options: Options }
  | { kind: "help" }
  | { kind: "error"; error: string };

type FileReport = { file: string } & (
  | ValidationResult
  | { ok: false; previewProblem: string }
  | { ok: false; error: string }
);

function parseArgs(argv: string[]): ParsedArgs {
  const options: Options = { json: false, schema: false, root: undefined, files: [] };
  const args = argv.values();
  for (const arg of args) {
    if (arg === "--json") options.json = true;
    else if (arg === "--schema") options.schema = true;
    else if (arg === "--root") {
      const value = args.next().value;
      if (!value || value.startsWith("-")) {
        return { kind: "error", error: "--root needs a directory argument" };
      }
      options.root = value;
    } else if (arg === "--help" || arg === "-h") {
      return { kind: "help" };
    } else if (arg === "--") {
      options.files.push(...args);
      break;
    } else if (arg !== "-" && arg.startsWith("-")) {
      return { kind: "error", error: `unknown option: ${arg}` };
    } else {
      options.files.push(arg);
    }
  }

  if (options.schema && (options.json || options.root !== undefined || options.files.length > 0)) {
    return { kind: "error", error: "--schema must be used on its own" };
  }
  if (!options.schema && options.files.length === 0) {
    return { kind: "error", error: "no manifest files given" };
  }
  if (options.files.filter((file) => file === "-").length > 1) {
    return { kind: "error", error: "standard input (-) may only be read once" };
  }
  return { kind: "run", options };
}

const USAGE = `Usage: omarchy-plugin-validator [--json] [--root <plugin-dir>] <manifest.json> [...]
       omarchy-plugin-validator --schema
       cat manifest.json | omarchy-plugin-validator -

Use -- before a filename starting with "-".
Exit codes: 0 valid, 1 validation failed, 2 usage, invalid JSON or I/O error.`;

async function readInput(file: string): Promise<string> {
  if (file !== "-") return readFile(file, "utf8");
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    if (!Buffer.isBuffer(chunk)) throw new TypeError("expected binary standard input");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

type PreviewProblem = { message: string; exitCode: 1 | 2 };

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function hasErrorCode(cause: unknown, codes: readonly string[]): boolean {
  return cause instanceof Error && "code" in cause &&
    typeof cause.code === "string" && codes.includes(cause.code);
}

async function checkPreviewOnDisk(root: string): Promise<PreviewProblem | undefined> {
  const path = join(root, "preview.png");
  const notRegular = { message: `${path} must be a regular file, not a symlink`, exitCode: 1 } as const;
  try {
    if (!(await lstat(path)).isFile()) return notRegular;
    const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      if (!(await handle.stat()).isFile()) return notRegular;
      const header = Buffer.alloc(PNG_SIGNATURE.length);
      const { bytesRead } = await handle.read(header, 0, header.length, 0);
      if (bytesRead !== header.length || !header.equals(PNG_SIGNATURE)) {
        return { message: `${path} does not have a PNG signature`, exitCode: 1 };
      }
    } finally {
      await handle.close();
    }
  } catch (cause) {
    if (hasErrorCode(cause, ["ENOENT", "ENOTDIR"])) return { message: `${path} is missing`, exitCode: 1 };
    if (hasErrorCode(cause, ["ELOOP", "EISDIR"])) return notRegular;
    return { message: `cannot read ${path}: ${errorMessage(cause)}`, exitCode: 2 };
  }
}

function escapeCharacter(character: string): string {
  return `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`;
}

function terminalText(text: string): string {
  return text.replace(/[\p{Cc}\p{Bidi_Control}\u2028\u2029]/gu, escapeCharacter);
}

function printJson(value: unknown): void {
  console.log(JSON.stringify(value, null, 2)
    .replace(/[\u007f-\u009f\p{Bidi_Control}\u2028\u2029]/gu, escapeCharacter));
}

function printReport(result: FileReport): void {
  if ("error" in result) {
    console.error(`error: ${terminalText(result.error)}`);
  } else if (!result.ok) {
    console.log(`INVALID ${terminalText(result.file)}`);
    if ("previewProblem" in result) console.log(`  previewImage: ${terminalText(result.previewProblem)}`);
    else for (const issue of result.issues) {
      console.log(`  ${terminalText(issue.path)}: ${terminalText(issue.message)}`);
    }
  } else {
    console.log(`OK      ${terminalText(describeManifest(result.manifest))}`);
    for (const warning of result.warnings) console.log(`  warning: ${terminalText(warning)}`);
  }
}

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs(argv);
  if (parsed.kind === "help") {
    console.log(USAGE);
    return 0;
  }
  if (parsed.kind === "error") {
    console.error(`error: ${terminalText(parsed.error)}\n${USAGE}`);
    return 2;
  }
  const { files, json, root, schema } = parsed.options;
  if (schema) {
    printJson(manifestJsonSchema());
    return 0;
  }

  let exitCode = 0;
  const report: FileReport[] = [];
  const emit = (result: FileReport, code: 0 | 1 | 2): void => {
    exitCode = Math.max(exitCode, code);
    if (json) report.push(result);
    else printReport(result);
  };

  for (const file of files) {
    let text: string;
    try {
      text = await readInput(file);
    } catch (cause) {
      emit({ file, ok: false, error: `cannot read ${file}: ${errorMessage(cause)}` }, 2);
      continue;
    }

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch (cause) {
      emit({ file, ok: false, error: `${file} is not valid JSON: ${errorMessage(cause)}` }, 2);
      continue;
    }

    const result = validateManifest(data);
    const previewProblem = result.ok && root !== undefined ? await checkPreviewOnDisk(root) : undefined;
    if (previewProblem !== undefined) {
      emit({ file, ok: false, previewProblem: previewProblem.message }, previewProblem.exitCode);
    } else {
      emit({ file, ...result }, result.ok ? 0 : 1);
    }
  }

  if (json) printJson(report);
  return exitCode;
}

process.exitCode = await main(process.argv.slice(2));
