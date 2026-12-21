# Learn TypeScript — Omarchy plugin data validator

I use this repository as my learning and showcase space for TypeScript.
The first finished sample is **omarchy-plugin-validator**: a typed
validator and CLI for Omarchy plugin manifests — the kind of messy-JSON
boundary where TypeScript earns its keep.

> Note: the manifest format here is a learning model, not a claim about
> the official marketplace schema. The example models the root
> `preview.png` requirement that motivated the project.

## What it checks

- `id` is kebab-case, `version` is semantic versioning
- `previewImage` is exactly `preview.png` (root, not `docs/…`)
- `permissions` come from a fixed set, with no duplicates; broad ones
  (`shell`, `filesystem-write`, `network` + `filesystem-read`) warn
- `kind` is one of `bar-widget`, `panel`, `service`, `theme` — a
  discriminated union, so each kind only accepts its own fields
  (a widget cannot carry a theme's `darkMode`) and its own entry-point
  extension (`.qml`, `.sh`/`.js`/`.py`, `.json`/`.conf`/`.toml`)
- `entryPoint` is a repository-relative path, such as `widgets/Clock.qml`:
  segments begin with an ASCII letter, digit or underscore and may also
  contain dots and hyphens; use `/` between segments
- `homepage`, if supplied, is an HTTP or HTTPS URL
- with `--root <plugin-dir>`, `preview.png` is a regular file with a PNG
  signature, not a symlink. This does not decode the image or check that
  the entry point exists. The validator never executes plugin code.

The TypeScript types and the runtime validator are one definition:
a [Zod](https://zod.dev) schema, with `z.infer` deriving the types.
`--schema` exports a JSON Schema for editor checks on input. Zod is
the authoritative runtime check: editors do not apply its trimming
or necessarily enforce URL formats the same way.

## Run it

Use Node.js 22.12+ on the 22.x line, or Node.js 24+ (CI runs 22 and 24).

```sh
npm ci
npm run build
node dist/cli.js examples/valid-manifest.json
node dist/cli.js examples/invalid-manifest.json
node dist/cli.js --root /path/to/my-plugin /path/to/my-plugin/manifest.json
node dist/cli.js --schema > manifest.schema.json
cat manifest.json | node dist/cli.js --json -
```

Exit codes: `0` every manifest valid, `1` a manifest or preview failed
validation, `2` usage error, invalid JSON or I/O error. For a batch,
the highest exit code wins. Warnings never change the exit code.
The same `--root` applies to the entire invocation; it does not change
how manifest file arguments are resolved. Use `--` before a filename
starting with a hyphen, and use `-` at most once to read from stdin.

With `--json`, stdout is an array in input order. Each item has a
`file` and an `ok` flag. Success includes `manifest` and `warnings`;
failure includes `issues` (manifest validation), `previewProblem`
(preview check) or `error` (read or parse error). Usage errors are
reported on stderr before any inputs are read.

## Terminal demo

```text
$ node dist/cli.js examples/valid-manifest.json
OK      omarchy-meeting-hud@1.2.0 — Meeting HUD: bar widget (MeetingHud.qml), 1 permission(s)

$ node dist/cli.js examples/invalid-manifest.json
INVALID examples/invalid-manifest.json
  id: id must be kebab-case, e.g. omarchy-meeting-hud
  version: version must be semantic versioning, e.g. 1.2.0
  previewImage: previewImage must be exactly "preview.png" at the repository root
  permissions.2: Invalid option: expected one of "notifications"|"network"|"filesystem-read"|"filesystem-write"|"shell"|"clipboard"|"audio"|"bluetooth"
  entryPoint: a bar-widget entryPoint must be a .qml file
```

## Tests

```sh
npm run typecheck   # tsc, strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes
npm test            # builds dist/, then runs manifest and built-CLI tests
```

[CI](.github/workflows/ci.yml) runs installation, type checking, build
and tests on pull requests and pushes to `master`.

## Documentation

- [Start the TypeScript lessons](lessons/README.md) for a guided tour and exercises.
- [Wiki home](wiki/Home.md), [setup](wiki/Setup-and-Build.md),
  [learning notes](wiki/Learning-Notes.md) and
  [AI lessons learned](wiki/AI-Lessons-Learned.md) are versioned with the code.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Participation is covered by
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). For security issues, see
[SECURITY.md](SECURITY.md). Accessibility commitments are in
[ACCESSIBILITY.md](ACCESSIBILITY.md).

## Licence

MIT — see [LICENSE](LICENSE).
