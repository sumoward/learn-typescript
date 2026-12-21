# Learn TypeScript

My learning and showcase space for TypeScript.

## First sample: omarchy-plugin-validator

A typed validator and CLI for Omarchy plugin manifests, built
2026-12-19 (Day 3 of my 63-day learn-repo sample-app series).

- One Zod schema is both the runtime validator and, via `z.infer`,
  the source of the TypeScript types. Rules such as semantic versioning
  still run at runtime.
- Plugin `kind` (`bar-widget` / `panel` / `service` / `theme`) is a
  discriminated union: each kind accepts only its own fields and
  entry-point extension, and switches over it are checked exhaustive.
- Models the requirement that `preview.png` live at the repository
  root. With `--root` the CLI checks the file's PNG signature, not
  whether its image contents can be decoded.
- `--schema` exports JSON Schema; `--json` and exit codes 0/1/2 make
  it scriptable. Vitest covers both the schema and the built CLI, and
  strict `tsc` checks the example types.

Run it: `npm ci && npm run build && node dist/cli.js examples/valid-manifest.json`

## Pages

- [Setup and Build](Setup-and-Build.md) — run the CLI and checks
- [Topics and Structure](Topics-and-Structure.md) — where to find each TypeScript topic
- [Learning Notes](Learning-Notes.md) — what to look for as you read the code
- [AI Lessons Learned](AI-Lessons-Learned.md) — what the AI missed
- [Ideas](Ideas.md) — possible extensions
- [Build Log](Build-Log.md) — the original sample build

These pages live in `wiki/` so they can be reviewed together with the code.
