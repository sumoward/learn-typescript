# Learn TypeScript

My learning and showcase space for TypeScript.

## First sample: omarchy-plugin-validator

A typed validator and CLI for Omarchy plugin manifests, built
2026-12-19 (Day 3 of my 63-day learn-repo sample-app series).

- One Zod schema is both the runtime validator and, via `z.infer`,
  the source of the TypeScript types — they cannot drift apart.
- Plugin `kind` (`bar-widget` / `panel` / `service` / `theme`) is a
  discriminated union: each kind accepts only its own fields and
  entry-point extension, and switches over it are checked exhaustive.
- Checks the marketplace lesson of December 2026: `preview.png` at
  the repository root — and with `--root`, that the file exists and
  really is a PNG.
- `--schema` exports JSON Schema; `--json` and exit codes 0/1/2 make
  it scriptable. 12 Vitest tests, strict `tsc`.

Run it: `npm install && npm run build && node dist/cli.js examples/valid-manifest.json`

## Pages

- [Ideas](Ideas) — extension ideas found while building
- [AI-Lessons-Learned](AI-Lessons-Learned) — what the AI got wrong, what TypeScript taught
- [Build-Log](Build-Log) — short build log

Seed pages live in `wiki/` in the repository until published here.
