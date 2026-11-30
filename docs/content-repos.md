# Content repos — writing and publishing a component's docs

A component's documentation lives in its **own content-only repo**, a sibling named
`<component>-docs` (e.g. [`../web-commandpalette-docs`](../../web-commandpalette-docs)). It holds
markdown, JSON and assets — never Elixir; extensions are installed in keen-docs. It publishes
itself with the `keendocs` CLI. The wire format and the server's checks are specified in
[content-bundle.md](./content-bundle.md); this page is the author's workflow.

Related: [authoring.md](./authoring.md) (page syntax) · [demos.md](./demos.md) (live demos).

## Layout

```
web-commandpalette-docs/
  keendocs.json            targets + where the doc set lives ("docSet": "docs")
  .keendocs.json           your API key — gitignored, never committed
  docs/
    doc-set.json           identity, packages, default variant, listed variants, settings
    nav.json               the sidebar (sections, page leaves, url leaves)
    assets/                doc-set-wide assets → /:set/_assets/…
    shared/                pages common to every version → the hidden `shared` variant (optional)
    1.x/                   one folder per version line ("variant"), name = author's choice
      variant.json         title, maturity, appliesTo, sortOrder, hidden
      index.md             pages; folders give nested slugs (guides/search.md → /:set/1.x/guides/search)
      assets/              per-version assets → /:set/1.x/_assets/…
```

### doc-set.json

```jsonc
{
  "code": "web-commandpalette",            // URL segment and identity
  "title": "Web Command Palette",
  "kind": "component",
  "description": "…",
  "home": "index",
  "packages": [{ "ecosystem": "npm", "name": "@keenmate/web-commandpalette", "primary": true }],
  "defaultVariant": "1.x",
  "variants": ["1.x"],                     // only listed folders are published; others are drafts
  "settings": {                            // whitelisted keys only (content-bundle.md §5)
    "author": "KeenMate", "repository": "https://github.com/…",
    "theme": { "accent": "#6d28d9", "logo": "assets/logo.svg" },   // logo: accepted, not rendered yet (theming.md)
    "layout": { "container": "fluid", "content": "readable" },
    "header_links": [{ "label": "GitHub", "url": "https://github.com/…", "icon": "github" }],
    "footer": { "copyright": "© KeenMate. MIT-licensed.", "links": [] }
  }
}
```

### variant.json

`maturity` ∈ `stable rc beta alpha nightly`. `appliesTo` takes npm-style ranges (`^1.0.0-rc01`,
`~2.1.0`, `2.x`, `2.1.x`, exact, `x.y.z-pre*`), expanded to half-open bounds so `/resolve` can map
an installed version to the right docs.

### nav.json

```jsonc
[
  { "section": "Guides", "items": [
    { "label": "Search", "page": "guides/search" },          // a page in the reader's version
    { "label": "Changelog", "page": "shared:changelog" },     // a page in shared/
    { "label": "Source ↗", "url": "https://github.com/…" }   // an external link (http(s) or /…)
  ]}
]
```

One nav serves every version: a leaf the reader's version doesn't have (and a section left empty
by that) is hidden rather than linking to a 404.

## Workflow

```bash
# once: the CLI from a keen-docs checkout (not on npm yet)
cd ../keen-docs/cli && npm install && npm link

# once per content repo: your key (dev server key is dev-publish-key)
echo '{ "apiKey": "dev-publish-key" }' > .keendocs.json

keendocs validate                 # local checks, no network; reports every problem at once
keendocs publish --dry-run        # the server's full ingest, rolled back — shows what would change
keendocs publish                  # one transaction; prints per-version stored / unchanged / removed
keendocs publish --variant 1.x    # only one line; others untouched, the default kept
```

The local dev server must be running (`make dev` in keen-docs → http://localhost:4000). After
publishing, the set is at `/<code>` and each page at `/<code>/<variant>/<slug>`.

Publishing is idempotent and diffed by sha: an unchanged file writes nothing, a removed page or
asset is pruned, the nav is rewritten only when it changed. Re-publishing an untouched repo reports
`unchanged` — a quick way to confirm a move or a refactor changed nothing.

## Shipping a pre-release build

When the docs describe a version npm doesn't have yet (web-commandpalette documents rc03; npm has
rc02, whose API differs), copy the component's built `dist/*.js` into the variant's `assets/` and
load it same-origin from each page's front matter
(`cdn.script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"`, see [demos.md](./demos.md)).
Once the release is on npm, switch to `cdn.script: "dist/…"` + `version:` and delete the copy.

## Checklist for a new content repo

1. `git init -b prod` a `<component>-docs` sibling; `.gitignore` → `.keendocs.json`, `dist/`.
2. `keendocs.json` with a `local` target; `docs/doc-set.json`, `nav.json`, one variant folder.
3. Pages: front matter `title` + `description`, and `uses` / `version` / `cdn` on demo pages.
4. Demo data as JSON under the variant's `assets/data/`; demos `fetch` it with the component's `signal`.
5. `keendocs validate` → `publish --dry-run` → `publish`; check the pages in a browser, light and dark.
6. Creating the GitHub remote is an outward-facing step — confirm with the owner first.

## Current content repos

| Repo | Doc set | Notes |
|---|---|---|
| [`examples/example-component`](../examples/example-component) (in keen-docs) | `example-component` | the format's test fixture: two versions, nested slugs, shared page, assets, url leaf |
| [`../web-commandpalette-docs`](../../web-commandpalette-docs) | `web-commandpalette` | first real one: 5 pages, 4 live demos with `:::controls`, rc03 build shipped as an asset; local git only (no remote yet) |
