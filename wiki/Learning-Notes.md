# Learning Notes

- **Annotating is not validating.** In `main`, JSON starts at
  `unknown`. A successful `safeParse` gives us a typed
  `PluginManifest`. Even then, TypeScript sees `version` as a string;
  the runtime validator is what checks its syntax.
- **Defaults distinguish input and output.** A service may omit
  `autostart` in JSON. The parsed TypeScript service always has a
  boolean there. An editor schema should describe what the user writes.
- **Narrow before accessing variant fields.** `result.ok` establishes
  that the result has a manifest, while `manifest.kind === "theme"`
  establishes that the manifest has `darkMode`.
- **ESM specifiers describe the emitted file.** With `NodeNext`,
  the CLI imports `./manifest.js` in TypeScript so Node can resolve it
  after compilation.

Try the [compile-time exercises](../lessons/02-narrow-by-kind.md) next.
