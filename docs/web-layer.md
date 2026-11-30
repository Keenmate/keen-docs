# Web layer — routes, page assembly, chrome

**Status: the test harness (2026-11-30).** A minimal Plug/Bandit app, deliberately thin, so it can
be promoted to `phx.new` + LiveView without a rewrite. The `Output` regions already map onto a
layout's head, body and footer slots. This doc covers what a request does from the URL to the HTML.
For the publish endpoint's contract, see [`content-bundle.md`](./content-bundle.md). For the classes
the pages emit, see [`markup-contract.md`](./markup-contract.md).

| Piece | Where |
|---|---|
| Supervision: `KeenDocs.Repo` + Bandit serving the router | [`lib/keen_docs/application.ex`](../lib/keen_docs/application.ex) |
| Routes and thin handlers | [`lib/keen_docs/web/router.ex`](../lib/keen_docs/web/router.ex) |
| Page HTML: layout, navbar, sidebar, panels, inline CSS | [`lib/keen_docs/web/view.ex`](../lib/keen_docs/web/view.ex) |
| Page-width resolution | [`lib/keen_docs/web/layout_width.ex`](../lib/keen_docs/web/layout_width.ex) |
| `keendocs publish` upload | [`lib/keen_docs/web/publish_api.ex`](../lib/keen_docs/web/publish_api.ex) → [`content-bundle.md`](./content-bundle.md) |
| Rendering profile (`:::columns` → pure-css grid) | [`lib/keen_docs/markup.ex`](../lib/keen_docs/markup.ex) |
| Standalone POC page | [`lib/keen_docs/poc.ex`](../lib/keen_docs/poc.ex) |
| Front-end files | [`priv/web/`](../priv/web) |

Handlers call `KeenDocs.Content` (the db-gen wrappers over the `public.*` SQL functions) and render
with `KeenDocs.Web.View`. Nothing in the web layer knows a component from a guide: that comes from
the data (`kind_code`, `show_in_path`, `applies_to`). See [`.claude/rules/database.md`](../.claude/rules/database.md).

## 1. Routes

Plug matches routes in declaration order, so every fixed prefix is declared **before** the greedy
`/:set/...` routes. Otherwise `/vendor/...` would be read as a doc set.

| Method | Path | What it does |
|---|---|---|
| GET | `/apps_runtime.js`, `/apps/:name/main.mjs` | keen-phoenix-svelte island runtime and bundles (`:::app`), served as `text/javascript` |
| GET | `/vendor/pure-css/:file` | The vendored pure-css bundle and JS runtime (`.js` → `text/javascript`, otherwise `text/css`) |
| GET | `/keendocs/:file` | keen-docs' own scripts from [`priv/web/keendocs/`](../priv/web/keendocs) |
| GET | `/themes/:id/dist/:file`, `/themes/:id/assets/*path` | An installed theme's stylesheet and assets. Only declared themes resolve; `Themes.file/2` guards against traversal. `max-age=120`. |
| POST | `/api/doc-sets/upload` | `keendocs publish` → `PublishApi.upload/1` ([contract](./content-bundle.md)) |
| GET | `/:set/_assets/*path` | A set-wide bundle asset (`public.doc_asset`, variant `nil`) |
| GET | `/:set/:variant/_assets/*path` | A variant's bundle asset |
| GET | `/` | The hub. Renders the `hub` site's `home_slug` page with a hero; without one, falls back to a table of every doc set. |
| GET | `/search?q=&kind=` | Full-text + trigram search (`search_documents`, 50 hits). |
| GET/POST | `/resolve` | Paste a `package.json`: each dependency is matched to a doc set, and its version resolved through `applies_to` (`resolve_doc_variant`). |
| GET | `/:set` | The set's `home_slug` document in the default variant (with a hero). Otherwise an auto-generated list of variants and their pages. If `:set` isn't a doc set at all, it serves a hub `site_page` (`/about`), else 404. |
| GET | `/:set/*rest` | A variant landing, a document, or a doc-set-wide page (see below) |
| — | anything else | 404, rendered in the normal layout |

`Plug.Parsers` accepts urlencoded, JSON and multipart up to 100 MB (the same cap as
`KeenDocs.Publish.Bundle`). A `put_reader_theme` plug reads the reader's cookies on every request
(see §5).

### `/:set/*rest` — how a path resolves

Slugs nest (`features/basic`), so everything after the set is one glob. The first segment is
checked against the set's variant codes (`list_doc_variants`):

