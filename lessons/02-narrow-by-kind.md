# 2. Narrow by kind

In [`describeManifest`](../src/manifest.ts), all variants share an
`entryPoint`, but only a theme has `darkMode`. Switching on the
literal `kind` lets TypeScript narrow automatically. The assignment
to `never` in the default branch fails if you add a case to the
schema and forget to describe it.

If the kind comes from a caller, a generic type predicate can
preserve that relationship. The “manifest types” test in
[`test/manifest.test.ts`](../test/manifest.test.ts) checks this example:

```ts
type ManifestByKind = {
  [Kind in PluginKind]: Extract<PluginManifest, { kind: Kind }>;
};

function isKind<Kind extends PluginKind>(
  manifest: PluginManifest, kind: Kind,
): manifest is ManifestByKind[Kind] {
  return manifest.kind === kind;
}
```

The mapped type builds one property per kind. The conditional
utility `Extract` keeps only union members assignable to the shape
`{ kind: Kind }`. The predicate tells TypeScript what the runtime
comparison proves; for a call with `"theme"`, the true branch knows
about `darkMode`.

## Try it

1. In the “manifest types” test, use `isKind(result.manifest, "service")`
   in place of the theme guard. Observe the type error when the test
   tries to access `darkMode`: the guard now narrows to a service.
2. Restore the guard, then remove `darkMode` from the object literal
   checked with `satisfies PluginManifest`. The compiler rejects the
   incomplete theme without running the tests. Put it back and
   note that `theme.kind` is still the literal type `"theme"`.
3. Restore your edits. Use the CLI to validate a JSON theme without
   `darkMode`. That error comes from Zod, not from `satisfies`, which
   is erased when TypeScript emits JavaScript.
