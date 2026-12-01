# keen-docs — feature set (as of 2026-11-29)

A snapshot of what the POC can actually do today, by layer. Legend:
**✅ working** · **🧪 proven in a throwaway spike** (`tmp/`, findings in `DESIGN.md §8`) · **⬜ not built**.

For the *vision* and architecture decisions see [`DESIGN.md`](./DESIGN.md); for what changed and when,
the `CHANGELOG.md` in each repo. This file is the "what works right now" view.

---

## 0. Use cases

Who uses keen-docs, and for what. Each row names where it is built (or why it isn't).

### Reader — a developer using a KeenMate component

| Use case | Status | Where |
|---|---|---|
| Read a component's docs **for the exact version I use** (variant per version, version selector) | ✅ | §4, §5 |
| **Try the component live** on the page — real `web-*` element from CDN, pinned to the doc version, with its source | ✅ | §2, §3 |
| See a demo **talk to a real server** (generic data-shape endpoints) | ⬜ | DESIGN.md §4 "The hard problem" |
| Paste my `package.json` → get links to the docs matching my installed versions | ✅ | `/resolve` |
| Search across all docs (prose, not code syntax) | ✅ | `/search` |
| Read comfortably: dark/light mode, font size/family, sidebar docked/hidden/resizable, theme, layout + content width — remembered across visits | ✅ | §6 |
| Use the docs on a phone (drawer sidebar, header items fold by priority, search moves into the sidebar) | ✅ | §6 |
| Keep favorites and notes, synced to a profile | ⬜ | profile panel is a "Guest" UI shell only |
| Look up a component's API (attributes, events, CSS parts) generated from its CEM | 🧪 | spike only |
| Land on a per-package domain (`web-multiselect.keenmate.dev`) or the hub (`docs.keenmate.dev`) | ⬜ | designed, not wired |

### Author — writing docs for a package

| Use case | Status | Where |
|---|---|---|
| Write markdown + `:::` directives (columns, cards, callouts, code, mermaid) | ✅ | §1 |
| Mark a block as a live demo (`:::demo`) and attach behaviour (`:::run`) | ✅ | §2 |
| Give a demo **declared controls** (`:::controls`): buttons, selects, segmented groups, radio groups, checkboxes, inputs in one themed bar above it — bound to an attribute / property / method, or handled in `:::run`. Big panels split into `group:` columns (collapsible, `cols=N`); an `actions:` row keeps the buttons in one place | ✅ | §2 |
| Make content depend on the reader's situation: a named page state (`:::controls{state=…}`) and `:::when{state.control=value}` branches — rendered on the server, captioned, linkable by URL | ✅ | `docs/page-state.md` |
| Mount a compiled Svelte island when markup isn't enough (`:::app`) | ✅ | §2 |
| Document the directive syntax itself (`:::code` showing a `:::demo` block verbatim) | ✅ | §1 raw-body directives |
| Inspect what the search index extracted from my page | ✅ | 🔍 inspector |
| Publish content from the package's repo with a CLI (`keendocs validate` / `pack` / `publish`) | ✅ | §8, `docs/content-bundle.md` |
| Use `{{vars}}` (e.g. the current version) inside content | 🧪 | spike only |

### Site owner / theme author

| Use case | Status | Where |
|---|---|---|
| Give a doc set its own theme (token CSS + declarative render contract) | ✅ | §7 |
| Choose page composition without code — hero, TOC rail, navbar items, CTA, how the nav folds, widths | ✅ | §7 render contract |
| Tweak a doc set's accent / a few tokens without a full theme | ✅ | `settings.theme.accent/vars` |
| Set the doc set's default layout / content width | ✅ | `settings.layout` |

### Another app — reusing the engine

| Use case | Status | Where |
|---|---|---|
| Render the same markdown in another Elixir site (`keen_markdown` as a library, own extensions) | ✅ | `../keen-markdown` |
| Render to **HEEx** so `:::card` becomes a real Phoenix component (e.g. a pure-admin portal) | 🧪 | `tmp/heex_proof` |

---

## 1. Markdown engine — `../keen-markdown` (`KeenMarkdown.*`)

The core rewrite lives in a standalone reusable library, consumed here via a path dep.

| Capability | Status |
|---|---|
| YAML frontmatter split → `{meta, body}` (`Frontmatter`) | ✅ |
| `:::` container directives — nested, code-fence-aware scanner (`DirectiveParser`) | ✅ |
| **Raw-body directives** — body captured verbatim as `{:raw, text}`, `:::` depth-counted so a balanced `:::demo … :::` example survives inside `:::code` (docs-about-docs) | ✅ |
| Attribute parser `{key=val key2="v2"}` | ✅ |
| Server-side syntax highlighting (MDEx/comrak NIF + lumis; inline `style=` per span → no stylesheet, no FOUC, no client JS) | ✅ |
| Output as **page regions** — `head`/`body`/`footer` + keyed `assets` + `toc`; never a bare HTML string (`Output`) | ✅ |
| Extension behaviour: `directives/0`, `raw_directives/0`, `fences/0`, `render/2`, `document/3`, `finalize/1`, `transform_markdown/2` (all optional) | ✅ |
| `transform_markdown/2` — reshape the base comrak AST (e.g. redefine `## x`) before HTML | ✅ (seam proven) |
| Deterministic output — same document → same bytes (no `unique_integer`/timestamps) | ✅ |
| Ships **zero CSS** — emits `kd-*` structural hooks; the consumer owns all styling | ✅ |
| Public API: `KeenMarkdown.render/2` and `render_body/2` | ✅ |

**Generic vocabulary** (ships in the lib, useful to any content site):

- `:::columns{cols="80/20"}` / `:::col{title=…}` / `:::showcase` — layout (CSS grid `fr` ratios, not Bootstrap 12-grid)
- `:::card` / `:::callout{type=info}` — blocks
- **`:::code{lang=…}`** — highlighted, copyable code block (raw body)
- `mermaid` — diagram
- `open_graph` — OG/social head tags
- `example` fence role — legacy; kept in the lib, but keen-docs uses `:::code` instead

## 2. keen-docs' docs-specific vocabulary (`lib/keen_docs/extensions/`)

Plug into the same behaviour; installed server-side; content repos stay pure data.

| Directive | What it does | Status |
|---|---|---|
| `:::demo` | Mounts the raw markup **live** + shows its source (raw body) | ✅ |
| `:::run` | Behavior JS bound to the **preceding** demo, emitted to the footer; `out()` prints into the demo's live pane, `control(name, fn)` reads its controls | ✅ |
| `:::controls` | A YAML list of controls for the preceding demo, drawn **inside** it above the live area and kept out of its source. Paired on the whole tree before rendering (no client-side moving); a stray or malformed block shows why. Runtime: `priv/web/keendocs/controls.js`, loaded once per page | ✅ |
| `:::controls{state=…}` | A named **page state**: a bar where it is written, plus a strip docked at the top of the content (under the navbar) while content reading it is on screen. Values travel in the URL (`?state.control=value`) | ✅ |
| `:::controls{state=… local}` | A **local** state — one example's knobs: framed with the `:::when`s it drives, not in the URL; local strips take turns. Front matter `controls: local` makes it the page default (`page` overrides) | ✅ |
| `:::when{if="…"}` | Content shown only while its condition holds — `and` / `or` / `not` / `( )`, `=` `!=` `<` `>=`, `in`, `like`, `startswith` / `endswith` / `contains`; the short form `{state.control=value …}` ANDs equalities. Parsed and checked on the server; every branch rendered with a caption; without JS all show | ✅ |
| control `when:` | A panel control (or group) active only when a condition on its own panel holds: disabled in place, or `inactive: hide`. An inactive control reads as empty to every condition | ✅ |
| `:::code{lang=…}` | Copyable highlighted source (no execution) — via the lib's Code ext | ✅ |
| `cdn_package` | Loads the documented `web-*` component from jsdelivr, **pinned to the doc version** — or, for a path starting with `/`, a build shipped in the content bundle | ✅ |
| `:::app` + `:::props` + `:::placeholder` | keen-phoenix-svelte **island mounts live** on a plain (non-LiveView) page | ✅ |

> The old fence *role-flags* (`demo`/`run`/`example`) are **retired**. The fence header used to
> conflate *language* + *role*; liveness/code are now explicit directives. "Demo-ness" is never a
> column and never a fence flag.

## 3. Live demos — actually running in a browser

| Demo | Status |
|---|---|
| Real `<web-multiselect>` (rc `2.0.0-rc01`) mounts from CDN, interactive, options wired (`<option>` children / `data-options-format`) | ✅ |
| `:::run` change→output JS fires (`e.detail.selectedValues` / `selectedOptions`) | ✅ |
| **3 real published islands** from `apps.keen-phoenix-svelte.keenmate.dev`: `hello` (single-file), `metrics` (multi-file, self-resolves CSS/JSON via `import.meta.url`), `dashboard` (code-split, lazy-loads view chunks) | ✅ |
| Local island bundle served from `priv/web/apps/` | ✅ |

Seed page `web-multiselect/2.0.0/islands` mounts all three via the page's front-matter `apps:` map.

## 4. Content database — `../keen-docs-database` (debee-managed)

Stored SQL functions + raw Postgrex + db-gen codegen — **no Ecto** (mirrors `../keen-auth-permissions`).
Authored to the Bliss PostgreSQL guidelines.

| Capability | Status |
|---|---|
| `doc_set → doc_variant → document` hierarchy + content-addressed `content_blob` | ✅ |
| `const` lookups (`doc_set_kind` / `package_ecosystem` / `version_maturity`) as FKs, not enums | ✅ |
| **Weighted full-text search** — `setweight` A=title, B=keywords, C=extracted prose; `ts_rank` reads the weights | ✅ |
| `internal.markdown_to_search_text` — strips frontmatter, `:::code/demo/run` blocks, fences, directive lines, links & md markers → indexes **prose, not syntax** | ✅ |
| Keyword folding from frontmatter (`description`/`summary`/`keywords`, array or string) → weight B | ✅ |
| pg_trgm substring fallback (title + keywords) | ✅ |
| `get_document_index/3` — inspect exactly what got indexed | ✅ |
| Package resolution: `package.json` dep → `doc_set` + version via `applies_to` (with fallback) | ✅ |
| `ensure_document` upsert with content hashing (dedup) | ✅ |
| db-gen typed wrappers → `KeenDocs.Database.*` (committed); `public` fns get no prefix | ✅ |

## 5. Web harness — Plug on Bandit (`KeenDocs.Web.Router`)

Deliberately minimal (Phoenix's substrate) so it promotes to `phx.new` + LiveView without rework.
Handlers are thin — data shape comes from the DB (`kind_code`/`show_in_path`/`applies_to`), never hardcoded.

| Route | Status |
|---|---|
| `GET /` — hub, every `doc_set` | ✅ |
| `GET /:set` — set landing (variants + their pages) | ✅ |
| `GET /:set/:seg` — guide pretty-URL (hidden variant) **or** variant landing, decided from `show_in_path` | ✅ |
| `GET /:set/:variant/:slug` — rendered document (markdown → regions → head/body/footer) | ✅ |
| `GET /search?q=&kind=` — full-text + trigram, ranked | ✅ |
| `GET`/`POST /resolve` — paste a `package.json` → matched doc links + version resolution | ✅ |
| `GET /apps_runtime.js` + `GET /apps/:name/main.mjs` — island runtime + bundles (`text/javascript`) | ✅ |
| **🔍 search-index inspector** panel on each doc — shows keywords (B) + extracted prose (C) | ✅ |
| `GET /vendor/pure-css/:file`, `/keendocs/:file` — vendored pure-css runtime + keen-docs' own JS | ✅ |
| `GET /themes/:id/dist/:file` + `/themes/:id/assets/*` — installed theme CSS + assets (traversal-guarded) | ✅ |

`make dev` → `http://localhost:4000` (frees the port first). Also: `make poc` (standalone `build/poc.html`),
`make demo` (read-only content visualizer), `make db-gen` (regenerate wrappers).

## 6. Reader shell — `@keenmate/pure-css` 2.0 (`pc-*` + `window.pureCss`)

keen-docs is a **pure-css-only** consumer (no pure-admin dependency): the app shell and its JS runtime
are vendored from `@keenmate/pure-css` 2.0.0-rc05; keen-docs' own widgets are `kd-*` copies.

| Capability | Status |
|---|---|
| Sticky app shell — navbar, full-height sidebar, footer (`pc-layout--sticky`) | ✅ |
| **Navbar sheds by declared priority**, not media queries — fit engine measures the real row (header links → brand set → Resolve → labels → CTA → search) | ✅ |
| Top nav folds into a "More ▾" menu or into the sidebar ("Browse") — a theme key (`header.navCollapse`); per-item priority from the DB's `sort_order` | ✅ |
| **Search relocates** into the sidebar on narrow widths (two native copies, one visible, half-typed query carried over) | ✅ |
| Mobile sidebar = pure-css `sidebarDrawer` (scroll lock, Esc, scrim, focus return) | ✅ |
| **Settings panel** — mode (auto/light/dark), font size, font family, sidebar docked/hidden + resizable, theme, layout width, content width, reset; applies live, no flash on reload | ✅ |
| Layout width `fluid` or `pc-container-sm…2xl`; content width `readable`/`full` — reader cookie → doc set → theme → default (`LayoutWidth`) | ✅ |
| Profile panel (tabs, favorites, nav) as a modal overlay | ✅ UI only — no auth behind it |
| Settings + profile panels are `pureCss.overlay` layers (Esc, outside click, focus return) | ✅ |

## 7. Themes — `../keen-docs-themes`

| Capability | Status |
|---|---|
| Theme = package: `theme.json` + `src/scss` → `dist/<id>.css` (pure-css 2.0 `@use … with`) + assets | ✅ |
| Declared in `keendocs.json`; per-machine `.keendocs.json` can point at a live checkout; `make themes-install` snapshots + lock file | ✅ |
| **Render contract** (`keendocs` block): `pageHead`, `toc` (off/inline/right-rail), `regions`, `layout`, `width`, `fonts`, `brand`, `versionControl`, `header` — bounded data, no code | ✅ |
| Selection: reader `kd-theme` cookie → doc set `settings.theme.id` → config default (`none` = pure-css baseline) | ✅ |
| Single-mode themes lock the colour mode (cobalt2 is dark-only) | ✅ |
| Version switcher rendered as a live `<web-multiselect>` (theme option — dogfooding) | ✅ |
| Installed themes: **cobalt2** | ✅ |
| `keendocs themes install` from a registry | ⬜ (`make themes-install` stands in) |

Full vocabulary: [`docs/themes.md`](./docs/themes.md).

## 8. Publishing — `keendocs` CLI + ingest

A content repo (`keendocs.json` + `docs/`) publishes with one command; the server validates and
writes it in one transaction. Format and contract: [`docs/content-bundle.md`](./docs/content-bundle.md).
Worked example: [`examples/example-component`](./examples/example-component).

| Capability | Status |
|---|---|
| `keendocs validate` / `pack` / `publish [--variant] [--dry-run]` (Node, `cli/`, layered config + API key like pure-admin-cli) | ✅ |
| Deterministic zip + `manifest.json` (per-file sha256, rolled-up `contentSha` / `variantShas`) | ✅ |
| `POST /api/doc-sets/upload` — API key (401), CLI version gate (426), every validation error at once (422), dry run | ✅ |
| Bundle validation as a safety boundary: zip-slip / size caps, sha verification, strict JSON, settings whitelist, URL schemes, every page rendered | ✅ |
| One-transaction ingest: diff by sha, write only changes, **prune** removed pages / assets, nav rewritten only when it changed | ✅ |
| Nested slugs (`/:set/:variant/features/basic`) | ✅ |
| Bundle assets served from the DB (`/:set/_assets/…`, `/:set/:variant/_assets/…`): type whitelist, nosniff, ETag, SVG sandbox | ✅ |
| Sidebar hides nav leaves the reader's version doesn't have | ✅ |

## 9. Tests

| Suite | Status |
|---|---|
| `mix test` — keen-docs (extensions, themes, layout width, publish bundle / ingest / API, sidebar, …) | ✅ 74 tests |
| `mix test` in `../keen-markdown` — the engine | ✅ |
| `cd cli && npm test` — the CLI: rolled-up shas, validation, pack contents, config, upload | ✅ 11 tests |
| SQL: `tests/test_docs_publish` in `../keen-docs-database` (single default, nav url rules, asset dedup, pruning) | ✅ 15 checks |
| `make e2e` — Playwright over the real harness: script order + runtime, drawer, More menu, fit shedding, search relocation, panels; fails on any console error or 4xx/5xx asset | ✅ 25 specs |

---

## What's not built yet (honest gaps)

| Gap | Status | Notes |
|---|---|---|
| Full Phoenix app | ⬜ | Still plain Mix + Plug; no LiveView. Harness designed to promote without rework. |
| Real-server demo endpoints (generic data-shape APIs) | ⬜ | The "hard problem" in DESIGN.md §4. |
| `keendocs themes install` + an npm release of the CLI | ⬜ | Publishing works (§8); the CLI lives in `cli/` and is `npm link`ed, not on npm yet. |
| Relative `assets/…` links in pages | ⬜ | Pages link assets by absolute `/:set/[:variant/]_assets/…` URL for now. |
| Multi-domain routing (hub + per-package domains) | ⬜ | Designed (`docs.keenmate.dev` + `web-multiselect.keenmate.dev`); not wired in the harness. |
| CEM → API reference generation | 🧪 | Spike only. |
| HEEx rendering target (real components in a Phoenix portal) | 🧪 | Proven in `tmp/heex_proof` (sentinel→neutralize→swap compile-safety); no live consumer yet. |
| Auth / profiles / favorites / notes | ⬜ | Profile panel UI exists ("Guest"); the central-DB features behind it are not built. |
| `{{vars}}` templating in content | 🧪 | Spike only. |

## Repos

All on branch `prod` (a deliberate working-branch convention), pushed:

| Repo | Role |
|---|---|
| `../keen-markdown` | The extracted rendering engine (the core lives there) |
| `keen-docs` (this) | First consumer — docs-specific extensions, DB layer, web harness, reader shell |
| `../keen-docs-database` | The SQL (content domain + framework), debee-managed |
| `../keen-docs-themes` | Installable themes (cobalt2); `dist/` is built, not committed (`main`) |
