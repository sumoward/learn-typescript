# Topics and Structure

| Start here | What to look for |
| --- | --- |
| [`src/manifest.ts`](../src/manifest.ts), `manifestSchema` | Compose strict Zod objects and infer a discriminated union with `z.infer`. |
| [`src/manifest.ts`](../src/manifest.ts), `describeManifest` | Narrow on `kind`; use `never` to catch a missing branch. |
| [`src/cli.ts`](../src/cli.ts), `main` | Treat JSON and caught exceptions as `unknown`; narrow results before using them. |
| [`test/manifest.test.ts`](../test/manifest.test.ts), “manifest types” | Check a mapped type, a conditional type, a generic type predicate and `satisfies`. |
| [`test/cli.test.ts`](../test/cli.test.ts) | Test the JavaScript you built, its streams and its exit codes. |

The [guided lessons](../lessons/README.md) put these pieces in reading order.
