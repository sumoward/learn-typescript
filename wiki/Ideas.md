# Ideas

Extension ideas discovered while building omarchy-plugin-validator:

1. **Check a whole plugin directory, not just a manifest** — verify the
   entry-point file exists, `preview.png` dimensions are sane (decode
   the PNG IHDR header), and a README/LICENSE are present.
2. **Batch mode over all my Omarchy plugins** — point it at a folder of
   plugin repos and get one table: which listings would survive the
   preview-image rule today.
3. **Fix-it mode (`--fix`)** — rename `screenshot.png` to `preview.png`,
   normalise the id to kebab-case, sort and dedupe permissions; print a
   diff, never write without `--write`.
4. **Editor integration** — publish the exported JSON Schema and add a
   `$schema` key to manifests so VS Code validates while typing.
5. **Permission justification field** — require a one-line reason for
   `shell` / `filesystem-write`, turning today's warning into data the
   marketplace could display.
6. **Property-based tests** — generate random manifests with fast-check
   and assert the validator never throws and round-trips valid input.
7. **Compare against the real marketplace schema** if/when Omarchy
   publishes one, and diff the two models to see what this learning
   model missed.
