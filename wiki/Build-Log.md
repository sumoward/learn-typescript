# Build Log

## 2026-12-19 — Day 3: omarchy-plugin-validator

- Picked `learn-typescript` next in the 63-day plan (Day 1 learn-rust,
  Day 2 learn-go). Verified the repo was scaffold-only at `5c26e99`
  before building; no duplicate work.
- Built `src/manifest.ts` (Zod schema, discriminated union on plugin
  kind, warnings for broad permissions, JSON Schema export) and
  `src/cli.ts` (files or stdin, `--json`, `--schema`, `--root` preview
  check, exit codes 0/1/2).
- 12 Vitest tests pass; `tsc` clean under strict +
  `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`.
- Caught and fixed the `dist/src/` layout bug by running the built CLI
  (see AI-Lessons-Learned). Demo output in the README is real.
- Added `ACCESSIBILITY.md` (the one missing community-standards file);
  README rewritten; wiki Home/Ideas/AI-Lessons-Learned/Build-Log seeds
  updated in `wiki/`. CI staged at `docs/github-actions-ci.yml`
  (automation cannot write workflow files).
- Next: Day 4, learn-kotlin.
