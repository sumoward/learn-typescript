import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
const valid = fileURLToPath(new URL("../examples/valid-manifest.json", import.meta.url));
const invalid = fileURLToPath(new URL("../examples/invalid-manifest.json", import.meta.url));
const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");

function run(args: string[], options: { cwd?: string; input?: string } = {}) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    timeout: 5000,
    ...options,
  });
  if (result.error) throw result.error;
  return result;
}

describe("built validator CLI", () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "omarchy-validator-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it("handles help and standalone schema export", () => {
    expect(run(["--help"])).toMatchObject({ status: 0, stdout: expect.stringContaining("Usage:") });
    const schema = run(["--schema"]);
    expect(schema.status).toBe(0);
    expect(JSON.parse(schema.stdout)).toHaveProperty("oneOf");
  });

  it.each([
    [["--root", "--json", valid], "--root needs a directory argument"],
    [["--json"], "no manifest files given"],
    [["--schema", valid], "--schema must be used on its own"],
    [["-", "-"], "standard input (-) may only be read once"],
    [["-v"], "unknown option: -v"],
  ] as const)("reports usage error for %j", (args, diagnostic) => {
    expect(run([...args])).toMatchObject({ status: 2, stderr: expect.stringContaining(diagnostic) });
  });

  it("parses stdin and treats a dash-prefixed argument after -- as a filename", () => {
    const input = readFileSync(valid, "utf8");
    writeFileSync(join(directory, "-plugin.json"), input);
    const result = run(["--json", "-", "--", "-plugin.json"], { cwd: directory, input });
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject([{ file: "-", ok: true }, { file: "-plugin.json", ok: true }]);
  });

  it("reports every input in a mixed batch, with usage or I/O failures taking precedence", () => {
    const malformed = join(directory, "malformed.json");
    const absent = join(directory, "absent.json");
    writeFileSync(malformed, "not JSON");
    const result = run(["--json", invalid, malformed, absent, valid]);
    expect(result.status).toBe(2);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toMatchObject([
      { file: invalid, ok: false, issues: expect.any(Array) },
      { file: malformed, ok: false, error: expect.stringContaining("is not valid JSON") },
      { file: absent, ok: false, error: expect.stringContaining("cannot read") },
      { file: valid, ok: true },
    ]);
  });

  it("prints warnings without failing and escapes controls without changing the JSON data", () => {
    const input = readFileSync(valid, "utf8")
      .replace("Meeting HUD", "Meeting\\nHUD\\u009b")
      .replace('"notifications"', '"shell"');
    const text = run(["-"], { input });
    expect(text.status).toBe(0);
    expect(text.stdout).toContain("Meeting\\u000aHUD\\u009b");
    expect(text.stdout).toContain('warning: permission "shell"');
    const json = run(["--json", "-"], { input });
    expect(json.stdout).not.toContain("\u009b");
    expect(JSON.parse(json.stdout)).toMatchObject([{ manifest: { name: "Meeting\nHUD\u009b" } }]);
  });

  it("accepts a regular file with the PNG signature", () => {
    writeFileSync(join(directory, "preview.png"), pngSignature);
    const result = run(["--root", directory, valid]);
    expect(result).toMatchObject({ status: 0, stdout: expect.stringContaining("OK      ") });
  });

  it("reports a missing preview as invalid in both output modes", () => {
    const text = run(["--root", directory, valid]);
    expect(text).toMatchObject({ status: 1, stdout: expect.stringContaining("INVALID ") });
    expect(text.stdout).not.toContain("OK      ");
    const json = run(["--json", "--root", directory, valid]);
    expect(json.status).toBe(1);
    expect(JSON.parse(json.stdout)).toMatchObject([
      { file: valid, ok: false, previewProblem: expect.stringContaining("is missing") },
    ]);
  });

  it("rejects a wrong or truncated PNG signature", () => {
    const path = join(directory, "preview.png");
    for (const bytes of [Buffer.from("not a PNG"), pngSignature.subarray(0, 4)]) {
      writeFileSync(path, bytes);
      expect(run(["--root", directory, valid])).toMatchObject({
        status: 1, stdout: expect.stringContaining("does not have a PNG signature"),
      });
    }
  });

  it("rejects a directory in place of a preview", () => {
    mkdirSync(join(directory, "preview.png"));
    expect(run(["--root", directory, valid])).toMatchObject({
      status: 1, stdout: expect.stringContaining("must be a regular file"),
    });
  });

  it.skipIf(process.platform === "win32")("rejects a symlink in place of a preview", () => {
    const image = join(directory, "image.png");
    writeFileSync(image, pngSignature);
    symlinkSync(image, join(directory, "preview.png"));
    expect(run(["--root", directory, valid])).toMatchObject({
      status: 1, stdout: expect.stringContaining("not a symlink"),
    });
  });
});
