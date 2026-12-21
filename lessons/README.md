# Learn TypeScript with the plugin validator

Follow one JSON file from input to output. If you're new to the
repository, [set up the project](../wiki/Setup-and-Build.md) first.

1. [Validate at the boundary](01-validate-at-the-boundary.md):
   `unknown`, Zod, inference, and the difference between input and output.
2. [Narrow by kind](02-narrow-by-kind.md): discriminated unions,
   exhaustive switches, generics, conditional and mapped types,
   type predicates, and `satisfies`.

After each exercise, run `npm run typecheck` and `npm test`. A
compiler error and a validator error tell you different things.
