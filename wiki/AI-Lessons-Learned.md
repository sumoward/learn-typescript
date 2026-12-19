# AI Lessons Learned

What the AI got wrong, and what TypeScript taught, building
omarchy-plugin-validator on 2026-12-19.

## What the AI got wrong

- **Build output landed in `dist/src/cli.js`, not `dist/cli.js`.** The
  first `tsconfig.json` had `rootDir: "."` so tests typechecked too,
  which silently mirrored the whole tree into `dist/`. The tests all
  passed — Vitest runs the TypeScript directly — so only actually
  running the built CLI caught it. Fix: a `tsconfig.build.json`
  extending the base with `rootDir: "src"` and only `src/**` included.
  Lesson: "tests pass" is not "the artifact works"; run the thing you
  ship, the way a user runs it.
- **Assumed the manifest format.** There is no published official
  schema in hand, so the honest move was to label this a learning
  model in the README and code, capturing the one rule known for
  certain (root `preview.png`) rather than inventing authority.
- **Duplicate-permission check is masked when another permission is
  also invalid.** Zod runs the array element checks first; if one
  element is not in the enum, the `.refine` for duplicates never
  reports. The manifest is still rejected, but with one fewer issue
  than a human would list. Worth knowing before promising "all
  problems at once".

## What TypeScript taught

- **Types are erased; boundaries need runtime checks.** A manifest
  read from disk is `unknown`, not `PluginManifest`. Zod closes that
  gap, and `z.infer` means the type and the validator are the same
  definition — change one and the other follows.
- **Discriminated unions model "one of these shapes" exactly.** Each
  plugin kind carries only its own fields; `z.strictObject` rejects a
  theme field on a widget, and a `switch` with a `never` default makes
  adding a fifth kind a compile error everywhere it must be handled.
- **Strict flags find real bugs.** `noUncheckedIndexedAccess` forced
  handling of `argv[i]` possibly being `undefined`;
  `exactOptionalPropertyTypes` distinguishes "absent" from "present
  but undefined", which matters for JSON round-tripping.
- **`unknown` over `any` is the whole game** at an input boundary:
  `JSON.parse` returns `any`, so casting straight to `unknown` and
  validating keeps the unsoundness contained to one line.
- **NodeNext ESM has opinions**: relative imports need the `.js`
  extension even though the source is `.ts` — the specifier names the
  output file, not the source file.