| `rest` | Resolves to |
|---|---|
| `[variant]` | That variant's landing: the list of its pages |
| `[variant \| slug…]` | The document `slug` (joined with `/`) in that variant, whether it's shown in the path or hidden |
| `[slug…]` (first segment isn't a variant) | The page in the **default** variant, else in a **hidden** (`show_in_path = false`) variant. The latter is a doc-set-wide page, such as `/web-multiselect/changelog` living in `shared`. |

So **`show_in_path`** decides the URL shape: a versioned page is `/set/2.x/features/basic`, and a
page in a hidden variant (guides, `shared/`) is `/set/changelog`. `View.doc_path/4` builds links
the same way.

### `_assets` — bundle files from the database

`send_doc_asset/4` serves the `doc_asset` row's blob:

- **Content type** comes from a fixed extension whitelist (`KeenDocs.Publish.AssetTypes`: images,
  json, csv, txt, js/mjs, css, woff/woff2, pdf). Any other extension returns 404, and could never
  have been ingested anyway.
- **Every asset** gets `X-Content-Type-Options: nosniff`.
- **SVG** additionally gets `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`,
  so a scripted SVG opened directly renders inert.
- **ETag** is the blob's `content_sha` (assets are content-addressed, so the sha *is* the version).
  A matching `If-None-Match` gets a `304`. `Cache-Control: public, max-age=300`.

## 2. Rendering a document

`render_document/5` handles a document request:

1. **Content:** `get_document(set, variant, slug)` → `doc.content` (markdown with front matter).
2. **Render:** `View.render_markdown/1` = `KeenMarkdown.render/1`. The extension set and profile
   come from `config :keen_markdown` in [`config/config.exs`](../config/config.exs): the generic
   `Layout`/`Blocks`/`Code`/`Mermaid`/`OpenGraph`, plus keen-docs' `Demo`, `Controls`
   (`:::controls` and `:::when`), `CdnPackage` and `App`. The profile is `KeenDocs.Markup`. Rendering is
   deterministic, which is what makes content-sha dedup safe.
3. **Output regions:** `head` (CDN `<script type="module">`/`<link>` tags from front matter),
   `body`, and `footer` (keyed assets first, e.g. the `:::controls` runtime, then each `:::run`
   module), plus `toc`.
4. **Chrome:** `set_chrome/4` loads the doc set row, `get_doc_nav`, every variant, and the
   `{variant, slug}` set of existing pages (`list_documents` per variant). It then renders the sidebar.
5. **Page head data:** a set's homepage gets a hero (doc set title + description). Any other page
   gets a breadcrumb, the title, front-matter `description` (or `summary`) as the subtitle, and
   badges (the doc set's kind, plus `v<variant>` when the variant code contains a digit).
6. **`View.layout/3`:** assembles the full page. The body is `<article class="kd-doc">` plus a
   collapsible "search index" inspector (`get_document_index`: front-matter keywords and the
   extracted prose that full-text search actually sees). `canonical` is built from
   `settings.site_url` + the request path.

`page/4` funnels every page through `View.layout` with the reader's cookies as explicit options
(request-scoped, never a global). It sets `Vary: Cookie`, since the HTML depends on them.

### Layout order inside `<html>`

```
<head>   version-control head (theme) · styles (pure-css link · theme link · inline <style>)
         · fonts · pref_init_js (pre-paint) · doc set head (author, canonical, head_assets)
         · Output head (CDN module + style)
<body class="pc-layout--sticky [pc-container-*] kd-content--*">
         navbar · profile panel · settings panel · .pc-layout (sidebar aside + main) · footer
         pure-css scripts (floating-ui → pure-css → position → fit → navbar-dropdown →
         sidebar-resize → sidebar-drawer) · layout_js · navbar-search.js · settings-panel.js
         · profile-panel.js · components.initAll · Output footer (keyed assets, then :::run modules)
```

The documented component's module loads in `<head>`, while the controls runtime and `:::run`
scripts are modules in the footer. Modules execute in document order, so the element is
defined and upgraded before any binding or `run` code touches it.

### The inline stylesheet

`styles/3` is the cascade, lowest to highest:

1. `/vendor/pure-css/pure-css.css`, the baseline (`--base-*`/`--pc-*`, reboot, grid, utilities, the `pc-*` shell).
2. The active theme's `dist/<id>.css`, if any.
3. An inline `<style>` holding:
   - the built-in dark palette (only on themeless pages, from [`priv/web/dark-theme.css`](../priv/web/dark-theme.css), read at compile time);
   - the doc set's `settings.theme` micro-override (`accent` → `--base-primary-*` via `color-mix`, `vars` → `--base-<k>`), dropped when the reader picked their own theme;
   - [`keendocs-components.css`](../priv/web/keendocs-components.css) (keen-docs' own `kd-*` buttons, checkbox, tabs and panels);
   - `harness_css/0` (chrome layout in `view.ex`);
   - [`keendocs.css`](../priv/web/keendocs.css) (rendered content: `km-*`, `kd-demo*`, `kd-out`, the controls bar).

The CSS files are read on every request, so a CSS edit shows on reload. `dark-theme.css` is the
exception: it is compiled in.

## 3. Navbar

`pc-navbar` holds three flex groups:

| Group | Contents |
|---|---|
| `__start` | **Brand** (`.kd-brand`) and the **top nav** |
| `__center` | The header **search** form (theme `regions.search: "off"` hides it) |
| `__end` (`data-pc-fit-auto`) | Doc set `header_links`, "Resolve package.json →", an optional theme CTA, the dark-mode toggle (`.kd-mode`), the profile button |

- **Brand.** With no theme brand block, it is the `keen-docs` wordmark (`<h1>`) followed by
  `.kd-brand-set` ("/ WEB COMMAND PALETTE"), which has its own left gap. A theme `brand.logo` (and
  `brand.label`) renders the logo plus a stacked label, with the doc set beneath. Colours fall back to
  `--base-text-color-1/2`, so they hold in dark mode.
- **Fit ladder.** pure-css's `fit.js` measures the real row and sheds the lowest priority first. The
  priorities are declared on the slots in `View`:

  | Priority | Slot |
  |---|---|
  | 10 | `header_links` |
  | 15 | brand-set |
  | 20 | Resolve |
  | 25 | brand label |
  | 30 | CTA label |
  | 40 | CTA |
  | 45 | search `/` hint |
  | 50 | search |

  `.kd-mode` and the profile button are `data-pc-fit-ignore`. An unranked child of `__end` drops first.
- **Top nav** (`top_nav_html/2`) is the hub's `get_site_nav("hub")`. Level-1 nodes are bar items,
  and a section with children becomes a dropdown. A leaf targets a doc set (its landing), a site page
  or an external URL. Collapse priority is the **inverted** `sort_order`; the active doc set's entry
  is pinned at 900. Where folded items go is the theme's `header.navCollapse`:

  | Mode | Behaviour |
  |---|---|
  | `menu` (default) | A "More ▾" dropdown in the bar |
  | `sidebar` | Real sidebar items under "Browse" in `#kd-nav-overflow` |
  | `off` | Never folds |
- **Search relocates.** The bar form is a `data-pc-fit-managed` relocate slot: fit hides it but moves
  nothing. [`navbar-search.js`](../priv/web/keendocs/navbar-search.js) then reveals the sidebar twin
  (`.pc-sidebar__search--input`).

## 4. Sidebar

`<aside class="pc-layout__sidebar kd-sidebar">` is always rendered, because it hosts the nav-overflow
target. It self-hides via `:has()` when empty, and the main column runs wider when a page has no
sidebar of its own. Its contents, top to bottom:

1. **Sidebar search** (hidden until fit relocates the header one).
2. **`#kd-nav-overflow`**: top-nav items folded in `sidebar` mode.
3. **`View.sidebar_html/8`**: the version selector plus the doc set's nav.

| Piece | Behaviour |
|---|---|
| Nav rows | `get_doc_nav` rows in render order: `level`, `label`, `is_section`, `slug`, `variant_code`, `url` |
| Sections | `.pc-sidebar__section`, a heading only (no link) |
| Page leaves | Link to `doc_path(set, variant, slug, show_in_path)`. An unpinned leaf uses the active version. On a doc-set-wide page (hidden variant) it uses the **default** version. A leaf pinned to a variant (`shared:changelog`) honours *that* variant's `show_in_path`. |
| URL leaves | `nav.json` `{label, url}` → a plain link with `rel="noopener"` (the DB's `ck_doc_nav_url` already limits it to http(s) or `/…`) |
| Indent | Level 1 and level 2 align; the section header does the grouping. Only level 3+ gets `margin-inline-start`. |
| Active page | `pc-sidebar__link--active` when `slug == active_slug` |
| `visible_nav/3` | Given the `pages` MapSet of `{variant, slug}`, drops leaves the version doesn't have, then any section left empty. A nav shared by several lines never links to a 404. Without `pages`, nothing is filtered. |
| Version selector | Only variants with `show_in_path` count as versions (`shared` is skipped). The `<select>` jumps to the **same slug** in another version, or to `index` on a doc-set-wide page. A theme's `versionControl: {type: "web-multiselect"}` renders it as a live `<web-multiselect>` (navigation is bound in `layout_js`). |
| Alignment | Section headings, the version label and link text share one left edge: `--pc-sidebar-inset` (default `1.1rem`) feeds the link padding, `.pc-sidebar__section` padding and `.kd-version-l`, as in pure-admin. Don't set a section inset separately. |

Spacing knobs (all with `var()` fallbacks in `harness_css`): `--pc-sidebar-padding`,
`--pc-sidebar-nav-padding`, `--pc-sidebar-item-gap`, `--pc-sidebar-link-padding`,
`--pc-sidebar-link-font-size`, `--pc-sidebar-inset`.

## 5. Reader settings, profile, widths

- **Settings panel** (`.kd-settings-panel`, a gear tab on the page edge, driven by
  [`settings-panel.js`](../priv/web/keendocs/settings-panel.js)). It offers theme (only when themes
  are installed), appearance (auto/light/dark, hidden for a mode-locked theme such as cobalt2), font
  size, layout width, content width, font family, sidebar docked/hidden plus drag-to-resize, and
  reset.
  - Most settings persist in `kd-*` localStorage keys and apply without a reload.
  - Mode and font size are applied **pre-paint** by `pref_init_js` in `<head>`, the only sanctioned
    place to read storage or `matchMedia` directly.
  - Three settings are **cookies**, because the server renders them. `kd-theme` triggers a reload,
    since a theme brings a render contract. `kd-layout` and `kd-content` flip the body class live too.
- **Profile panel** (`.kd-profile-panel`, [`profile-panel.js`](../priv/web/keendocs/profile-panel.js)).
  It is a placeholder (Guest, sample favorites) until auth lands. Both panels are `pureCss.overlay`
  layers, so Esc, outside-click, scroll-lock and focus return come from pure-css.
- **Widths** (`KeenDocs.Web.LayoutWidth`). There are two body classes, server-rendered so there is no flash:
  - **container:** `fluid` (no class) or `pc-container-sm|md|lg|xl|2xl`;
  - **content:** `kd-content--readable|full`.

  Precedence, highest first: the reader cookie → doc set `settings.layout` → theme render block
  `width` → `fluid` + `readable`. Every value is whitelisted key by key, so a cookie can't inject a class.
- **Theme resolution** (`KeenDocs.Themes.resolve/2`): the reader's `kd-theme` → the doc set's
  `settings.theme.id` → `config :keen_docs, :theme`. Its render block drives the page head (hero,
  crumbs, badges), the TOC (`off`/`inline`/`right-rail`), regions, header composition, fonts and the
  layout variant. See [`themes.md`](./themes.md).

## 6. Front-end runtime — the rules in brief

`window.pureCss` owns the foundation (event bus, viewport, color scheme, overlay, fit, drawer,
resize). keen-docs doesn't wrap it and doesn't add a `window.keenDocs` namespace. Don't add a second
resize or `prefers-color-scheme` listener. New behaviour goes in `priv/web/keendocs/*.js`, not
inline `<script>` strings in `View`. `priv/web/vendor/pure-css/*` is vendored: change `../pure-css`
and re-vendor. Write CSS in pure-css 2.0 token names. The full list is in
[`.claude/rules/frontend-runtime.md`](../.claude/rules/frontend-runtime.md).

| File in `priv/web/keendocs/` | Role |
|---|---|
| `navbar-search.js` | Reveals the sidebar search when fit relocates the header one |
| `settings-panel.js` | The reader settings (storage, cookies, live class flips) |
| `profile-panel.js` | The profile slide-in as an overlay layer |
| `controls.js` | The `:::controls` / `:::when` runtime. Loaded **once per page that has a bar**, as a module asset in the footer. Wires every bar: demo bars (`:::run` reaches them through `control(name, fn)`) and page states (toggles `:::when`, the TOC, the URL, the pin). No globals. |

## 7. The POC page

`make poc` runs `KeenDocs.POC.build/0`. It renders
[`priv/content/form-integration.md`](../priv/content/form-integration.md) (the
exercise-everything sample) to **`build/poc.html`**, a standalone file opened from disk with no
server and no DB. It inlines pure-css `base.css` and `keendocs.css`, and **inlines the `:::controls`
runtime** in place of its `/keendocs/controls.js` tag (a site-relative URL can't load from
`file://`). CDN tags and `:::run` scripts come from the `Output` regions exactly as on the site.

## 8. Dev workflow

| Command | Notes |
|---|---|
| `make dev` | Runs `kill-port` (frees `:4000`), then `mix run --no-halt` → <http://localhost:4000>. **No hot reload:** restart after any Elixir change. CSS and `priv/web/keendocs/*.js` are read per request; `dark-theme.css` is compiled in. |
| `make iex` | Same, interactive |
| `mix test` | **Boots the app and binds `:4000`**, so stop `make dev` first (`make kill-port`) |
| `make poc` | Also boots the app, so it collides with a running `make dev` (`:eaddrinuse`) |
| `make e2e` | Playwright over the real harness (needs Postgres; `make e2e-install` once) |

The port comes from `config :keen_docs, KeenDocs.Web, port:` (default 4000; `PORT` in the
`Makefile` for `kill-port`). The DB connection is configured per environment in `config/<env>.exs`
plus a gitignored `config/<env>.local.exs` (see [`.claude/rules/config.md`](../.claude/rules/config.md)).
Publish API keys and `min_cli_version` live under `config :keen_docs, KeenDocs.Publish`.
