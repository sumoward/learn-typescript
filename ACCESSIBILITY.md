# Accessibility

omarchy-plugin-validator is a command-line tool. Accessibility commitments:

- Results are never colour-only — in fact there is no colour at all.
  Every manifest is labelled in words (`OK` / `INVALID`), warnings and
  errors are prefixed in words, and `--json` gives the same result in
  machine-readable form.
- Exit codes are documented (0 valid, 1 validation failed, 2 usage,
  invalid JSON or I/O error)
  so scripts and assistive tooling never have to parse prose.
- Error messages name the exact field (`previewImage`, `permissions.2`)
  and say what was expected, in plain language, without stack traces.
- The demo in the README is text, not a screenshot, so it can be read
  by a screen reader and copied into a terminal.
- Documentation uses headings, lists and code blocks that render well
  with assistive technology.

Found an accessibility problem? Please open an issue — it will be
treated as a bug.
