#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describeManifest, manifestJsonSchema, validateManifest } from "./manifest.js";

/**
 * Usage:
 *   omarchy-plugin-validator [--json] [--root <plugin-dir>] <manifest.json> [...]
 *   omarchy-plugin-validator --schema
 *   cat manifest.json | omarchy-plugin-validator -
 *
 * Exit codes: 0 = every manifest valid, 1 = a manifest was invalid,
 * 2 = usage or I/O error. Warnings never change the exit code.
 */

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface Options {
  json: boolean;
  schema: boolean;
  root: string | undefined;
  files: string[];
}

function parseArgs(argv: string[]): Options | { error: string } {
  const options: Options = { json: false, schema: false, root: undefined, files: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") options.json = true;
    else if (arg === "--schema") options.schema = true;
    else if (arg === "--root") {
      const value = argv[++i];
      if (value === undefined) return { error: "--root needs a directory argument" };
      options.root = value;
    } else if (arg === "--help" || arg === "-h") {
      return { error: "help" };
    } else if (arg !== undefined && arg.startsWith("--")) {
      return { error: `unknown option: ${arg}` };
    } else if (arg !== undefined) {
      options.files.push(arg);
    }
  }
  return options;
}

const USAGE = `Usage: omarchy-plugin-validator [--json] [--root <plugin-dir>] <manifest.json> [...]
       omarchy-plugin-validator --schema
       cat manifest.json | omarchy-plugin-validator -

Exit codes: 0 valid, 1 invalid manifest, 2 usage or I/O error.`;

async function readInput(file: string): Promise<string> {
  if (file !== "-") return readFile(file, "utf8");
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

/** With --root, also prove preview.png exists at the root and is really a PNG. */
async function checkPreviewOnDisk(root: string): Promise<string | undefined> {
  try {
    const bytes = await readFile(join(root, "preview.png"));
    if (bytes.length < PNG_SIGNATURE.length
        || !bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
      return `${join(root, "preview.png")} exists but is not a PNG file`;
    }
    return undefined;
  } catch {
    return `${join(root, "preview.png")} is missing — the marketplace requires a root preview image`;
  }
}

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs(argv);
  if ("error" in parsed) {
    if (parsed.error === "help") {
      console.log(USAGE);
      return 0;
    }
    console.error(`error: ${parsed.error}\n${USAGE}`);
    return 2;
  }
  if (parsed.schema) {
    console.log(JSON.stringify(manifestJsonSchema(), null, 2));
    return 0;
  }
  if (parsed.files.length === 0) {
    console.error(`error: no manifest files given\n${USAGE}`);
    return 2;
  }

  let exitCode = 0;
  const report: unknown[] = [];

  for (const file of parsed.files) {
    let text: string;
    try {
      text = await readInput(file);
    } catch (cause) {
      console.error(`error: cannot read ${file}: ${cause instanceof Error ? cause.message : String(cause)}`);
      return 2;
    }

    let data: unknown;
    try {
      data = JSON.parse(text) as unknown;
    } catch (cause) {
      console.error(`error: ${file} is not valid JSON: ${cause instanceof Error ? cause.message : String(cause)}`);
      return 2;
    }

    const result = validateManifest(data);
    const previewProblem = result.ok && parsed.root !== undefined
      ? await checkPreviewOnDisk(parsed.root)
      : undefined;

    if (parsed.json) {
      report.push({ file, ...result, ...(previewProblem ? { previewProblem } : {}) });
    } else if (!result.ok) {
      console.log(`INVALID ${file}`);
      for (const issue of result.issues) console.log(`  ${issue.path}: ${issue.message}`);
    } else {
      console.log(`OK      ${describeManifest(result.manifest)}`);
      for (const warning of result.warnings) console.log(`  warning: ${warning}`);
      if (previewProblem !== undefined) console.log(`  error: ${previewProblem}`);
    }

    if (!result.ok || previewProblem !== undefined) exitCode = 1;
  }

  if (parsed.json) console.log(JSON.stringify(report, null, 2));
  return exitCode;
}

process.exitCode = await main(process.argv.slice(2));
