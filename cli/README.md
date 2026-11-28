# keendocs

CLI for keen-docs content bundles: validate a doc set locally, pack it into a zip, and publish it to a
keen-docs server. The bundle format and the server contract are in
[`../docs/content-bundle.md`](../docs/content-bundle.md).

## Install

Not on npm yet. From this folder:

```bash
npm install
npm link        # puts `keendocs` on your PATH
```

Requires Node 18+.

## Commands

```bash
keendocs validate [--dir <path>] [--variant <code>]
keendocs pack     [--dir <path>] [--variant <code>] [--out <file>]
keendocs publish  [--target <name|url>] [--api-key <key>] [--variant <code>] [--dir <path>] [--dry-run]
keendocs --help | --version        # `keendocs <command> --help` for one command
```

- `validate` checks the structure without touching the network and lists every problem it finds.
- `pack` validates, then writes `dist/keendocs-<docSet>.zip` (or `dist/keendocs-<docSet>-<variant>.zip`
  with `--variant`).
- `publish` validates, packs in memory, uploads to `<url>/api/doc-sets/upload`, and prints the verdict
  for each variant. `--dry-run` asks the server to check everything without writing. Exits non-zero on
  any 4xx/5xx.
- `--variant <code>` packs the doc-set-wide files plus that one line. Nav pages still resolve against
  every variant listed in `doc-set.json`, because the server keeps the lines you don't publish.

## Config

`keendocs.json` (checked in) is found by walking up from the current directory:

```json
{
  "docSet": "docs",
  "targets": {
    "prod":  { "url": "https://docs.keenmate.dev" },
    "local": { "url": "http://localhost:4000" }
  },
  "defaultTarget": "local"
}
```

`.keendocs.json` next to it (gitignored) deep-merges on top and holds API keys:

```json
{ "targets": { "prod": { "apiKey": "..." } } }
```

`~/.keendocs.json` holds user defaults beneath both. The CLI reads only `docSet`, `targets`,
`defaultTarget` and `apiKey` and ignores other keys, such as `themes` in the keen-docs server repo.

- **Doc set folder:** `--dir`, then `docSet` (relative to `keendocs.json`), then the current directory
  if it contains `doc-set.json`, then `./docs`.
- **Target:** `--target` (a name from `targets` or a literal http(s) URL), then `KEENDOCS_URL`, then
  `defaultTarget`.
- **API key:** `--api-key`, then the target's `apiKey`, then the top-level `apiKey`, then
  `KEENDOCS_API_KEY`.

## Bundle layout

```
doc-set.json            identity, packages, variants, defaultVariant, settings
nav.json                the sidebar tree
assets/**               doc-set-wide files
shared/**.md            doc-set-wide pages (the hidden `shared` variant)
<variant>/variant.json  title, maturity, appliesTo, sortOrder
<variant>/**.md         pages; slug = path without .md
<variant>/assets/**     variant files
```

Folders not listed in `doc-set.json` `variants` are skipped, so a draft line can sit in the repo.
Dotfiles and OS junk are ignored. The zip also gets a generated `manifest.json` with per-file sha256
checksums and rolled-up `contentSha` / `variantShas`.

## Development

```bash
npm test        # node:test
node bin/keendocs.js validate --dir test/fixtures/basic
```
