import { z } from "zod";

/**
 * A learning model of an Omarchy plugin manifest.
 *
 * This is deliberately not claimed to be the official marketplace schema.
 * It captures the checks that mattered in practice in December 2026 —
 * notably a preview image at the repository root — in a form where the
 * TypeScript types and the runtime validator come from one definition.
 */

export const PERMISSIONS = [
  "notifications",
  "network",
  "filesystem-read",
  "filesystem-write",
  "shell",
  "clipboard",
  "audio",
  "bluetooth",
] as const;

export const permissionSchema = z.enum(PERMISSIONS);
export type Permission = z.infer<typeof permissionSchema>;

/** Permissions that deserve a second look before a plugin is published. */
const BROAD_PERMISSIONS: ReadonlySet<Permission> = new Set(["shell", "filesystem-write"]);

const semver = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const kebabId = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const entryPointPath = z.string().regex(
  /^(?:[A-Za-z0-9_][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_][A-Za-z0-9_.-]*$/,
  "entryPoint must be a repository-relative path using letters, digits, underscores, dots, hyphens and /",
);

const base = {
  id: z.string().regex(kebabId, "id must be kebab-case, e.g. omarchy-meeting-hud"),
  name: z.string().trim().min(2).max(60),
  version: z.string().regex(semver, "version must be semantic versioning, e.g. 1.2.0"),
  description: z.string().trim().min(10).max(200),
  author: z.string().trim().min(1).max(80),
  // The marketplace lesson: the preview image lives at the repo root.
  previewImage: z.literal("preview.png", {
    error: "previewImage must be exactly \"preview.png\" at the repository root",
  }),
  permissions: z
    .array(permissionSchema)
    .max(PERMISSIONS.length)
    .refine((perms) => new Set(perms).size === perms.length, {
      message: "permissions must not contain duplicates",
    })
    .meta({ uniqueItems: true }),
  homepage: z
    .url()
    .regex(/^[Hh][Tt][Tt][Pp][Ss]?:\/\//, "homepage must be an HTTP or HTTPS URL")
    .meta({ format: "uri" })
    .optional(),
  licence: z.literal("MIT").optional(),
};

/**
 * A discriminated union on `kind`: each plugin kind carries only the
 * fields that make sense for it, and the compiler narrows on `kind`.
 */
export const manifestSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base,
    kind: z.literal("bar-widget"),
    entryPoint: entryPointPath.regex(/\.qml$/, "a bar-widget entryPoint must be a .qml file"),
    refreshIntervalSeconds: z.number().int().min(1).max(3600).optional(),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("panel"),
    entryPoint: entryPointPath.regex(/\.qml$/, "a panel entryPoint must be a .qml file"),
    width: z.number().int().min(200).max(2000).optional(),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("service"),
    entryPoint: entryPointPath
      .regex(/\.(sh|js|py)$/, "a service entryPoint must end in .sh, .js or .py"),
    autostart: z.boolean().default(false),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("theme"),
    entryPoint: entryPointPath
      .regex(/\.(json|conf|toml)$/, "a theme entryPoint must end in .json, .conf or .toml"),
    darkMode: z.boolean(),
  }),
]);

export type PluginManifest = z.infer<typeof manifestSchema>;
export type PluginKind = PluginManifest["kind"];

export interface ValidationIssue {
  path: string;
  message: string;
}

/** The result is itself a discriminated union: check `ok`, then narrow. */
export type ValidationResult =
  | { ok: true; manifest: PluginManifest; warnings: string[] }
  | { ok: false; issues: ValidationIssue[] };

function warningsFor(manifest: PluginManifest): string[] {
  const warnings: string[] = [];
  for (const permission of manifest.permissions) {
    if (BROAD_PERMISSIONS.has(permission)) {
      warnings.push(
        `permission "${permission}" is broad — justify it in the README before publishing`,
      );
    }
  }
  if (manifest.permissions.includes("network") && manifest.permissions.includes("filesystem-read")) {
    warnings.push("network + filesystem-read together can exfiltrate files; double-check both are needed");
  }
  if (manifest.homepage === undefined) {
    warnings.push("no homepage set — marketplace listings convert better with one");
  }
  if (manifest.licence === undefined) {
    warnings.push("no licence declared in the manifest");
  }
  if (manifest.kind === "bar-widget" && manifest.refreshIntervalSeconds !== undefined
      && manifest.refreshIntervalSeconds < 5) {
    warnings.push("refreshIntervalSeconds under 5s can drain laptop battery");
  }
  return warnings;
}

/**
 * Validate untrusted JSON. The input is `unknown`, never `any`: nothing
 * is assumed until Zod has checked it, after which the value is fully typed.
 */
export function validateManifest(input: unknown): ValidationResult {
  const parsed = manifestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.length > 0 ? issue.path.join(".") : "(root)",
        message: issue.message,
      })),
    };
  }
  return { ok: true, manifest: parsed.data, warnings: warningsFor(parsed.data) };
}

/** One-line human summary; the switch is exhaustive thanks to the union. */
export function describeManifest(manifest: PluginManifest): string {
  const kindDetail = ((): string => {
    switch (manifest.kind) {
      case "bar-widget":
        return `bar widget (${manifest.entryPoint})`;
      case "panel":
        return `panel (${manifest.entryPoint})`;
      case "service":
        return `service (${manifest.entryPoint}, autostart: ${manifest.autostart ? "yes" : "no"})`;
      case "theme":
        return `theme (${manifest.entryPoint}, ${manifest.darkMode ? "dark" : "light"})`;
      default: {
        // If a fifth kind is ever added, this line stops compiling.
        const exhaustive: never = manifest;
        return String(exhaustive);
      }
    }
  })();
  return `${manifest.id}@${manifest.version} — ${manifest.name}: ${kindDetail}, ` +
    `${manifest.permissions.length} permission(s)`;
}

/** Describe the input JSON, before Zod applies defaults or trims strings. */
export function manifestJsonSchema() {
  return z.toJSONSchema(manifestSchema, { io: "input" });
}
