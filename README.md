# Learn TypeScript — Omarchy plugin data validator

I use this repository as my learning and showcase space for TypeScript.
The first finished sample is **omarchy-plugin-validator**: a typed
validator and CLI for Omarchy plugin manifests — the kind of messy-JSON
boundary where TypeScript earns its keep.

> Note: the manifest format here is a learning model, not a claim about
> the official marketplace schema. It captures the checks that bit in
> practice in December 2026, above all a `preview.png` at the repository
> root (250 plugins were delisted when that rule landed).

## What it checks

- `id` is kebab-case, `version` is semantic versioning
- `previewImage` is exactly `preview.png` (root, not `docs/…`)
- `permissions` come from a fixed set, with no duplicates; broad ones
  (`shell`, `filesystem-write`, `network` + `filesystem-read`) warn
- `kind` is one of `bar-widget`, `panel`, `service`, `theme` — a
  discriminated union, so each kind only accepts its own fields
  (a widget cannot carry a theme's `darkMode`) and its own entry-point
  extension (`.qml`, `.sh`/`.js`/`.py`, `.json`/`.conf`/`.toml`)
- with `--root <plugin-dir>`, that `preview.png` really exists there
  and really is a PNG (magic bytes, not just the name)

The TypeScript types and the runtime validator are one definition:
a [Zod](https://zod.dev) schema, with `z.infer` deriving the types.
`--schema` exports the same schema as JSON Schema for editors.

## Run it

```sh
npm install
npm run build
node dist/cli.js examples/valid-manifest.json
node dist/cli.js examples/invalid-manifest.json
node dist/cli.js --root /path/to/my-plugin manifest.json
node dist/cli.js --schema > manifest.schema.json
cat manifest.json | node dist/cli.js --json -
```

Exit codes: `0` every manifest valid, `1` a manifest was invalid (or a
`--root` preview check failed), `2` usage or I/O error. Warnings never
change the exit code.

## Terminal demo

```text
$ node dist/cli.js examples/valid-manifest.json
OK      omarchy-meeting-hud@1.2.0 — Meeting HUD: bar widget (MeetingHud.qml), 1 permission(s)

$ node dist/cli.js examples/invalid-manifest.json
INVALID examples/invalid-manifest.json
  id: id must be kebab-case, e.g. omarchy-meeting-hud
  version: version must be semantic versioning, e.g. 1.2.0
  previewImage: previewImage must be exactly "preview.png" at the repository root
  permissions.2: Invalid option: expected one of "notifications"|"network"|…
  entryPoint: a bar-widget entryPoint must be a .qml file
```

## Tests

```sh
npm run typecheck   # tsc, strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes
npm test            # vitest, 12 tests
```

CI is staged at [`docs/github-actions-ci.yml`](docs/github-actions-ci.yml);
move it to `.github/workflows/ci.yml` to enable it.

## Documentation

- Wiki: https://github.com/sumoward/learn-typescript/wiki
- AI lessons learned: https://github.com/sumoward/learn-typescript/wiki/AI-Lessons-Learned
- Ideas: https://github.com/sumoward/learn-typescript/wiki/Ideas

Seed pages for the wiki are kept in [`wiki/`](wiki/) in this repository
until they are published to the GitHub wiki.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Participation is covered by
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). For security issues, see
[SECURITY.md](SECURITY.md). Accessibility commitments are in
[ACCESSIBILITY.md](ACCESSIBILITY.md).

## Licence

MIT — see [LICENSE](LICENSE).
