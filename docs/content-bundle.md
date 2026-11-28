# Content bundle — format, publish, ingest

**Status: implemented (2026-11-29)** — CLI in [`cli/`](../cli), server in `KeenDocs.Publish.*` +
`KeenDocs.Web.PublishApi`, worked example in [`examples/example-component`](../examples/example-component).
Roadmap items 3–5 in
[`DESIGN.md §9`](../DESIGN.md). The reference target is `../web-multiselect-showcase` converted to
keen-docs (see "Worked example" below).

## What is already decided (DESIGN.md §4, §8)

- Content repos are **pure data**: markdown + manifests + assets. No server code, ever.
- **Folder per doc line**, not per patch (`2.0.0/` covers `^2.0.0` via `appliesTo`).
- `keendocs publish` (Node, npm `@keenmate/keendocs`) packs and uploads with an **API key**, mirroring
  `pure-admin-cli`'s `themes publish`: zip → multipart POST → server content-hash dedup →
  `updated`/`unchanged`; HTTP **426** gates outdated CLIs.
- Storage is the existing `public.*` schema: `doc_set → doc_variant → document`, bytes in the
  content-addressed `content_blob`, written only through the idempotent `ensure_*` functions.
- The P4 spike proved the dedup: an unchanged republish writes nothing; a new version that shares a
  page stores only the changed blobs.

## 1. The content repo

