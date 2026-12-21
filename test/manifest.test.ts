import { describe, expect, expectTypeOf, it } from "vitest";
import {
  describeManifest,
  manifestJsonSchema,
  validateManifest,
  type PluginKind,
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

  it.each(["1.2.3-01", "1.2.3-a..b", "1.2.3+.", "1.2.3+build."])(
    "rejects malformed semantic version %s",
    (version) => {
      expect(validateManifest({ ...validWidget, version })).toMatchObject({
        ok: false, issues: [expect.objectContaining({ path: "version" })],
      });
    },
  );

  it("accepts prerelease and build identifiers", () => {
    expect(validateManifest({ ...validWidget, version: "1.2.3-alpha.1+001" }).ok).toBe(true);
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

  it.each(["/widgets/Main.qml", "C:/widgets/Main.qml", "../Main.qml", "widgets/../Main.qml",
    "./Main.qml", "widgets//Main.qml", "widgets\\Main.qml", "widgets/Bad\nName.qml"])(
    "rejects a non-repository-relative or malformed entry point: %j",
    (entryPoint) => {
      expect(validateManifest({ ...validWidget, entryPoint })).toMatchObject({
        ok: false, issues: [expect.objectContaining({ path: "entryPoint" })],
      });
    },
  );

  it("accepts a nested entry point", () => {
    expect(validateManifest({ ...validWidget, entryPoint: "widgets/v2/Main.qml" }).ok).toBe(true);
  });

  it("requires a web URL when a homepage is present", () => {
    expect(validateManifest({ ...validWidget, homepage: "mailto:brian@example.com" }).ok).toBe(false);
    expect(validateManifest({ ...validWidget, homepage: "https://" }).ok).toBe(false);
    expect(validateManifest({ ...validWidget, homepage: "HTTPS://example.com" }).ok).toBe(true);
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
      {
        ...validWidget, kind: "panel", entryPoint: "Panel.qml", permissions: [],
      },
      {
        ...validWidget, kind: "service", entryPoint: "run.sh", permissions: [], autostart: false,
      },
    ];
    expect(describeManifest(samples[0]!)).toContain("bar widget");
    expect(describeManifest(samples[1]!)).toContain("theme (theme.json, dark)");
    expect(describeManifest(samples[2]!)).toContain("panel (Panel.qml)");
    expect(describeManifest(samples[3]!)).toContain("service (run.sh, autostart: no)");
  });
});

describe("manifest types", () => {
  type ManifestByKind = {
    [Kind in PluginKind]: Extract<PluginManifest, { kind: Kind }>;
  };

  function isKind<Kind extends PluginKind>(
    manifest: PluginManifest, kind: Kind,
  ): manifest is ManifestByKind[Kind] {
    return manifest.kind === kind;
  }

  it("narrows the union using a kind passed to a generic type guard", () => {
    const { refreshIntervalSeconds: _drop, ...rest } = validWidget;
    const theme = {
      ...rest, kind: "theme", entryPoint: "theme.json", permissions: [], darkMode: true,
    } satisfies PluginManifest;
    expectTypeOf(theme.kind).toEqualTypeOf<"theme">();
    const result = validateManifest(theme);
    if (!result.ok || !isKind(result.manifest, "theme")) throw new Error("expected a theme");
    expectTypeOf(result.manifest).toEqualTypeOf<ManifestByKind["theme"]>();
    expect(result.manifest.darkMode).toBe(true);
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

  it("describes strict input objects, unique permissions and the service default", () => {
    const schema = manifestJsonSchema();
    const service = schema.oneOf?.find((branch) => {
      const kind = branch.properties?.kind;
      return typeof kind === "object" && kind.const === "service";
    });
    expect(service).toMatchObject({
      additionalProperties: false,
      properties: {
        autostart: { type: "boolean", default: false },
        permissions: { uniqueItems: true },
        entryPoint: { allOf: [expect.any(Object), { pattern: "\\.(sh|js|py)$" }] },
      },
    });
    expect(service?.required).not.toContain("autostart");
  });
});
