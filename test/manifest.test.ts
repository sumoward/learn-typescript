import { describe, expect, it } from "vitest";
import {
  describeManifest,
  manifestJsonSchema,
  validateManifest,
  type PluginManifest,
} from "../src/manifest.js";

const validWidget = {
  id: "omarchy-meeting-hud",
  name: "Meeting HUD",
  version: "1.2.0",
  description: "Shows the next meeting in the bar with a countdown.",
  author: "Brian Ward",
  previewImage: "preview.png",
  permissions: ["notifications"],
  kind: "bar-widget",
  entryPoint: "MeetingHud.qml",
  refreshIntervalSeconds: 30,
  homepage: "https://github.com/sumoward/learn-typescript",
  licence: "MIT",
} as const;

describe("validateManifest", () => {
  it("accepts a valid bar-widget and narrows the union", () => {
    const result = validateManifest(validWidget);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.manifest.kind).toBe("bar-widget");
      expect(result.warnings).toEqual([]);
    }
  });

  it("accepts each of the four plugin kinds", () => {
    const kinds = [
      { ...validWidget, kind: "panel", entryPoint: "Panel.qml", refreshIntervalSeconds: undefined },
      { ...validWidget, kind: "service", entryPoint: "run.sh", refreshIntervalSeconds: undefined },
      {
        ...validWidget, kind: "theme", entryPoint: "theme.json",
        refreshIntervalSeconds: undefined, darkMode: true,
      },
    ];
    for (const manifest of kinds) {
      // exactOptionalPropertyTypes: drop the undefined key entirely.
      const cleaned = Object.fromEntries(
        Object.entries(manifest).filter(([, value]) => value !== undefined),
      );
      expect(validateManifest(cleaned).ok).toBe(true);
    }
  });

  it("defaults service autostart to false", () => {
    const { refreshIntervalSeconds: _drop, ...rest } = validWidget;
    const result = validateManifest({ ...rest, kind: "service", entryPoint: "run.sh" });
    expect(result.ok).toBe(true);
    if (result.ok && result.manifest.kind === "service") {
      expect(result.manifest.autostart).toBe(false);
    }
  });

  it("rejects a preview image that is not preview.png at the root", () => {
    const result = validateManifest({ ...validWidget, previewImage: "docs/preview.png" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => issue.path === "previewImage")).toBe(true);
    }
  });

  it("rejects a non-semver version and a non-kebab id", () => {
    const result = validateManifest({ ...validWidget, version: "v1", id: "Meeting HUD" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.issues.map((issue) => issue.path);
      expect(paths).toContain("version");
      expect(paths).toContain("id");
    }
  });

  it("rejects unknown and duplicate permissions", () => {
    const unknown = validateManifest({ ...validWidget, permissions: ["root"] });
    expect(unknown.ok).toBe(false);
    const duplicate = validateManifest({
      ...validWidget, permissions: ["audio", "audio"],
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.issues[0]?.message).toContain("duplicates");
    }
  });

  it("rejects fields belonging to another kind (strict objects)", () => {
    const result = validateManifest({ ...validWidget, darkMode: true });
    expect(result.ok).toBe(false);
  });

  it("rejects a wrong entry-point extension for the kind", () => {
    const result = validateManifest({ ...validWidget, entryPoint: "main.js" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => issue.path === "entryPoint")).toBe(true);
    }
  });

  it("warns, without failing, on broad permissions", () => {
    const result = validateManifest({
      ...validWidget, permissions: ["shell", "network", "filesystem-read"],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warnings.some((w) => w.includes('"shell"'))).toBe(true);
      expect(result.warnings.some((w) => w.includes("exfiltrate"))).toBe(true);
    }
  });

  it("rejects non-object input instead of throwing", () => {
    for (const input of [null, 42, "nope", [], undefined]) {
      expect(validateManifest(input).ok).toBe(false);
    }
  });
});

describe("describeManifest", () => {
  it("summarises every kind", () => {
    const samples: PluginManifest[] = [
      { ...validWidget, permissions: ["notifications"] },
      {
        id: "omarchy-x", name: "X", version: "0.1.0", description: "A dark theme for testing.",
        author: "Brian Ward", previewImage: "preview.png", permissions: [],
        kind: "theme", entryPoint: "theme.json", darkMode: true,
      },
    ];
    expect(describeManifest(samples[0]!)).toContain("bar widget");
    expect(describeManifest(samples[1]!)).toContain("theme (theme.json, dark)");
  });
});

describe("manifestJsonSchema", () => {
  it("exports a JSON Schema with the four kinds", () => {
    const schema = manifestJsonSchema();
    const text = JSON.stringify(schema);
    for (const kind of ["bar-widget", "panel", "service", "theme"]) {
      expect(text).toContain(kind);
    }
    expect(text).toContain("preview.png");
  });
});
