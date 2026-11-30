# keen-docs — how it works

One document per logical block. Start with the map below, then read the block you are touching.
The vision and the decisions of record are in [`../DESIGN.md`](../DESIGN.md); what is built, block
by block, is in [`../FEATURES.md`](../FEATURES.md); working conventions in [`../CLAUDE.md`](../CLAUDE.md).

## The map

```
 content repo (../<component>-docs)          keen-docs (this repo)                         ../keen-docs-database
 ──────────────────────────────────          ─────────────────────                         ─────────────────────
 keendocs.json + docs/                        POST /api/doc-sets/upload
   doc-set.json, nav.json                       KeenDocs.Publish.Bundle  (validate zip)
   <variant>/*.md + assets/   ── keendocs ──▶   KeenDocs.Publish.Ingest  (one transaction) ──▶ public.* tables
                                publish                                                      + stored functions
                                                                                             (ensure_/get_/list_/delete_)
 reader's browser  ◀── HTML ──  GET /:set/*rest                                                    │
   <web-*> component (CDN/asset)  KeenDocs.Web.Router ─▶ KeenDocs.Content (generated wrappers) ◀───┘
   :::controls runtime             KeenMarkdown.render (../keen-markdown + keen-docs extensions)
   pure-css shell runtime          KeenDocs.Web.View  (shell: navbar, sidebar, panels, theme)
```

## Documents

| Block | Document | Read when |
|---|---|---|
| Writing pages | [authoring.md](./authoring.md) | writing or reviewing docs content; adding a directive |
| Live demos | [demos.md](./demos.md) | `:::demo` / `:::run` / `:::controls`, loading the component (`cdn_package`) |
| Page state | [page-state.md](./page-state.md) | `:::controls{state=…}` + `:::when`: content that depends on the reader's situation; the pin, URL state, print |
| Content repos | [content-repos.md](./content-repos.md) | creating a `<component>-docs` repo; the author's publish workflow |
| Publishing (format + server) | [content-bundle.md](./content-bundle.md) | the zip/manifest contract, the CLI, ingest, the safety checks |
| Database | [database.md](./database.md) | the content model, stored functions, `db-gen`, `Repo.transaction` |
| Web layer | [web-layer.md](./web-layer.md) | routes, the page render pipeline, navbar / sidebar / panels, static assets, the POC page |
| Theming | [theming.md](./theming.md) | pure-css tokens, theme packages and the render contract, dark mode, per-doc-set settings |
| Markup contract | [markup-contract.md](./markup-contract.md) | the class names the engine emits (partly stale — see its note) |
| Testing | [testing.md](./testing.md) | which suite covers what, how to run them, port / DB gotchas |

Also in `.claude/rules/` (loaded automatically when editing the matching files):
[database](../.claude/rules/database.md) · [frontend-runtime](../.claude/rules/frontend-runtime.md) ·
[config](../.claude/rules/config.md).

Historical / working notes (not references): [themes.md](./themes.md) (superseded by theming.md),
[2026-09-24-navbar-fit-and-search.md](./2026-09-24-navbar-fit-and-search.md),
[theme-stress-test-dhl.md](./theme-stress-test-dhl.md), [2026-11-30-page-state-plan.md](./2026-11-30-page-state-plan.md) (step 1 done, rest in discussion), and the upstream feedback files
[pure-css-feedback.md](./pure-css-feedback.md) / [pure-admin-feedback.md](./pure-admin-feedback.md).

## The repos

| Repo | Role |
|---|---|
| keen-docs (this) | the app: web layer, publish endpoint, docs-specific extensions, the `keendocs` CLI (`cli/`) |
| [`../keen-markdown`](../../keen-markdown) | the rendering engine (`KeenMarkdown`): parser, renderer, generic directives |
| [`../keen-docs-database`](../../keen-docs-database) | SQL migrations (debee), seed, SQL tests |
| [`../keen-docs-themes`](../../keen-docs-themes) | theme packages (token CSS + render contract) |
| [`../pure-css`](../../pure-css) | the CSS foundation + shell runtime, vendored into `priv/web/vendor/pure-css` |
| [`../web-commandpalette-docs`](../../web-commandpalette-docs) | the first real content repo |

## Status in one paragraph (2026-11-30)

POC on Plug/Bandit (Phoenix later). Content is published by content repos through the `keendocs`
CLI into Postgres and rendered on request. Live demos run the real component with declared
controls, and pages can depend on the reader's situation (`:::when`). Open next: relative `assets/…` links, tabbed code (`:::code{tabs}`), the API reference
from `custom-elements.json`, porting web-multiselect-showcase, `keendocs themes install` + an npm
release of the CLI, the doc-set `settings.theme.logo` (accepted but not rendered).
