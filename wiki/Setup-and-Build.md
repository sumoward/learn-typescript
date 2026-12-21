# Setup and Build

Use Node.js 22.12+ on the 22.x line or Node.js 24+. From the checkout:

```sh
npm ci
npm run typecheck
npm test
node dist/cli.js examples/valid-manifest.json
```

`npm test` builds the CLI first. To compile without running tests,
use `npm run build`. The build puts the runnable entry point at
`dist/cli.js`; the separate type-check command checks tests as well
as application code. There is no separate lint command.

For an editor schema, run `node dist/cli.js --schema > manifest.schema.json`.
See the [README](../README.md#run-it) for stdin, JSON reports and exit codes.