One repo (or one folder in the component's own repo) = **one doc set**.

```
keendocs.json              project file: where the doc set lives + publish targets (checked in)
.keendocs.json             per-machine override: API keys, local targets (gitignored)
docs/
  doc-set.json             the doc set: identity, packages, variants, settings
  nav.json                 the sidebar tree (one per doc set)
  assets/                  doc-set-wide files: logo, favicon, images
  shared/                  doc-set-wide pages (changelog, migration) → the hidden `shared` variant
    changelog.md
    migration-v1-v2.md
  2.0.0/                   one folder per doc line; folder name = variant code
    variant.json
    index.md
    getting-started.md
    features/basic.md      slug "features/basic"
    assets/                variant-scoped files: demo data, CEM, helper modules
      samples.js
      custom-elements.json
  3.0.0-rc1/
    variant.json
    …
```

**File naming.** `keendocs.json` is "this project's keendocs config" in every repo that has one: the
server repo declares installed themes in it, a content repo declares its doc set and targets. Same
role as `pureadmin.json`. The per-unit files get their own names (`doc-set.json`, `variant.json`), and
the packed zip carries a generated `manifest.json` (checksums). That resolves the
`manifest.json`-vs-`keendocs.json` mismatch between DESIGN.md and the P4 spike.

### `keendocs.json` (project file)

```json
{
  "docSet": "docs",
  "targets": {
    "prod":  { "url": "https://docs.keenmate.dev" },
    "local": { "url": "http://localhost:4000" }
  },
  "defaultTarget": "prod"
}
```

`.keendocs.json` deep-merges on top and holds `apiKey` per target. Key resolution, as in pure-admin-cli:
`--api-key` → target `apiKey` → top-level `apiKey` → `KEENDOCS_API_KEY`.

### `doc-set.json`

```json
{
  "code": "web-multiselect",
  "title": "Web MultiSelect",
  "kind": "component",
  "description": "A lightweight, themeable multi-select web component.",
  "home": "index",
  "packages": [{ "ecosystem": "npm", "name": "@keenmate/web-multiselect", "primary": true }],
  "defaultVariant": "2.0.0",
  "variants": ["2.0.0", "3.0.0-rc1"],
  "settings": {
    "author": "KeenMate",
    "site_url": "https://web-multiselect.keenmate.dev",
    "repository": "https://github.com/keenmate/web-multiselect",
    "theme": { "id": "cobalt2", "logo": "assets/logo.svg", "favicon": "assets/logo.svg" },
    "layout": { "container": "fluid", "content": "readable" },
    "header_links": [{ "label": "GitHub", "url": "https://github.com/keenmate/web-multiselect", "icon": "github" }],
    "footer": { "copyright": "© KeenMate. MIT-licensed.", "links": [] },
    "head_assets": []
  }
}
```

- `settings` is passed to `ensure_doc_set` as-is: it is the same jsonb the seed writes today, so
  nothing in the renderer changes.
- `defaultVariant` is declared **once** here rather than as an `isDefault` flag in every
  `variant.json`, so two variants can never both claim it.
- `variants` is the explicit list of folders to publish. A folder not listed is not published, so a
  draft line can sit in the repo.

### `variant.json`

```json
{
  "title": "v2",
  "maturity": "stable",
  "appliesTo": ["^2.0.0"],
  "sortOrder": 200
}
```

- The folder name is the code. `appliesTo` holds npm-style ranges; the **server** expands them into
  `{range, from, to}` (DESIGN §8), so the CLI and the server can't disagree on semver.
- `shared/` needs no `variant.json`: it is always the hidden `shared` variant (`show_in_path=false`).
  A guide doc set (`kind: guide`) uses a single folder with `"hidden": true` → the `main` variant.

### `nav.json`

```json
[
  { "section": "Project", "items": [
    { "label": "Overview",  "page": "index" },
    { "label": "Changelog", "page": "shared:changelog" },
    { "label": "Migration v1 → v2", "page": "shared:migration-v1-v2" }
  ]},
  { "section": "Features", "items": [
    { "label": "Basic usage", "page": "features/basic" },
    { "label": "Data & API",  "page": "features/data-api" }
  ]},
  { "label": "Builder ↗", "url": "https://examples.web-multiselect.keenmate.dev/examples-builder.html" }
]
```

- Explicit, not derived from folder order or front matter: array order **is** `sort_order`.
- `page` is a slug resolved against the variant being read (the DB model: nav is per doc set);
  `shared:<slug>` pins a leaf to the `shared` variant.
- `url` leaves are external links (`doc_nav.url`; http(s) or site-relative only, enforced in SQL).
- A page that a variant doesn't have is hidden from that variant's sidebar (needs checking in
  `View.sidebar_html`).

### Pages

```markdown
---
title: Basic usage
description: Single and multiple selection, badges, counters.
keywords: [multiselect, badges]
---
```

- **`title` is required** and comes from front matter. Today the seed passes title and front matter
  separately and they have already drifted (the `shared` pages store `{}`), so ingest parses the front
  matter itself and passes both to `ensure_document`.
- Slug = path below the variant folder, without `.md`, `/`-separated (`features/basic`).
- Everything else in front matter (`uses`, `cdn`, `apps`, …) is stored in `frontmatter` jsonb as today.

### Assets

Files under `assets/` (doc-set-wide or per-variant) are served at
`/:set/_assets/<path>` and `/:set/:variant/_assets/<path>`, with a content type from a fixed
extension whitelist (`KeenDocs.Publish.AssetTypes` — images, json/csv/txt, js/css, fonts, pdf; any
other type fails validation), `nosniff`, the blob sha as ETag, and SVGs under a `sandbox` CSP.
Pages reference them by those absolute URLs for now
(`/example-component/2.x/_assets/data/items.json`). **Not built yet:** resolving a relative
`assets/…` reference against the page's own variant, so a page can be copied to the next line
without editing its links.

Stored in `public.doc_asset (doc_set_id, doc_variant_id null, path, content_sha → content_blob)`,
so assets get the same per-file dedup as pages. Images, demo data, helper JS modules and the component's `custom-elements.json` all live
there.

## 2. Publish (CLI)

```
keendocs validate [--dir <path>]                         check structure locally, no network
keendocs pack [--variant 2.x] [--out <file>]             write the zip (dist/keendocs-<set>[-<variant>].zip)
keendocs publish [--target local] [--variant 2.x] [--dry-run]
```

1. Read `keendocs.json` (+ `.keendocs.json`, + `~/.keendocs.json` beneath), resolve the target
   (`--target` name or URL → `KEENDOCS_URL` → `defaultTarget`) and the API key (`--api-key` → the
   target's `apiKey` → top-level `apiKey` → `KEENDOCS_API_KEY`).
2. Validate locally, reporting every problem at once: JSON shapes, every `variants` folder exists,
   every nav `page` exists in at least one variant on disk, every page has a `title`, slugs and asset
   paths are safe. Unlisted variant folders are skipped (drafts); anything else unexpected is an error.
3. Pack a **zip** (`yazl`, fixed entry timestamps — the same folder always packs to the same bytes):
   the docs/ tree at the zip root plus a generated `manifest.json`:

   ```json
   { "format": 1, "cliVersion": "0.1.0", "docSet": "example-component", "variants": ["2.x", "1.x"],
     "files": { "2.x/index.md": "sha256:<hex>", "…": "…" },
     "contentSha": "sha256:<hex>",
     "variantShas": { "2.x": "sha256:<hex>", "1.x": "sha256:<hex>", "shared": "sha256:<hex>" } }
   ```

   A rolled-up sha is sha256 over the `<path>\0sha256:<hex>` lines of its files, sorted by path
   (byte order) and joined with `\n`: `contentSha` over every file but the manifest, `variantShas.<v>`
   over the files under `<v>/` (and `shared/`).
4. `POST /api/doc-sets/upload` multipart, the zip in field `bundle`, `Authorization: Bearer <key>`,
   `X-Keendocs-Cli-Version`.
5. Print the per-variant verdict and counts; exit non-zero on any 4xx/5xx.

`--variant 2.0.0` publishes the doc set files plus only that line, so releasing a patch never touches
the other lines.

## 3. Ingest (server)

`POST /api/doc-sets/upload`:

- `401 {error}` for a missing or wrong key (`config :keen_docs, KeenDocs.Publish, api_keys:`; the
  `FILL_ME_UP` sentinel is never accepted); `426 {error, minVersion}` for an outdated CLI;
  `422 {errors: [...]}` for a bundle that fails validation or ingest (nothing written);
  `400` when the `bundle` field is missing.
- `?dryRun=1` runs the whole ingest and rolls back, so the report is exactly what a publish would do.

`KeenDocs.Publish.Bundle.open/1` (pure — no DB, no disk) does the §5 checks: zip entries listed
before extraction, files extracted in memory, every sha and both rolled-up shas verified against the
manifest, strict JSON shapes, the settings whitelist, URL schemes, and every page parsed and
**rendered** with `KeenMarkdown.render` so a broken page never goes live.

`KeenDocs.Publish.Ingest.run/2` then writes it **in one DB transaction** (`KeenDocs.Repo.transaction/1`):

1. `ensure_doc_set` (identity + settings) and `ensure_doc_set_package` per package.
2. Set-wide `assets/`, then `shared/` (the hidden `shared` variant), then each bundled variant
   (`ensure_doc_variant` with its expanded `appliesTo`, the default flag, and its `variantShas` entry
   as `content_sha`). Pages and assets are diffed by sha against `list_documents` / `list_doc_assets`:
   an unchanged sha writes nothing, a new or changed one is ensured.
3. If the default variant isn't in this bundle (a `--variant` publish), it must already exist; it
   keeps the default flag.
4. Nav: every `page` leaf must exist once the bundle is written (a `shared:` leaf in shared/, any
   other in some variant — including lines published earlier), else the whole publish rolls back
   with a 422. The nav is rewritten only when it differs.
5. **Prune.** A published variant is authoritative: pages and assets in the DB but not in the bundle
   are deleted. Variants not in the bundle are left alone. The nav is replaced as a whole.
   (`delete_document` / `delete_doc_asset` / `delete_doc_nav`, diffed against `list_documents` /
   `list_doc_assets`.) Blobs are never deleted at ingest
   (other variants may share them); `delete_unreferenced_content_blobs` is a separate maintenance job.

Response: `200 {verdict: "updated"|"unchanged", dry_run, doc_set, assets: {stored, unchanged,
removed}, shared: {verdict, pages}, variants: {"2.x": {verdict, pages: {stored, unchanged, removed},
assets: {…}}}, nav: {nodes, changed}}`.

The sidebar hides a nav leaf the reader's version doesn't have (and a section left empty by that),
so one nav can describe several lines whose page sets differ.

Auth for now is one configured API key (as in P4). Per-doc-set keys and the `auth.*` permission +
`public.journal` audit come with auth (DESIGN §8).

## 4. Worked example — `web-multiselect-showcase`

The showcase today: SvelteKit + svelte-docs, 22 pages as `+page.svelte`, nav in `+layout.server.ts`,
one version (pinned `^2.5.0`), no server calls. Mapping onto the bundle:

| Showcase | Bundle |
|---|---|
| `+layout.server.ts` site title, author, url, analytics | `doc-set.json` `settings` (analytics → `head_assets`) |
| `navigation.main` (Home, Getting Started, Features ×13, API ×7, external Builder link) | `nav.json` (needs `url` leaves) |
| `/features` and `/api` redirect stubs | dropped: nav sections need no page |
| 22 pages of HTML-in-Svelte prose | `2.0.0/*.md` |
| `ShowcaseSection` (3 named columns) | `:::showcase` / `:::columns` |
| `CodeBlock` npm / pnpm / yarn side by side | **tabbed code** (roadmap #2) |
| `DemoPlayground` ×31: live element + declared controls + generated snippet | **new `:::playground` directive** (controls as data) |
| `setup(el)` + shared `samples.ts` (technologies, countries, foodTree, 15k dataset) | `:::run` importing `assets/samples.js` |
| theming page (CSS-variable sliders), logging page (registry state) | `:::run` + markup, or an `:::app` island |
| API pages from hand-kept `api-data.ts` | `:::api{tag}` from `assets/custom-elements.json` (P6 spike; the package already ships it) |
| `api/migration` | `shared/migration-v1-v2.md` |
| Bootstrap theme | dropped: keen-docs theme |

So the **format** carries the whole showcase. The **content** conversion additionally needs three
keen-docs features: tabbed code, `:::playground`, and a productized `:::api`. The playground is the
big one (31 instances), and it is a directive, not a format concern.

## 5. Safety — a bundle is untrusted input until it passes ingest

DESIGN §6 trusts content because it arrives through the API-keyed CLI. That covers *who* may
publish; it does not make the bytes safe to parse. Ingest treats every bundle as hostile:

- **The zip:** reject absolute paths, `..` segments, symlinks and duplicate entries (zip-slip);
  cap the entry count, each entry's size and the total uncompressed size (zip bombs); unzip in
  memory, never to disk. Only the known layout is accepted; an unexpected top-level entry fails the
  bundle.
- **Manifests (`doc-set.json`, `variant.json`, `nav.json`, `manifest.json`):** strict JSON, validated
  against a schema with unknown keys rejected. `settings` keys are whitelisted the way the theme render
  contract is — bounded data, never code.
- **`custom-elements.json`:** parsed as data only, size-capped, schema-checked. Every string from it
  (names, types, descriptions, defaults) is rendered **escaped**; descriptions that carry markdown go
  through the markdown renderer with raw HTML **off**, so a `<script>` or `onerror=` in a JSDoc comment
  becomes text. Nothing from the manifest is ever evaluated, and it never reaches a `<script>` or a
  `style=` attribute.
- **URLs** (nav `url`, `header_links`, `footer.links`, `head_assets`): `https:` / `http:` / relative
  only; `javascript:`, `data:` and `vbscript:` are rejected.
- **Assets:** served with a content-type from a fixed extension whitelist and
  `X-Content-Type-Options: nosniff`; SVGs are served as images (or sanitized), never inline-able as
  markup. A bundle can't add a file type the server doesn't know.
- **Pages:** markdown and `:::demo` / `:::run` markup *are* executable by design (that is what a live
  demo is), and that is exactly what the API key vouches for. This is the existing XSS open question in
  DESIGN §7; nothing in the bundle widens it.

## 6. Decisions

1. **Nested slugs — yes.** `features/basic` is a real slug; the router and `get_document` lookup learn
   multi-segment slugs so the showcase's URLs survive the move.
2. **Version folder naming — the author's choice, revisit after real use.** The folder name is the
   variant code (URL segment + version-picker label). The showcase starts as one `2.x/` line with
   `appliesTo: ["^2.0.0"]` and "since" notes for minor additions. If it doesn't hold up, a separate URL
   label in `variant.json` can decouple the folder name from what the reader sees.
3. **CEM ships in the bundle** (`<line>/assets/custom-elements.json`, copied by the CLI from the
   component's build output) — deterministic, offline, exactly what was published. Treated as untrusted
   data (§5). Before `:::api` replaces the showcase's hand-kept `api-data.ts`, compare the two: if the
   manifest lacks the "since" versions or the security notes, add them to the component's JSDoc.

## 7. Still open

1. **Where demo data lives**: variant `assets/` vs doc-set `assets/`. Both are allowed; it's a content
   decision per doc set.
2. **Hub content** (`site`, `site_page`, `site_nav`) gets its own, smaller bundle kind later; out of
   scope here.
