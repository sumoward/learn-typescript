# 1. Validate at the boundary

Read `main` in [the CLI](../src/cli.ts) alongside `validateManifest`
in [the schema module](../src/manifest.ts). Parsing checks JSON
syntax, not the manifest's shape. Assigning the result to
`unknown` prevents TypeScript code from using properties without
first proving what is there.

```ts
const input: unknown = JSON.parse(text);
const result = validateManifest(input);
if (result.ok) {
  console.log(result.manifest.id);
} else {
  console.log(result.issues);
}
```

Once Zod accepts the input, `z.infer<typeof manifestSchema>` gives
you the type of the parsed **output** without duplicating the object
definition. It does not prove that every string of that type is
valid: a version still has to match the SemVer rule at runtime.

## Try it

1. Copy `examples/valid-manifest.json`. Make it a service: change
   `kind` to `"service"` and `entryPoint` to `"scripts/run.sh"`, and
   remove `refreshIntervalSeconds`. Leave out `autostart`.
2. Run `node dist/cli.js --json path/to/your-copy.json`. The output
   includes `"autostart": false` even though your input does not.
3. Run `node dist/cli.js --schema`. Find the service branch:
   `autostart` has a default but is not in `required`. JSON Schema
   describes the input and does not have to insert that default;
   Zod inserts it at runtime.
4. Replace the version with `"1.2.3-01"` and run the CLI again.
   The file is still JSON, but the manifest is rejected. Neither
   of these experiments executes the script named in `entryPoint`.
