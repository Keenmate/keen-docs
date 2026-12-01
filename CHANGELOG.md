# Changelog

All notable changes to keen-docs are documented here. Format based on
[Keep a Changelog](https://keepachangelog.com/en/1.0.0/). This is a pre-release POC, so
everything lives under Unreleased until the first tagged version.

## [Unreleased]

### Added — a condition language: `:::when{if="…"}` and dependent controls (`when:`) (2026-12-01)

`and` / `or` / `not` / parentheses, `=` `!=` `<` `<=` `>` `>=`, `in (…)`, `like` (`%` `_`),
`startswith` / `endswith` / `contains`, and `not` forms of each; keywords in any case. One parser on
the server (`KeenDocs.Extensions.Condition`) checks names and values at render time and emits a tree;
the runtime only evaluates it.

- `:::when{if="complaint.severity = major and (complaint.channel = phone or complaint.vip)"}`. The
  short form `{state.control=value …}` still works (ANDed equalities). `data-kd-when` is now the tree.
- A panel control or group takes `when:` on its own panel's controls — inactive means disabled in
  place, greyed, with an "Only when …" tooltip, or hidden with `inactive: hide`. An inactive control
  keeps its value but reads as empty to every condition, so chains switch off together.
- The reference page (`controls.md`) has a *Conditions* section, and its grid and state examples use
  both. Retires the "no expression language on purpose" rule in `docs/page-state.md`.

### Changed — control-panel groups and actions are nested (2026-12-01)

A group's controls are now indented under it (`- group: Data` + `controls:`), and so are the actions
(`- actions:`), instead of following a flat heading item — what belongs where is visible in the
source. A panel has either groups or loose controls; errors name the section ("group `Data`,
control 2: …"). The flat form, a few hours old, is gone (only the reference page used it).

### Added — the actions row in a control panel (2026-12-01)

`- actions:` (last in a `:::controls` list) puts the controls indented under it into a fixed row at
the bottom of the panel, aligned to the end — modelled on pure-admin's card footer actions — so
Refresh / Run / Clear buttons stay in one place instead of moving with the wrapping fields. Flat and
grouped panels alike; the reference page's two demos use it.

### Added — groups in a control panel (2026-12-01)

For big panels (a grid's twenty knobs): `- group: Title` (optionally `collapsed: true`) with its
controls under `controls:`. Groups are columns — as many as fit, capped by
`:::controls{cols=N}` — with labels and inputs aligned inside each; `wide: true` gives a control a
full row. Works on demo and page-state panels; panels without headings are unchanged. A big
page-state panel's strip lists only the values changed from their defaults. The reference page
(`examples/complaint-handling/docs/main/controls.md`) has a grid-sized demo and a grouped state panel.

### Changed — `segmented` and `radio` are two control types (2026-12-01)

What was `type: radio` drew a row of joined buttons; it is now **`type: segmented`**. **`type: radio`**
is a plain radio group (native radios with their labels). Both are the same native radio group
underneath — keyboard, screen readers, `:::when`, bindings and `control()` treat them alike. No alias:
every existing panel (examples, `form-integration.md`, web-commandpalette-docs) now says `segmented`.
The reference page `examples/complaint-handling/docs/main/controls.md` shows every control type.

### Fixed — clicking a segmented control deep in a page scrolled the whole layout away (2026-12-01)

The hidden radio inside a segment (`.kd-control__segment input`, `position: absolute`) had no
positioned ancestor, so it was placed against the page instead of the content's scroll box: it stayed
where it was first laid out — far down the document — while the content scrolled. Clicking a segment
focuses it, and the browser scrolled the whole document to it, pushing the shell off screen. The
segment is now its positioning context.

### Added — local states: a series of examples, each with its own bar (2026-12-01)

A page state describes the reader's situation for the whole page; a **local** state is one
example's knobs. `:::controls{state=ex1 local}`, or front matter `controls: local` for every state
on the page (`page` on a bar overrides it).

- Local states stay out of the URL.
- A local bar and the `:::when` blocks it drives are framed as one box, the bar as its header
  (`.kd-scope`) — when they are siblings and the run starts and ends with the state's own blocks.
- Local pins take turns: the strip shows the last local bar scrolled past, also between examples,
  until its example has left the screen and the next bar is on screen (the last one hides with its
  example).
- The pin strip now overlays the top edge (zero-height dock) instead of reserving space with a
  scroll correction, which flip-flopped at the end of the page; visibility is checked on scroll
  (passive, once a frame) instead of by IntersectionObservers, which missed small final scrolls.
- keen-markdown: mermaid's own start-on-load is switched off before `load`, so diagrams in hidden
  branches are no longer drawn at zero size (`translate(undefined, NaN)` errors).
- Example page: `examples/complaint-handling/docs/main/who-can-do-what.md`.

### Changed — the page-state pin is a strip docked at the top of the content (2026-12-01)

The floating pill (a zero-height sticky slot after the bar) was easy to miss yet hid the text under
it. It is now a full-width, opaque strip moved into a `.kd-state-dock` at the top of the content's
scroll box, sticky under the navbar; showing / hiding it corrects the scroll so the text doesn't
move. Also fixed: jumping past the bar (an anchor link) never showed the pin — the bar's position is
now read live instead of from the observer's last entry.

### Fixed — the shell slid under the navbar (2026-12-01)

The document was 100vh + 4.8rem tall: pure-css' `.pc-layout` top margin collapsed through the
sticky `<body>` (its `overflow` goes to the viewport, so it doesn't contain the margin). Any window
scroll — wheel chaining past the content's end, focus — moved the whole shell up: the content's top
(and its scrollbar arrow) went under the navbar and the footer floated above the window's bottom.
`body.pc-layout--sticky { display: flow-root }` in the harness CSS until pure-css (fixed in its
`_layout-container.scss`) is re-vendored. Mermaid's invisible tooltip, appended to `<body>` after the
shell, added another 6px on pages with diagrams — now parked at the origin.

### Added — page state: `:::controls{state=…}` and `:::when` (2026-11-30)

Content that depends on the reader's situation — a process whose steps and deadlines depend on the
channel, a permissions model's "when a plain user does X". A named state bar holds values for the
whole page; `:::when{state.control=value}` blocks show only while their conditions hold.

- Every branch is rendered on the server with a caption ("When Channel = Phone · VIP customer");
  the runtime only hides the ones that don't apply (server-marked for the initial values, hidden via
  `@media (scripting: enabled)` — no flash). Without JavaScript every branch shows.
- The situation travels in the URL (`?complaint.channel=phone`, `replaceState`), so a link opens it.
- Table-of-contents entries inside hidden branches drop out.
- **The pin**: while the bar is scrolled away and a branch reading it is on screen, a summary sticks
  under the navbar; it opens the controls as a pureCss menu layer. Both copies are one state.
- Mistakes render visibly: unknown state / control / value, a duplicate state, a button or binding
  in a state bar.
- `:::controls` moved out of the demo extension into `KeenDocs.Extensions.Controls`
  (`ControlsBar` draws a bar); the runtime is `priv/web/keendocs/controls.js`; bar classes are
  `kd-controls` / `kd-control*` (were `kd-demo-controls` / `kd-demo-control*`).
- keen-markdown: directive attribute keys may contain dots.
- keen-markdown: a mermaid diagram renders the first time it is shown — one in a branch that was
  hidden at load used to render broken and never redraw.
- keen-markdown: mermaid diagrams follow light/dark mode (the default theme's dark edges were
  invisible on a dark page) and redraw when the mode switches.
- Example doc set: `examples/complaint-handling`. Doc: `docs/page-state.md`.

### Added — `:::controls`: declared demo controls (2026-11-29)

A demo's knobs used to be hand-written `<button>`s and `<select>`s inside its markup — unthemed, a
different look on every page, and shown in the demo's "source" as if they were the component's
usage. `:::controls` declares them instead (`KeenDocs.Extensions.DemoControls`):

```
:::controls
- type: button
  label: Open the Numbers context
  call: controller.openWith
  args: [":n 1"]
- type: radio
  label: open-key
  attribute: open-key
  options: [k, p, { label: "(off)", value: "" }]
- type: select
  label: labels
  name: lang          # handled in :::run with control("lang", fn)
  options: [{ label: English, value: en }, { label: Čeština, value: cs }]
:::
```

- Types `button`, `select`, `radio` (segmented), `checkbox`, `text`, `number`; bindings
  `attribute:` / `property:` / `call:` + `args:` need no JS, anything else goes through
  `control(name, fn)` in `:::run` (current value at once, then every change).
- Drawn **inside** the demo, above its live area, in one theme-token bar (light and dark). The
  pairing runs on the whole tree in the demo extension's `document/3`, so a `:::controls` may sit
  before or after the `:::run` and nothing is moved in the browser; output stays deterministic.
- Mistakes show on the page: a stray block, prose between demo and controls, an unknown type, a
  missing label, two bindings, a select without options, a body that isn't a YAML list.
- One runtime module, `priv/web/keendocs/demo-controls.js`, loaded once per page that has a bar
  (inlined into the standalone POC page). No globals: state lives on the bar element.
- `out()` now prints into the demo's live pane (it used to land under "source"); a component with
  no box of its own (a palette) leaves the log flush with the pane's top.
- The web-commandpalette docs use it on all four demos (plus `open-key`, `display` and
  `search-debounce` as attribute bindings); `priv/content/form-integration.md` drives a real
  `<web-multiselect>`'s `search-placeholder` / `show-checkboxes`. 13 tests.

### Added — a real content repo: `../web-commandpalette-docs` (2026-11-29)

The first doc set written for a real component rather than a stand-in, in its own content repo
(sibling of this one, not inside it): `@keenmate/web-commandpalette`,
five pages (overview, commands & wizards, search, labels & i18n, reference) with four live demos.
The demos talk to the docs server: the wizard's live branch step and the search provider `fetch`
JSON shipped in the bundle's `assets/data/`, with `AbortSignal` passed through and every provider
call logged on the page.

- **`cdn_package`** — a `cdn.script` / `cdn.style` path starting with a single `/` is a same-origin
  URL used as given, so a page can load a build shipped in its own bundle. npm has the palette's
  rc02, the repo is at rc03 (breaking renames), so the docs ship the rc03 `dist` as an asset; moving
  to jsdelivr later is a one-line front-matter change. `//host` stays a package path.

### Fixed

- **Sidebar alignment** — section headings and the version label now start at the link text's edge
  (one `--pc-sidebar-inset`, default 1.1rem), as in pure-admin; they kept pure-css's 1.6rem while
  keen-docs had narrowed the links, so headings sat further right than the items under them.
- **Navbar brand** — the doc set suffix beside the wordmark gets its own gap (`keen-docs  / WEB
  COMMAND PALETTE`, not `keen-docs/ WEB…`), and the brand colours fall back to the `--base-text-color-*`
  tokens instead of light-mode hex, so the wordmark stays readable in dark mode.
- **Ingest** — re-publishing a bundle with no `shared/` folder crashed with a 500
  (`BadBooleanError`: `nil && …` fed to `or`); the first publish hid it because the doc set
  counted as changed. Regression test in `ingest_test.exs`.

### Added — publishing: the `keendocs` CLI and the ingest endpoint (2026-11-29)

Content no longer has to be seeded by SQL: a content repo publishes itself. Format and contract in
`docs/content-bundle.md`; worked example in `examples/example-component` (two version lines, a
nested slug, a shared page, set-wide and per-version assets, an external nav link).

- **`cli/`** — `@keenmate/keendocs` 0.1.0 (Node ≥18, one dependency, `yazl`): `validate`, `pack`,
  `publish [--target] [--variant] [--dry-run]`. Layered `keendocs.json` / `.keendocs.json` /
  `~/.keendocs.json` and API-key resolution like pure-admin-cli. Deterministic zips; a generated
  `manifest.json` with per-file sha256 and rolled-up `contentSha` / `variantShas`. 11 `node:test` tests.
- **`POST /api/doc-sets/upload`** (`KeenDocs.Web.PublishApi`) — Bearer API key from
  `config :keen_docs, KeenDocs.Publish, api_keys:` (401; `FILL_ME_UP` never accepted), CLI version
  gate (426), every validation error in one 422, `?dryRun=1`. Dev key `dev-publish-key` in `dev.exs`.
- **`KeenDocs.Publish.Bundle`** — the safety boundary: zip entries checked before extraction
  (zip-slip, counts, sizes), extraction in memory, every sha verified, strict JSON shapes, a
  whitelisted `settings` (CSS values and colours bounded so nothing breaks out of the inline
  `<style>`), http(s)/relative URLs only, every page rendered before it is accepted. npm-style
  `appliesTo` ranges expand to the stored half-open bounds.
- **`KeenDocs.Publish.Ingest`** — one transaction: doc set + packages, set-wide assets, `shared/`,
  each bundled variant diffed by sha (unchanged files write nothing, removed pages/assets are
  deleted), the default variant kept across a `--variant` publish, nav targets checked against what
  exists and the nav rewritten only when it changed. A dry run rolls back.
- **`KeenDocs.Repo.transaction/1`** — the generated wrappers join a transaction without a connection
  argument (the connection is scoped to the calling process for the duration, as Ecto does);
  `pool_size` 10.
- **Nested slugs** — `/:set/*rest` replaces `/:set/:seg` + `/:set/:variant/:slug`, so
  `/example-component/2.x/features/basic` and nested doc-set-wide pages resolve.
- **Bundle assets** — `/:set/_assets/*` and `/:set/:variant/_assets/*` serve `public.doc_asset`
  with a whitelisted content type (`KeenDocs.Publish.AssetTypes`), `nosniff`, the sha as ETag (304
  on match) and a `sandbox` CSP on SVG.
- **Sidebar** — a nav leaf the reader's version doesn't have (and a section left empty) is hidden
  instead of linking to a 404.
- Tests: bundle validation (11), ingest against the DB (5), the upload API (5), the sidebar filter
  (2) — 74 total; e2e 25/25.

### Added — database groundwork for publish/ingest (2026-11-28)

- Regenerated `KeenDocs.Database` for keen-docs-database's publish write path: `ensure_doc_asset`,
  `get_doc_asset`, `list_doc_assets`, `list_documents`, `delete_document`, `delete_doc_asset`,
  `delete_doc_nav`, `delete_unreferenced_content_blobs`; `ensure_doc_nav` takes `_url` and
  `get_doc_nav` returns it.
- The sidebar renders an external-link nav leaf (`url`) as a plain link (the seed's "GitHub ↗").
  Nothing serves assets or ingests bundles yet — that's the next step.

### Added — layout + content width (pure-admin's fluid / container model, 2026-11-28)

- **Layout width** — the app shell is `fluid` (default) or a pure-css `pc-container-sm|md|lg|xl|2xl`
  body class (768–1920px, centred and framed; the navbar follows). **Content width** — the main
  column's reading measure, `readable` (the previous fixed 1024 / 1344px cap) or `full`
  (`kd-content--<value>` body class). Both were hardcoded before and could not be changed anywhere.
- Resolved by `KeenDocs.Web.LayoutWidth`: the reader's choice (`kd-layout` / `kd-content` cookies) →
  the doc_set's `settings.layout` → the theme render block's new `width` key → `fluid` + `readable`.
  Values are whitelisted; the classes are server-rendered on `<body>` (no flash).
- Settings panel: **Layout width** and **Content width** selects with a "Site default (…)" option.
  They flip the class live (no reload; fit.js gets a `viewport:resize` so the narrower navbar
  re-folds) and write the cookie for the next render. Reset clears both.

### Fixed — doc body indented inside its own column

- Doc pages wrapped the body in `article.kd-page`, the standalone POC's page shell, so the app got
  the POC's padding (and 1200px cap) on top of the main column: the body text sat 24px right of the
  page head. The app now uses a style-free `article.kd-doc`; `.kd-page` stays POC-only.

### Changed — keen-docs CSS migrated to the pure-css 2.0 token vocabulary

- `--base-accent-color*` → `--base-primary-color*`, `--base-accent-color-light` →
  `--base-primary-bg-subtle`, `--base-*-bg-light` → `--base-*-bg-subtle`, `--base-*-text` →
  `--base-*-text-color`, `--base-text-on-*` / `-text-color-on-accent` → `--base-on-*-text-color`,
  `--pc-accent` → `--pc-primary-color`, `--pc-accent-hover` → `--pc-primary-bg-subtle`, `--pc-danger`
  → `--pc-danger-color`; dropped `--base-focus-ring-color` / `--base-inverse-bg` (removed in 2.0). The old
  names were defined only by keen-docs' own dark palette, so under an installed theme (cobalt2)
  everything fell back to light literals: white-on-white callouts, default-blue links. The
  per-doc_set `accent` now writes the 2.0 names.
- Links (body + footer) read `--pc-link-color`; `.km-card__header` sits on the primary fill with the
  derived `--base-on-primary-text-color`.
- `kd-checkbox` re-copied from pure-admin's `.pa-checkbox`: the tick is the shared `--base-icon-check`
  mask in `--base-on-primary-text-color` (was a CSS border tick hardcoded `#fff` — white on
  cobalt2's yellow), with `--kd-checkbox-*` tokens.

### Fixed — code blocks and footer links

- The global `code{…}` chip style also hit `pre > code`, drawing stray bars; scoped to
  `:not(pre) > code`. Lumis' per-line `div.l-line` blocks plus its newline separators doubled every
  line inside `<pre>`; the lines are now inline.
- Footer centre links had no gap ("Theme DesignerAll components").

### Added — browser e2e suite (Playwright, 2026-11-28)

- **`e2e/`** — 25 specs over the real harness (`/web-multiselect`, seeded DB): pure-css script order
  and runtime, the mobile drawer (open / Esc / scrim / toggle / breakpoint close, scroll lock, focus
  return), the More menu (placement, Esc, outside click), fit shedding, search relocation, and the
  settings / profile panels. Every test also fails on a page error, console error or a 4xx/5xx script
  or stylesheet. pure-css' own behaviour stays covered by `../pure-css/e2e`.
- `package.json` (test runner only) + `playwright.config.ts`; `make e2e-install` / `e2e` / `e2e-ui`.
  Reuses a server on :4000, else starts `mix run --no-halt`. `E2E_CHANNEL=chrome` runs on the system
  Chrome.

### Changed — settings and profile panels are pureCss.overlay layers

- **Esc now closes the settings and profile panels** (it didn't before), and both get
  `aria-expanded` and focus return from the overlay stack. Settings is non-modal (no scroll lock);
  profile is modal (shared scroll lock + Tab trap).
- **Profile panel JS moved out of View's inline script** into `priv/web/keendocs/profile-panel.js`;
  the `kd-scroll-lock` class is gone (the shared pure-css lock replaces it).
- **The settings gear tab hides** while the mobile drawer or the profile panel is open (it floated over
  their scrims at z-index 9000).

### Changed — re-vendored @keenmate/pure-css 2.0.0-rc05 (local build, 2026-11-28)

- **Vendored from `../pure-css` 2.0.0-rc05** (mirrors base-css-variables 2.1.0, synced with
  web-components-core rc26): overlay stack, `pureCss.menus`, `viewport.breakpoint`, iOS-safe scroll
  lock shared with the web components, `[hidden]` always hides, blue-500 default primary.
- **New vendored JS:** `floating-ui.min.js` (+ LICENSE, flattened from pure-css' `src/js/vendor/`),
  `position.js`, `sidebar-drawer.js`; `make vendor-css` / `vendor-css-npm` copy them, `View` loads
  them in pure-css' order.
- **Mobile sidebar is pure-css' `sidebarDrawer`.** `kdToggleSidebar()` now just calls it; the
  hand-rolled `viewport:resize` normalizer and bare-body click listener are gone (the drawer adds
  scroll-lock, Esc, `aria-expanded` and focus return).
- `--pc-mobile-breakpoint` references → `--pc-breakpoint-mobile` (deprecated upstream in rc05).

### Added — reader theme picker in the settings panel (2026-10-05)

The settings panel gets a **Theme** select, like keen-pure-admin's — but server-resolved.

- **Options** are server-rendered from the installed themes' `theme.json` names (no manifests
  endpoint): *Site default (<the site's theme>)*, *Baseline*, then each theme. Omitted when no theme
  is installed.
- **Storage is a `kd-theme` cookie + reload**, not a client-side `<link>` swap: a keen-docs theme
  also carries a render contract (TOC rail, header composition) and may lock the mode, which only a
  server render can apply consistently. *Site default* deletes the cookie; *Reset to defaults* clears
  it too.
- **Resolution** (`Themes.resolve/2`): reader `"none"` → baseline; reader `<id>` → that theme if
  declared and resolvable, else ignored; otherwise the doc set's / config's theme.
  `Themes.reader_override?/1` drops the doc set's `accent`/`vars` micro-override when the reader
  chose, so a picked theme renders as designed. `Themes.choices/0` feeds the select.
- **Router**: a `put_reader_theme` plug reads the cookie into `conn.assigns`; every page now goes
  through `page/4`, which passes it to `View.layout/3` as `:reader_theme` (explicit, request-scoped)
  and sets `vary: cookie`. `View.sidebar_html` takes it too (the version control reads the render
  contract).
- Verified in Chrome (Playwright): pick → cookie → reload → themed, persists across pages,
  Baseline / Site default / Reset all behave, no page errors. 5 new tests (46 total).

### Changed — vendored @keenmate/pure-css 1.0.6 → 1.2.0 (local build) (2026-10-05)

Re-vendored from the `../pure-css` working copy with `make vendor-css` — 1.2.0 is not on npm yet
(latest published is 1.1.1), so `PURE_CSS_VERSION` (the `vendor-css-npm` pin) stays at 1.0.6 until it
ships; bump it then and re-vendor from the registry.

- **1.2.0 — palette + neutral-text utilities** now come with the bundle: `.bg-color-N`,
  `.border-color-N`, `.text-on-color-N`, `.surface-color-N` (slots 1–9, beside the existing
  `.text-color-N`) and `.text-body` / `.text-secondary` / `.text-caption` / `.text-lead`; plus the
  `--base-checkbox-scale` token. All `!important`. No keen-docs, keen-markdown, seed-content or
  cobalt2 class collides with them (checked).
- **1.1.x** — instant (non-animated) sidebar hover, the icon hover affordance, and the published
  theme `$base-*` override fix that `../keen-docs-themes` depended on. cobalt2 rebuilds byte-identical.
- Verified: tests green; hub, web-multiselect and the cobalt2-themed backend-guidelines page render
  unchanged.

### Added — installed themes, the pure-admin way (2026-09-29)

Themes from `../keen-docs-themes` are now actually loaded. Until now that repo's `cobalt2` built a
token file nobody linked, and `keendocs.json` held render-contract blocks for a "theme" (`nato`) with
no colours at all.

- **Declaration mirrors `pureadmin.json`.** `keendocs.json` (checked in) declares `themesDir` + the
  themes; a gitignored `.keendocs.json` deep-merges on top per machine. An entry of `{}` resolves to
  the snapshot at `themes/<id>`; `{"path": …}` (or a bare string) serves a package in place — the
  local override points `cobalt2` at `../keen-docs-themes/cobalt2`. Only declared ids resolve.
- **One `theme.json`, both halves.** `KeenDocs.Themes.render_block/1` now reads the theme's own
  `keendocs` block instead of an inline block in `keendocs.json`; `css_href/1` links its
  `dist/<id>.css`. Either half may be missing (layout-only or colour-only themes). The `nato`
  render-only entry is gone.
- **Serving.** `/themes/:id/dist/:file` and `/themes/:id/assets/*` (so a `../assets/…` url() inside
  the CSS resolves), traversal-guarded by `Themes.file/3`.
- **Cascade.** `pure-css.css` → theme CSS → inline (built-in dark palette, per-doc_set
  `accent`/`vars`, kd-* layers). A theme that ships CSS owns its modes, so the built-in
  `html.pc-mode-dark` palette — which would out-specify the theme's `:root` — is skipped for it.
- **`make themes-install`** snapshots every `path:` theme into `themes/` and writes
  `keendocs.lock.json` — the stand-in for `keendocs themes install` (no registry yet).
- **Single-mode themes lock the colour mode.** `Themes.modes/1` reads the default colour variant's
  `modes` from `theme.json`; `mode_lock/1` is `"dark"`/`"light"` when there's exactly one. A locked
  page stamps `class="pc-mode-dark" data-kd-mode-lock="dark"` on `<html>` server-side, drops the
  header toggle and the settings panel's Appearance section, and `pref_init_js` /
  `settings-panel.js` leave the class alone. cobalt2 (dark-only) no longer shows a dead toggle.
- **Seed.** `backend-guidelines` now runs on cobalt2 (keen-docs-database `999_examples.sql`); the hub
  and web-multiselect stay on the baseline.
- **Fixed: the right-rail TOC dropped under the content.** `content_region/3` put the page's several
  top-level blocks straight into the two-column grid, so they auto-placed into the rail column and
  pushed the TOC onto a new row. The body is now one grid cell (`.kd-main-cols__body`). Latent since
  the render contract landed — no active theme had turned the rail on until now.
- Tests: `test/keen_docs/themes_test.exs` (resolution, local override, undeclared ids, traversal,
  layout-only themes, install, mode lock). Themeless pages were diffed byte-for-byte against the
  previous commit on the seeded DB: the only changes are the `pref_init_js` lock guard and the
  `.kd-main-cols__body` rule.

### Changed — the navbar degrades by declared priority, not by media queries (2026-09-24)

The header was cramped: the search field squeezed to a sliver, its `/` hint wrapping to a second
line, the brand splitting into "keen-/docs". Root cause was that keen-docs used only **half** of
pure-css's `fit.js` — the *nav collapse* half (`data-pc-fit-nav`) — and hand-rolled the other half
as four viewport media queries. A viewport query can't know what is actually in the bar, so a
doc_set with four `header_links` and one with none degraded at the same width.

- **Fit slot ladder (`view.ex`).** `pc-navbar__end` is armed with `data-pc-fit-auto`; every on-bar
  control now declares its own `data-pc-fit` + priority, degrading lowest-first:
  `10` per-doc_set `header_links` → `15` `.kd-brand-set` → `20` Resolve → `25` `.kd-brand-label` →
  `30` `.kd-cta__label` → `40` `.kd-cta` → `45` search `/`-hint → `50` the search. `.kd-mode` and the
  profile button carry `data-pc-fit-ignore` — they stay reachable at every width. **Deleted** the
  1200 / 1150 / 768 / 560 media queries. The burger moved out of `pc-navbar__start` to be a direct
  child of `pc-navbar__inner` (matching pure-admin) so it sits outside the degradable zones.
- **The search relocates instead of disappearing.** It was `display:none` below 560px; it is now a
  `data-pc-fit-managed` relocate slot. fit measures and decides and hides the bar copy, but moves no
  DOM — new `priv/web/keendocs/navbar-search.js` reveals the sidebar twin
  (`.pc-sidebar__search--input`, a component pure-css owns) on the `pc:fit-relocate` event and carries
  a half-typed query across the swap. Two copies, one visible, each using its own native component.
  The aside's self-hide gained a `:not(:has(.pc-sidebar__search:not([hidden])))` guard so the
  sidebar-less hub reveals itself when the search lands there.
- **Fixed: the search box had no chrome at all.** Despite the name, **`.pc-navbar-search` is not a
  pure-css component** — the foundation references it only from a `:has()` rule and a fit.js comment;
  the real box lives in pure-admin core (`_command-palette.scss`), which keen-docs deliberately does
  not depend on. So the search rendered as bare inline content and *wrapped* rather than overflowing
  — and wrapped content never exceeds `clientWidth`, so fit saw no deficit and the row silently grew
  instead of shedding. `harness_css/0` now supplies the box, modelled on the `.pc-sidebar__search`
  twin pure-css *does* own (same height, tokens, radius) so the two swapped boxes read as one
  component. Written up for upstream in **`docs/pure-css-feedback.md`**.
- **Fixed: the brand wrapped.** `.kd-brand` is now also `.pc-app-header`, inheriting pure-css's
  `white-space: nowrap` + `flex-shrink: 0` instead of splitting mid-word.
- **Removed two local copies of rules pure-css now owns** — `.pc-navbar__center:has(.kd-search)`
  (upstream as `:has(.pc-navbar-search)`) and the `start`-shrink workaround (upstream as
  `.pc-navbar__start:has(.pc-navmenu[data-pc-fit-nav])`).

### Added — `header.navCollapse` theme key + data-driven nav priority (2026-09-24)

- **How the top nav folds is now a theme decision** (`themes.ex` render contract):
  `"menu"` (new default — a generated "More ▾" dropdown that stays in the bar), `"sidebar"` (the
  previous behaviour: real `.pc-sidebar__*` items under "Browse" in `#kd-nav-overflow`), or `"off"`.
  Both destinations are declared unconditionally, so a theme switches modes with one key and no
  markup change.
- **Per-item collapse priority comes from the data, not DOM order.** `get_site_nav` now projects
  `sort_order`, which `nav_priority/2` inverts (`100 - sort_order`) so the item an editor put first
  is the last to yield; the active section is pinned at `900` above the whole ladder. Previously
  every non-active item tied at the default and shed in markup order.

### Fixed — `make db-gen` deleted committed code on macOS (2026-09-24)

The target ran `rm -rf lib/keen_docs/database` **before** invoking `./db-gen-linux`, for which there
is no darwin build — so on a Mac it removed 25 committed generated files and then failed, leaving
nothing. `db-gen` now selects by platform, **preflights the generator before deleting anything**, and
on macOS runs the linux binary through an amd64 podman container (rewriting the connection host into
the gitignored `.local.db-gen.json` rather than putting the DB password on a command line). Verified:
a full wipe-and-regenerate produces a byte-identical tree.


### Changed — pure-css-only: adopt the rc06 app shell + JS runtime, drop the pure-admin dependency (2026-08-30)

`@keenmate/pure-css` rc05 relocated the whole **app shell** (navbar / sidebar / layout / footer) into
the foundation, de-branded to **`pc-*`**, and shipped a dependency-free **JS runtime** (`pure-css.js`,
`fit.js`, `navbar-dropdown.js`, `sidebar-resize.js`); rc06 made that shell render standalone (see the
fixes below). keen-docs now consumes pure-css **directly and exclusively** — **zero pure-admin
dependency**.

- **Vendoring (`Makefile`, `router.ex`).** Pinned `PURE_CSS_VERSION` → `1.0.0-rc06`. `make vendor-css`
  now vendors the full **`pure-css.css` bundle** (vars + reboot + scrollbars + grid + utilities +
  the pc-* shell) plus the JS runtime into `priv/web/vendor/pure-css/`. Removed `vendor-pa-core` and
  `seed-themes`; deleted `priv/web/vendor/pure-admin/` (core.css, navbar-collapse.js, sidebar-resize.js).
  `/vendor/pure-css/:file` now serves `.js` as `text/javascript`; the `/vendor/pure-admin/:file` route
  is gone.
- **Shell → `pc-*` (`view.ex`).** Navbar / navmenu / layout / sidebar / footer markup + the inline
  harness CSS moved `pa-*` → `pc-*`. `styles/1` collapsed to a single path: link `pure-css.css`, then
  inline keen-docs' `<style>` (dark override → accent vars → components → harness → content). Dropped
  `core_link`, the overlay/replace theme branches, and the `pa-color-*` html variant class.
- **Components → keen-docs' own `kd-*` (copied verbatim from pure-admin).** The pure-admin widgets
  keen-docs borrowed (buttons, checkbox, the profile + settings panels, tabs) live in the new
  `priv/web/keendocs-components.css` as keen-docs-OWNED `kd-*` copies. `.kd-btn` is pure-admin's
  compiled `.pa-btn` **verbatim** (only `pa-btn`→`kd-btn`), plus pure-admin's `--pc-btn-*` component
  tokens copied into a `:root` block (pure-css doesn't emit them; they resolve off the
  `--pc-accent`/`--pc-danger`/`--pc-main-bg`/… that pure-css base.css does). To restyle, re-copy from
  pure-admin — don't hand-tune. (`.kd-badge` reuses the existing harness rule.)
- **Fixed: shell + panels render correctly standalone.** (a) rc06 gives every `pc-*` shell rule a
  `--base-*` fallback (`var(--pc-navbar-bg, var(--base-main-bg))`, …), so the navbar / sidebar / footer
  paint from the base contract alone — rc05 had them reference component tokens pure-css never emits, so
  keen-docs got a transparent navbar + faint buttons. keen-docs supplies NO `--pc-*` shell tokens. (b)
  rc06 also unified `--pc-border-radius*` onto `--base-border-radius-*` (rendered radii: -sm 2→4px, mid
  4→6px). (c) The slide-in `kd-profile-panel` / `kd-settings-panel` now carry `z-index:9000` — the fixed
  navbar is `z-index:4000` and otherwise rendered OVER an open panel.
- **JS runtime (`view.ex`, `settings-panel.js`).** Script tags now load the pure-css runtime
  (`pure-css.js` → `fit.js` → `navbar-dropdown.js` → `sidebar-resize.js`) + `pureCss.components.initAll`.
  Nav folding moved from the dead `data-pa-nav-collapse*` (old `navbar-collapse.js`) to **`data-pc-fit-nav*`**
  (fit.js absorbed nav-collapse). Sidebar resize uses `window.pureCss.components.sidebarResize` +
  `.pc-layout__sidebar--resizable` / `.pc-sidebar-resize`.
- **Themes (`KeenDocs.Themes`, `keendocs.json`, `config.exs`).** The pure-admin theme **stylesheet
  bundles** (aurora/corporate/dhl/dracula/nato) are gone (deleted `priv/web/vendor/themes/`, the
  `/themes/...` routes, `seed_from`/`installed?`/`overlay?`/`default_variant_class`). What survives is
  the keen-docs-NATIVE **render contract** (`render_block/1` + `@render_defaults`: hero / TOC / navbar
  composition), now keyed on a plain contract NAME from `keendocs.json`. Default `config :keen_docs,
  :theme` → `"none"`.
- Verified: `mix test` green (29/0); `make dev` + `curl /` renders `pc-*` shell + `kd-*` components
  (styled, inlined), all runtime JS + the bundle serve 200, the old `/vendor/pure-admin/` route 404s,
  zero `pa-*` shell / `data-pa-nav` / pure-admin refs in output. Interactive fold/resize/drawer verify
  in a browser (fit.js `data-pc-fit-nav="sidebar"` folds the top-nav into `#kd-nav-overflow`).

### Fixed — navbar markup migrated to pure-admin's `pa-navbar`/`pa-navmenu` contract (2026-08-28)

The vendored pure-admin `core.css` (rc17) had renamed the top-bar BEM block `pa-header__*` →
`pa-navbar__*` and split the nav out into a standalone **`.pa-navmenu`** component, but `view.ex`
still emitted the old `pa-header__*` classes for the regions, nav, dropdowns and profile button —
so `core.css` styled none of it and the whole bar rendered unstyled. Migrated the emitted markup
(and the inline harness CSS + the profile-panel outside-click JS selector) to the current contract:

- Header regions `pa-header__{start,burger,center,end,profile-btn,profile-name}` → `pa-navbar__*`
  (all defined in `core.css`).
- Top nav `<nav class="pa-header__nav pa-header__nav--start">` → `<nav class="pa-navmenu">` (the zone
  now determines the side; no per-side modifier), with items `pa-navmenu__item`,
  `pa-navmenu__item--{active,has-dropdown}`, `pa-navmenu__link`, `pa-navmenu__dropdown`. The
  `data-pa-nav-collapse*` / `data-pa-nav-priority` wiring is **unchanged** — the vendored
  `navbar-collapse.js` still drives `.pa-navmenu[data-pa-nav-collapse]` (it's a separate component
  from the newer `fit.js`).
- Brand wrapper `pa-header__brand` → **`kd-brand`** (keen-docs owns the brand look via harness CSS;
  keeping it a `kd-*` class preserves the exact styling and avoids inheriting `core.css`'s
  `.pa-app-header` slot rules).
- Verified end-to-end: `mix run` + `curl /` renders `pa-navbar__*` + `pa-navmenu` (0 `pa-header`),
  HTTP 200; `mix test` green (29/0).

**Known gap (not fixed here):** the vendored **theme bundles** (`aurora/corporate/dhl/dracula/nato`)
and the calm template still carry `.pa-header__*` navbar overrides (corporate/nato ~41 each) targeting
the dead classes, so a themed navbar currently falls back to `core.css`'s base look instead of its
theme accent. Unlike the mode/grid rename, this is **not** a clean 1:1 sed (`.pa-header__title` →
`.pa-page-header`, `.pa-header__dropdown--level` → `.pa-navmenu__dropdown--level2`, brand →
keen-docs' `.kd-brand`) — it belongs in the upstream theme rebuild before the next re-vendor.

### Fixed — finish the `pa-` → `pc-` rename: dark mode + theme grids; re-sync `base.css` to rc04 (2026-08-28)

Auditing rc04 adoption surfaced the same class of straggler as the navbar fix below: the
`pa-` → `pc-` de-brand had renamed the **CSS variables** everywhere but left the **mode class
and grid class selectors** on the dead `pa-` prefix in several files, so anything reading them
silently no-op'd.

- **Dark mode was broken.** `priv/web/dark-theme.css` scoped its whole `--base-*` override to
  `html.pa-mode-dark`, but `view.ex` adds/toggles `pc-mode-dark` — nothing matched, so every page
  stayed light under a dark toggle. Fixed the selector (+ comment). The **calm template**
  (`priv/templates/calm/dist/calm.css`) had the identical bug across its dark block (8 selectors)
  and also styled `.km-showcase > .pa-row` (grid now emits `.pc-row`) — both renamed.
- **All five vendored theme bundles** (`aurora/corporate/dhl/dracula/nato`) still scoped dark mode
  to `html.pa-mode-dark` (77 refs, 0 `pc-mode-dark`), and `corporate/dracula/nato` — which *replace*
  `core.css` and ship their own grid — carried the **old `.pa-row`/`.pa-col`/`.pa-offset`/`.pa-hide`/
  `.pa-show`/`.pa-cq` grid** (0 `.pc-row`). Renamed the mode class in all five and the grid family in
  the three; pure-admin **chrome** classes (`.pa-navbar`/`.pa-layout`/`.pa-sidebar`/…) are deliberately
  left `pa-` (that's pure-admin's contract, not the foundation's). **Note:** these theme files are
  **vendored** — like the navbar patch, this must be re-applied upstream (theme build) before the next
  re-vendor, or it regresses.
- **Re-synced the vendored pure-css layers to rc04** via `make vendor-css-npm` (pinned npm, not the
  local `../pure-css` which is already at rc05). This replaced the stale pre-rc04 `base.css`
  (313 lines, 67 `--pc-<component>` tokens) with rc04's **base-only** emission (148 lines, 0 component
  tokens); the component tokens are provided at runtime by the linked pure-admin `core.css`.
  `utilities.css` also picked up rc04's sizing/flex additions.
- Refreshed stale `.pa-row`/`.pa-col-*` comments in `keendocs.css`. Verified: `make poc` rebuilds and
  `mix test` is green (29/0); repo-wide sweep shows no stale mode/grid `pa-*` selectors outside the
  do-not-hand-edit `layout.css` banner comment.

### Fixed — navbar ignored the theme; finish the `header` → `navbar` token rename (2026-08-27)

The rc01 → rc04 pure-css bump applied the `--pa-*` → `--pc-*` rename but **skipped rc03's
`header` → `navbar` top-bar token rename**, so the two cascades were split: pure-admin
`core.css` (which styles the navbar) consumes `var(--pc-navbar-*)`, while the vendored
themes still *defined* `--pc-header-*` and the vendored chrome + `view.ex` still *read* it.
With nothing defining `--pc-navbar-bg`, the navbar fell back to its baked `#ffffff` default
under every theme — a white bar (with light text) on the dark themes. Renamed the five
top-bar tokens `--pc-header-{bg,border-color,text,text-secondary,profile-name-color}` →
`--pc-navbar-*` across the 5 vendored theme CSS files, `layout.css`, `profile-panel.css`,
and `view.ex` (114 refs); the `--pc-card-header-*` / `--pc-table-header-*` component tokens
are deliberately left untouched. **Note:** the theme + chrome files are vendored — this
local patch must be re-applied upstream (theme build + pure-admin chrome) before the next
`make vendor-css`, or the rename regresses.

### Changed — foundation namespace `pa-` → `pc-` (2026-08-26)

Tracked pure-css rc04 / pure-admin-core: the foundation's grid + mode classes
(`pa-row`/`pa-col*`/`pa-mode-*` → `pc-*`) and its whole runtime CSS-variable surface
(`--pa-*` → `--pc-*`) are de-branded. Re-vendored `pure-css` + `core.css` from the local
sibling builds (`make vendor-css`) and flipped the vendored theme CSS + authored
`view.ex` / design experiments / docs to `--pc-*`. `--base-*` (web-component bridge) is
unchanged.

### Added — reader settings panel (pure-admin offcanvas), sidebar-resize as a setting (2026-08-11)

Ported pure-admin's floating **settings panel** — the gear-tab offcanvas drawer, styled entirely by
the already-vendored `core.css` (`.pa-settings-panel*` + `.pa-checkbox`), so this is markup + JS +
wiring with no new CSS. Scoped to the preferences keen-docs actually supports (no theme-manifest
fetch / container-width / RTL / profile options from pure-admin's demo panel — the theme stays
server-resolved per doc_set / config).

- **Controls** — Appearance (Auto/Light/Dark), Font size (rescales the `<html>` rem base via core's
  `.font-size-*`; default 10px = keen-docs' base), Font family (`--base-font-family` override, Google
  fonts pulled on demand), Sidebar (Docked/Hidden + a Resizable checkbox), and Reset to defaults. All
  persist to `kd-*` `localStorage` and apply **without a reload**.
- **Sidebar resize is now a setting** — the aside no longer hardcodes `pa-layout__sidebar--resizable`;
  the panel adds/removes it (default **on**, preserving prior behavior) and (re)inits or strips the
  vendored `sidebar-resize.js` handle. "Hidden" toggles `body.sidebar-hidden` (core collapses the
  docked sidebar to reclaim reading width; independent of the mobile `sidebar-visible` burger overlay).
- **No-flash restore** — `pref_init_js` (renamed from `mode_init_js`) now restores **both** the colour
  mode and the font-size class in the `<head>` pre-paint, since both toggle a class on `<html>` and
  restoring them from the end-of-body panel script would reflow. The panel only reflects these into its
  controls; font-family + sidebar states (which don't reflow) are restored by the panel script.
- **Serving** — the panel driver is keen-docs' own `priv/web/keendocs/settings-panel.js` (its control
  set differs from pure-admin's demo, so it's *not* vendored), served via a new `/keendocs/:file` route.
- Verified end-to-end (Playwright): open/close (toggle + outside-click), each control's effect + its
  `localStorage` key, pre-paint mode/font-size restoration on reload, panel reflecting persisted state,
  and the resizable-off setting suppressing the handle across a reload.

### Fixed — adopted pure-admin's real app-shell sidebar; killed the navbar overlap (2026-08-10)

Three navbar/sidebar defects surfaced together (thin sidebar, sidebar not reaching the footer,
navbar items overlapping the search). All three were keen-docs *diverging* from pure-admin's own
layout rather than using it — so the fix was to converge, again.

- **Full-height sidebar (app-shell)** — switched the page to pure-admin's **sticky layout mode**
  (`<body class="pa-layout--sticky">`). The aside is now a stretched flex child spanning
  header→footer with its own internal scroll (verified: aside bottom = footer top at every width);
  the footer stays pinned. Removed the harness override (`.pa-layout__sidebar{position:sticky;
  align-self:flex-start;max-height}`) whose `align-self:flex-start` was collapsing the sidebar to its
  content height. **Behavioural note:** content now scrolls inside `.pa-layout__content`, not the
  window — the faithful pure-admin admin-shell model.
- **Resizable sidebar + real width** — the aside carries `pa-layout__sidebar--resizable` and we
  vendored pure-admin's `sidebar-resize.js` (drag handle, min 18rem / max 50rem, `localStorage`,
  double-click reset; writes `--pc-local-sidebar-width`). The harness now pins the width to that var
  so it beats core's `@media(769–1024px){width:16rem}` tablet reduction — which was the "very thin"
  (160px) sidebar. Core's ≤768 auto-hide (burger overlay) still wins on specificity.
- **Navbar overlap → honest collapse** — the top-nav *was* collapsing by real measurement, but the
  search still overlapped items by 37–66px. Root cause: the search's `min-width:18rem` sat on the
  input (a grandchild), so flexbox only reserved `.pa-header__center`'s own `min-width:0`, let center
  grow to a sliver, and the search overflowed onto `start`/`end` — a deficit `navbar-collapse.js`
  couldn't see (it measures the nav's slot, which never shrank). Fix: move the reserve onto the
  **flex item** (`.pa-header__center{min-width:18rem}`, search `min-width:0`). Now flex shrinks
  `start` → the nav's slot shrinks → the collapse folds items into the sidebar until the search fits.
  Result: a clean 16px gap on both sides across 561–1400px, search keeps 186–252px, nav folds
  5→4→3→2→1 as space tightens. Also shed the ~190px stacked brand wordmark to the logo alone below
  1150px (`@media(max-width:1150px){.kd-brand-label{display:none}}`) so the fold has room before it
  starts.
- **Vendoring** — `make vendor-pa-core` now also copies `navbar-collapse.js` and `sidebar-resize.js`
  from `../pure-admin`, so the three vendored artifacts re-sync together (README updated).

### Changed — converged navbar/sidebar onto pure-admin rc09 (navbar-collapse.js), dropping our hand-rolled overflow (2026-08-08)

pure-admin rc09 shipped a first-class version of exactly what we'd hand-rolled (*"responsive navbar
collapse + nav active state + sidebar section"*), and it even uses the class names we'd invented. Rather
than maintain two implementations, we adopted pure-admin's as-is — the navbar/sidebar are now **one
implementation**, not a parallel keen-docs copy.

- **Baseline bump** — re-vendored `core.css` from pure-admin **2.9.0-rc11** (`make vendor-pa-core`),
  which brings `.pa-header__nav-item--active` (a currentColor pill), `.pa-sidebar__section`,
  `.pa-sidebar__divider`, and the `data-pa-nav-collapse` layout contract (nav `overflow:visible` +
  shrinkable `pa-header__start`).
- **Vendored `navbar-collapse.js`** (rc09, self-contained vanilla JS, `ResizeObserver`, auto-init,
  `window.PaNavCollapse`) → `priv/web/vendor/pure-admin/`, served by `/vendor/pure-admin/:file` (now
  content-type-by-extension) and `<script>`-loaded at body end. It's progressive enhancement: the SSR
  output is unchanged/deterministic; the JS only reflows client-side by viewport.
- **Priority-driven overflow → sidebar** — the top-nav carries `data-pa-nav-collapse="sidebar"` +
  `data-pa-nav-collapse-target="#kd-nav-overflow"`; as the header narrows the JS folds the
  lowest-priority items into the sidebar under a "Browse" `.pa-sidebar__section` (leaves → links,
  dropdowns → collapsible toggle groups), and restores them as it widens. Replaces our all-or-nothing
  CSS breakpoint with real per-item measurement. rc11 dropped the old auto-pin of the active item, so we
  pin it ourselves — `top_nav_html` emits `data-pa-nav-priority="100"` on the current section, keeping it
  on the bar while the rest collapse first.
- **Sidebar everywhere** — `layout/3` always renders a sidebar host containing the overflow target, so
  even sidebar-less pages (the hub) receive the fold-in. The empty host and an otherwise-empty aside
  self-hide via `:has()`, so the hub reads full-width until items actually overflow, then *grows* a
  sidebar. (Answers the standing point that pure-admin assumes a sidebar exists.)
- **Injected-block polish** — the folded-in "Browse" items now match the doc-nav look: no bullet icons
  (`data-pa-nav-collapse-icon=""`), the dropdown caret is a CSS `::after` (not text) so rc11's `labelOf()`
  can't copy it into the rebuilt label (was showing our ▾ *and* the sidebar chevron — a double toggle),
  toggle rows share the link padding token, and the populated overflow host gets `margin-bottom` so it
  isn't crammed against the version pill. Also aligned a folded group's toggle label with the leaf links:
  the DHL theme moves the active bar to `border-inline-start` on `.pa-sidebar__link` (a 3px left inset)
  but not `.pa-sidebar__toggle`, so the toggle label sat 3px left — DHL now applies the same border to
  both. Doc-nav section headings are native `.pa-sidebar__section` (DHL restyled from the old `kd-nav-section`).
- **Removed** the hand-rolled `sidebar_hubnav_html`/`hub_target`, the `kd-sidebar-hubnav` +
  `kd-nav-section` CSS, the custom `.pa-header__nav-item--active` rule, and the `@media` that hid
  `.pa-header__nav` — all superseded by the native mechanism. Doc-nav section headings are now native
  `.pa-sidebar__section`.


### Changed — navbar rebuilt on pure-admin's own components + declarative `header` block (2026-08-06)

The navbar was the least pure-admin-native part of the chrome (bespoke `kd-topnav`/`kd-dd`/`kd-search`
in pure-admin's slots). Rebuilt it on pure-admin's **own** components and made its composition
theme-declarative (DHL stress-test gap #2). See `docs/theme-stress-test-dhl.md`.

- **Native nav** — `top_nav_html` now emits `pa-header__nav > ul > li > a` with a nested
  `ul.pa-header__dropdown` for sections; the dropdown reveals on hover via pure-admin's CSS, **no JS**.
  Removed the `kd-topnav`/`kd-top-link`/`kd-dd*` widgets and their harness CSS.
- **Native search** — the header search is now pure-admin's `.pa-navbar-search` box (icon · input · `/`
  kbd). Bend: a real submittable `<input>` sits where its placeholder span would (`.pa-navbar-search__input`).
- **`header` render-block** (contract v1.0) — chooses what occupies the bar: `nav` (`hub`|`off`),
  `links` (`show`|`off`), `resolve`/`modeToggle`/`profile` bools, and `cta: {label, url, icon, style}`
  (a `pa-btn--<style>` call-to-action). `View.header_end_html/2` composes `pa-header__end` from it.
- **Active top-nav** (DHL gap #3) — `top_nav_html/1` marks the current doc_set's top node
  `pa-header__nav-item--active` (a leaf matches its own `doc_set_code`; a section matches when a child
  does, so "Components" lights up under web-multiselect). Styled accent-underline + bold, themeable via
  `--pc-accent`/`--pc-header-text` (DHL → red underline).
- **Finding** — pure-admin's header is a fixed 3-slot flex with `flex-shrink:0` start/end, so too many
  items crush the centred search; the fix is compositional (the `header` block), not CSS. DHL sets
  `links:off, resolve:false, cta:GitHub` → the search is no longer squished.

### Changed — responsive navbar: stacked brand + navbar→sidebar overflow (2026-08-06)

Follow-up to the navbar rebuild, making the bar hold up as it narrows (it was cramming ~940px).

- **Stacked brand** — the wordmark is now the theme label over a small doc_set line (`kd-brand-label` >
  `kd-brand-set`), divided from the logo by a left rule (matches the DHL mockup). Sizes tunable via
  `--pc-brand-label-size` / `--pc-brand-set-size` / `--pc-brand-divider` (defaults 12px / 10px).
- **Navbar→sidebar overflow** — instead of the hub nav just vanishing at narrow widths, it renders a
  second time as the sidebar's first block (`kd-sidebar-hubnav`, a "Browse" group), hidden at wide
  widths and CSS-revealed at ≤1024px — the same breakpoint where `pa-header__nav` hides. So the items
  **move into the sidebar** rather than becoming unreachable. Deterministic (both copies are SSR'd; CSS
  chooses which shows) — no JS overflow measurement. `View.sidebar_hubnav_html/1`.
- **Progressive shedding** — as the bar narrows it drops least-important-first: `≤1200px` utility links
  (Resolve/`header_links`), `≤1024px` the top nav (→ sidebar) + CTA label (→ icon only), `≤560px` the
  centred search + brand suffix. Widths are tunable; the *order* is the design.
- **Note** — this is the answer to "pure-admin was never designed to work *without* a sidebar": keen-docs
  pairs navbar + sidebar and treats the sidebar as the navbar's overflow surface.

### Added — DHL theme driven to 1:1: render extensions + spacing tokens (2026-08-06)

A stress-test — reproduce the hand-drawn `design/dhl.html` mockup **on the real render system** (theme
= overlay skinning the actual `pa-*`/`kd-*`/`km-*` DOM) — to find what the theming/render system must
expose. Iterated with a Playwright screenshot+computed-style loop (`tmp/pw/`, gitignored). Catalogued in
**`docs/theme-stress-test-dhl.md`**. New capabilities, all render-block-declarative:

- **Brand slot** — `keendocs.brand: {logo, label}` → `View.brand_html/2` renders a theme logo (a theme
  asset served at `/themes/<id>/assets/…`) + label in place of the hardcoded `keen-docs` wordmark. DHL
  ships `dhl-logo.svg` + "Developer Docs".
- **`versionControl` render block** — a theme can render the version switcher as a live
  `<web-multiselect multiple="false">` instead of a native `<select>` (dogfooding): `{type, module,
  style, label}`. `View.version_selector/5` emits the package pill + component; the module/style load in
  the head (before the theme CSS so the theme's palette wins); navigate-on-change in `layout_js`.
- **Sidebar spacing-token layer** — the systemic finding: the `--pc-*`/`--base-*` contract covered
  colours but **hardcoded spacing** as literals, forcing selector overrides. `harness_css` now drives
  sidebar layout off `--pc-sidebar-*` tokens (padding, nav-padding, item-gap, link-padding/font-size,
  section-margin/indent/font-size) with defaults in the `var()` fallbacks. A theme tunes layout by
  setting a few tokens (DHL sets 3) instead of overriding selectors; every theme gets the fixed defaults
  (proper padding, aligned section headers, no core `.pa-sidebar__nav` top gap).
- **Sidebar nav alignment** — `View.sidebar_html` no longer indents section-grouped leaves per level
  (level-2 leaves aligned with ungrouped level-1 like "Overview"); only genuine level-3+ nesting indents.
- **web-multiselect nav reorder** — the example doc_set's nav now leads with a `Project` section holding
  Overview + the doc-set-wide changelog/migration (edited `999_examples.sql` `ensure_doc_nav` calls +
  applied surgically to the live DB). Confirms section names/order are **per-doc_set seed data**, never
  hardcoded.
- Findings logged for follow-up: an embedded `<web-multiselect>` **writes `--base-*` onto `:root`** on
  upgrade (clobbers the theme accent — dodged via `--pc-accent`); and a **stray `*/` inside a CSS comment**
  silently truncates a rule (bit us twice — a lint belongs in the future keendocs CLI's contract check).

### Added — keen-docs themes (Aurora, DHL) as override-on-core skins (2026-08-05)

keen-docs' own themes are the **design directions** in `design/*.html` (aurora, brand, editorial,
terminal, glass, dhl…), authored as **overlays on the vendored `core.css`** — a `theme.json` with
`"base": "core"` + a `dist/<id>.css` that reskins the *real* DOM via `--pc-*`/`--base-*` overrides +
`html.pc-mode-dark`, no SCSS build. (The copied pure-admin bundles — nato/dracula/corporate — were only
to prove the mechanism; they're **standalone** bundles that replace `core.css`. `KeenDocs.Themes.overlay?/1`
picks the delivery per theme.) Aurora (airy modern-SaaS) and DHL (yellow/red, Archivo) both ship live;
`design/aurora.css` + the static `aurora-real.html`/`dhl-pure.html` were the authoring previews (built by
capturing the real rendered DOM and skinning it, so they never diverge from real markup).

### Added — Declarative theme render layer (the `keendocs` render block) (2026-08-05)

Beyond CSS, a theme carries a small **declarative** page-assembly block (contract v1.0) that `View.layout/3`
interprets — no theme-supplied code (keeps the deterministic/no-RCE invariants). `KeenDocs.Themes.render_block/1`
deep-merges baseline defaults ← `keendocs.json` per-theme block ← the theme's own `theme.json` `keendocs`.
Vocabulary: `pageHead` (hero/crumbs/badges), `toc` (off/inline/right-rail, from the doc's headings),
`regions` (sidebar/footer/search toggles), `layout` variant class, `fonts` (`<link>` + `--base-font-family*`),
`brand`, `versionControl`. Defaults reproduce the baseline exactly (a themeless page is byte-identical).
Router migrated its `hero:` callers to `page:` + `toc:` data — the doc supplies *what*, the theme decides
*how*. Full vocabulary table in `docs/themes.md`.

### Added — Theme bundles: pure-admin's theme mechanism, keendocs-flavoured (2026-08-05)

keen-docs replicates pure-admin's whole theming mechanism. Baseline is the single vendored **`core.css`**
framework bundle (`make vendor-pa-core`, served at `/vendor/pure-admin/:file`) — it carries the 10px rem
base, reset, grid, utilities, all `pa-*` chrome and a baked light palette, so `View.styles/1` links one
sheet instead of the old hand-extracted `layout.css`/`profile-panel.css` fragments (now unreferenced,
pending removal). Themes are declared in **`keendocs.json`** (`themesDir` + `source` + `themes`), installed
under `priv/web/vendor/themes/<id>/` (`theme.json` + `dist/<id>.css` + `assets/`), served at
`/themes/:id/dist/:file` + `/themes/:id/assets/*`. **`KeenDocs.Themes`** answers which themes exist/where
(`declared`/`installed?`/`overlay?`/`local?`/`read`/`render_block`) and `seed_from/1` (+ `make seed-themes`)
copies the pure-admin sample bundles from `../pure-admin-themes` (writing `keendocs.lock.json`). Selection:
`config :keen_docs, :theme` globally, overridable per doc_set via `settings["theme"]["id"]` (which also
carries the existing `accent`/`vars` micro-override); `nil`/uninstalled → the core baseline. Modes work
theme-agnostically (bundles scope dark as a bare `.pc-mode-dark`, toggled on `<html>`). The plan of record
lives in **`docs/themes.md`** (Phases 1–3 done; 4 = the keendocs CLI, 5 = cleanup).

### Fixed — dark-mode readability: card headers & error blocks (2026-08-04)

Card headers were white-on-light (unreadable) in dark mode: `.km-card__header` used
`background: var(--kd-secondary)` — but that's `--base-text-color-1`, a *text* colour, which flips
light in dark mode (a filled bar sourced from a text colour). Switched to `--base-inverse-bg` (dark
in both themes → white text always reads). Same class of bug fixed on `.kd-demo-orphan` /
`.kd-app-error` (hardcoded light `#fdecee` → `--base-danger-bg-light` / `--base-danger-color`). The
`.kd-badge` category chips keep their literal colours on purpose (self-contained pills).

### Added — content columns render on pure-css `pa-grid` (`KeenDocs.Markup` profile) (2026-08-04)

keen-docs now ships a `KeenMarkdown.Profile` (`KeenDocs.Markup`, wired via
`config :keen_markdown, :profile`) that overrides the layout slots (Level-2 structure): `:::columns`
→ `.pc-row`, each `:::col` → `.pc-col-<width>`, a non-column child → `.pc-col-100`. So content
columns use pure-css's native grid — gutters, container-query responsiveness and mobile auto-stack
come for free — and share one grid vocabulary with pure-admin pages. Other blocks keep the engine's
default `km-*`.

- Column width comes from the engine's new `:col` `width` assign (`{part, total}`); it maps to an
  **exact** `pc-col` fraction when the ratio reduces to one pa-grid ships (`80/20` →
  `.pc-col-4-5`/`.pc-col-1-5`, thirds → `.pc-col-1-3`), else the nearest 5% column. A standalone
  `:::col` is an auto `.pc-col`.
- Dropped the now-dead `.km-columns` / `.km-columns__span` / `.km-col` grid rules from keendocs.css
  (content no longer emits them); the column label/body chrome (`.km-col__header--*`, `.km-col__body`)
  stays.

### Changed — vendored pure-css now tracks the published npm release (2026-08-04)

`@keenmate/pure-css` is published (`1.0.0-rc01`), so the vendored CSS tracks a pinned **release**
instead of a local working-copy build — the registry is the single source of truth, which is what
prevents drift like the stale-grid bug below. New `make vendor-css` `npm pack`s the pinned version
(`PURE_CSS_VERSION` in the Makefile) and copies its `dist/css` into `priv/web/vendor/pure-css`;
provenance README rewritten (it was itself stale, still describing `.pure-*`). Current bytes are
byte-identical to `1.0.0-rc01`.

### Fixed — stale vendored grid (dead Yahoo `.pure-*`) (2026-08-04)

pure-css replaced its legacy Yahoo PureCSS grid (`.pure-g`/`.pure-u-*`) with the native flexbox
`pa-grid` (`.pc-row` / `.pc-col-{n}` 5% increments + `.pc-col-{x}-{y}` fractions + container-query
responsive + auto-stack). keen-docs' vendored `grid.css` was never updated — it still shipped 462
dead `.pure-*` rules and zero `.pa-*`. Re-vendored all three (`base`/`grid`/`utilities`) from the
current pure-css build; fixed a stale `.pure-u-*` comment in `router.ex`. (Nothing rendered a grid
class, so no visual change — it was dead weight served to every page.)

### Changed — harness chrome renamed `hz-*` → `kd-*`; more pure-css utilities (2026-08-04)

Now that `kd-*` denotes keen-docs' own vocabulary (content is the engine's `km-*`), the harness
chrome moved off the cryptic `hz-` ("harness") prefix onto `kd-*` — `kd-top`, `kd-side`,
`kd-nav-link`, `kd-card`, `kd-hero`, `kd-dd-menu`, … (a straight rename in `view.ex` + `router.ex`;
no collisions with keen-docs' existing `kd-page`/`kd-toc`/`kd-demo`/`kd-app`).

- **Border utilities used** on the footer (`.border-top`), hero (`.border-bottom`) and nav dropdown
  (`.border .rounded`), dropping the equivalent custom rules. (These were briefly enabled via a
  keendocs.css `--border-color`/`--border-radius` shim; that shim was **removed** once pure-css was
  fixed to make the border/rounded utilities self-sufficient and runtime-themeable — see the pure-css
  changelog. Re-vendored `base.css`/`utilities.css`.)
- **`@external_resource`** added for the inlined `base.css` + `dark-theme.css` in `view.ex`, so `mix`
  recompiles the view when they change (a bare compile-time `File.read` is invisible to the recompile
  tracker, which had silently inlined a stale `base.css`).
- Themed backgrounds/text-colours stay custom `var(--base-*)` — pure-css has no `bg-*` utilities and
  its colour utilities depend on framework vars the lean bundle doesn't carry.

### Changed — harness chrome lays out with pure-css utilities (2026-08-04)

The `hz-*` chrome classes stopped hand-rolling layout: the two-column shell, top nav, search,
sidebar nav, version label and footer now use `@keenmate/pure-css` utility/grid classes
(`d-flex`, `flex-column`, `align-items-*`, `gap-*`, `wr-16`, `flex-fill`, `ml-auto`). Fully-layout
classes (`hz-topnav`, `hz-nav`, `hz-footer-links`) were deleted; the rest slimmed to the bits
utilities can't express (themed surfaces/borders, `position: sticky`, component behaviour). Needed
one addition to the foundation — `gap-*`/`gap-x-*`/`gap-y-*` (see the pure-css changelog) — re-vendored.

### Changed — content vocabulary is now the engine's `km-*` (keen-docs owns only `kd-*`) (2026-08-04)

keen_markdown stopped hardcoding class names (see its changelog: presentation **profiles**, default
BEM `km-*`). keen-docs **adopts the engine default profile** — so rendered content is `km-card`,
`km-callout`, `km-columns`, `km-col__header--blue`, `km-code`, … — and the `kd-*` prefix now means
*only* keen-docs' own things.

- `priv/web/keendocs.css` — the generic content selectors were renamed to the engine's BEM `km-*`
  (`.km-card`/`.km-card__header`/`.km-card__body`, `.km-callout--warning`, `.km-columns`/
  `.km-columns__span`, `.km-col`/`.km-col__header--blue`, `.km-showcase__title`, `.km-code`). They're
  still styled off the `--base-*` contract, so theming/dark-mode are unaffected.
- **`kd-*` is now purely keen-docs'** — its extensions (`kd-demo`, `kd-app`, `kd-out`), the POC page
  shell (`kd-page`, `kd-toc`) and its CSS vars (`--kd-*`). No cross-repo leak: the engine's default is
  its own `km-*`, and keen-docs could override to any vocabulary via a profile if it wanted.
- No `:profile` config — keen-docs rides the default. A pure-admin / cafeindustrial consumer would
  set one (Level-1 class map or Level-2 structure) to get its own markup from the same documents.

### Added — dark mode (2026-08-04)

A site-wide dark theme, proving the `--base-*` foundation: one class flip re-themes the chrome, the
`kd-*` content, and embedded components together.

- **`priv/web/dark-theme.css`** — a lean `--base-*` override scoped to `html.pc-mode-dark`, using
  pure-admin's dark palette (`#1a1a1a`/`#242424`/`#333` surfaces, `#f2f2f2`/`#b8b8b8` text, `#404040`
  borders) and its `.pc-mode-dark` + `color-scheme: dark` dual-mode convention. Inlined into the page
  `<style>` (compile-time module attr) so the toggle flips with no flash.
- **Brand accent preserved across modes** — `theme_css/1` now also publishes the doc's raw accent as
  `--kd-doc-accent`; dark mode *brightens* it (`color-mix`) for contrast on dark surfaces instead of
  replacing it, falling back to pure-admin's dark blue on pages without a doc theme.
- **Toggle + FOUC-free init** — a top-bar `◑` button (`View.mode_toggle_html/0`) toggles the class and
  persists to `localStorage`; a tiny `<head>` script (`mode_init_js/0`) sets the initial mode before
  paint (explicit choice wins, else OS `prefers-color-scheme`). No framework, no re-render.
- **Code blocks follow the mode too** — keen_markdown now highlights code once for both themes via
  `light-dark()` (its `:dark_theme` / multi-themes formatter), so `.pc-mode-dark`'s `color-scheme: dark`
  flips fenced code (tokens + background) to `github_dark` with no extra work here. (Closes the earlier
  "code stays light in dark mode" gap — see the keen-markdown changelog.) `github_light`/`github_dark`
  are the defaults; overridable via `config :keen_markdown, :theme` / `:dark_theme`.

### Changed — theming on the `@keenmate/pure-css` `--base-*` foundation (2026-08-04)

The harness and rendered content now derive every colour/font from the KeenMate `--base-*` custom
properties (the theming contract shared with pure-admin and every web/svelte component), instead of
the old bespoke `--kd-*` palette and hardcoded hex. One consequence is the headline win: an embedded
`<web-multiselect>` demo now inherits the doc's theme, because it reads the same `--base-*` variables.

- **New sibling package `@keenmate/pure-css`** (`../pure-css`) — the CSS foundation (`--base-*`
  variables + PureCSS grid + utilities + `.font-family-*`) extracted from `pure-admin-core` so
  docs/portals can consume it without the component library. keen-docs vendors its **built** CSS
  (`priv/web/vendor/pure-css/{base,grid,utilities}.css`) — no Sass toolchain here.
- **Delivery** — `base.css` (the `:root{--base-*}` defaults, 94 vars) is **inlined** into every page's
  `<style>` (FOUC-free, read at compile time from the vendored file); `grid.css` + `utilities.css` are
  **linked** (`GET /vendor/pure-css/:file`, served `text/css`) so authored content can use
  `.pure-u-*`/`.m-*`. The standalone POC (`KeenDocs.POC`) inlines `base.css` too.
- **Per-doc_set theme** — `accent_css/1` (which only set `--kd-accent`) is replaced by `theme_css/1`:
  it reads `settings.theme` and emits a `:root` override *after* the defaults. `theme.accent` sets
  `--base-accent-color` and re-derives hover/active/light at runtime via `color-mix()`; `theme.vars`
  is an escape hatch (`{"page-bg" => "#…"}` → `--base-page-bg`). The seeded web-multiselect accent
  (`#4f46e5`) and hub accent (`#0ea5e9`) now actually drive the whole page — no re-seed needed.
- `harness_css` and `keendocs.css` rewritten onto `var(--base-*, <fallback>)`; the `--kd-*` names
  survive as a thin semantic alias layer sourced from `--base-*`. The dark top-bar's on-bar shades
  and the categorical badge colours stay literal on purpose.

### Added — doc_set homepage, navigation sidebar & chrome in the harness (2026-08-04)

A `doc_set` is no longer just a list of pages — it renders as one product's docs site, driven
entirely by data (the DB changelog covers the `doc_set` presentation surface + `doc_nav` tree):

- **Navigation sidebar** — `KeenDocs.Web.View.sidebar_html/5` renders `get_doc_nav/1` rows
  (already in render order from the materialized-path tree; sections as group headers, leaves
  linking to their page in the active variant, current page marked). `render_document` and the
  set landing wrap the body in a two-column shell via the new `set_chrome/3`.
- **Custom homepage** — `GET /:set` now renders the set's authored `home_slug` document when it
  has one (`get_doc_set/1`), instead of the auto-generated variant list; the list stays the
  fallback for sets without a homepage.
- **Per-set chrome** — `layout/3` takes an `opts[:docset]` and paints the accent color
  (`--kd-accent`), the set title next to the brand, header links, and a footer (copyright +
  links) from the `settings` jsonb. Pages with no doc_set (hub / search / resolve) are unchanged.
- Page `nav:` frontmatter is no longer the source of truth for ordering — the authored
  `doc_nav` tree is. Requires `make db-gen` (new `get_doc_set` / `get_doc_nav` wrappers, changed
  `ensure_doc_set` arity).

### Added — Global (hub) homepage, pages & cross-set navigation (2026-08-04)

The hub is now its own site, not just an auto-generated index (backed by the new `site` /
`site_page` / `site_nav` domain — see the DB changelog):

- **Global top-nav** — `View.top_nav_html/0` renders `get_site_nav("hub")` site-wide in the
  header: level-1 items, a level-1 section becomes a hover dropdown of its children. Each leaf
  targets a doc_set (→ its homepage), an internal `site_page`, or an external URL — that union
  is the cross-set navigation.
- **Hub homepage** — `GET /` renders the hub site's authored `home_slug` page (with a hero from
  the site title + description) instead of the doc_set table; the table remains the fallback
  (`hub_index_table/1`) when no homepage is set.
- **Global standalone pages** — a bare `/:slug` that is not a doc_set resolves to a hub
  `site_page` (`/about`); `render_site_page/3` renders it full-width (the top-nav is its
  navigation, no doc_set sidebar), reusing the same footer/accent/head chrome as a doc_set.
- Authoring convention: a homepage rendered with a hero must not repeat the title as an `# H1`
  (the hero supplies it) — the seeded hub homepage was corrected to start straight with content.

### Added — Surface the rest of the doc_set settings (2026-08-04)

The presentation fields already stored on `doc_set` are now rendered — closing the mkdocs
parity bucket with no schema change:

- **`description`** — on the hub card (sub-line under the title) and as the homepage **hero**
  subtitle (`View.hero_html/2`; the homepage branch passes `hero: true`).
- **`settings.author`** — `<meta name="author">` and a footer credit linked to `site_url`.
- **`settings.site_url`** — a per-page `<link rel="canonical">` (`site_url` + request path).
- **`settings.social[]`** — rendered in the footer alongside the footer links.
- **`settings.head_assets[]`** — emitted into `<head>` (`View.head_asset/1`): a string is
  classified by extension (`.css` → stylesheet, `.js`/`.mjs` → module script), an object
  carries its own `rel`/`type`/`src`/`href`. Seed adds a `jsdelivr` preconnect as the example.

### Added — Version selector & doc-set-wide pages (2026-08-04)

- **Version selector** — a combobox at the top of the sidebar (`View.version_selector/4`)
  listing the set's versions (the `show_in_path` variants; a hidden `shared` variant is not a
  version). It **carries the current slug across versions** (`/web-multiselect/2.0.0/forms` →
  `…/3.0.0-rc1/forms`); on a doc-set-wide page it targets each version's Overview instead.
  Plain-page harness → a one-line `onchange` navigation, no framework.
- **Doc-set-wide pages** — pages that belong to the whole set, not a version (changelog,
  migration). They live in a hidden `shared` variant (`show_in_path=false`) so their URL omits
  the version segment (`/web-multiselect/changelog`), and a nav leaf reaches them by pinning
  `variant_code`. `router.ex` resolves a bare `/:set/:slug` in the default variant first, then
  any hidden variant (`resolve_page_variant/3`). The sidebar builds each leaf's URL from *its
  own* variant's `show_in_path`, so versioned and doc-set-wide links coexist correctly.

### Changed — Authoring model: liveness is a directive, not a fence flag (2026-08-03)

The fence header used to carry two orthogonal things — *language* (`html`) and *role*
(`demo`/`run`/`example`) — so a one-word flag silently flipped a code block into a live
app. Retired the role flags; the vocabulary is now fully directive-driven:

- **`:::demo`** — mounts the markup live and shows its source (was ` ```html demo `).
- **`:::run`** — behavior JS bound to the preceding demo, emitted to the footer (was
  ` ```js run `).
- **`:::code{lang=…}`** — a highlighted code block (was ` ```lang example ` / plain fence).

`KeenDocs.Extensions.Demo` is now directive-based; the config vocabulary swaps
`KeenMarkdown.Extensions.Example` → `.Code`. Backed by keen-markdown's new **raw-body
directive** support (see that repo's changelog) — a raw directive captures its body
verbatim, so `:::code` can show `:::demo`/fence syntax without it being parsed. Seed
(`999_examples.sql`) and the POC sample migrated to the new syntax.

### Added — `:::app` islands mount live in the harness (2026-08-03)

The harness now mounts a real keen-phoenix-svelte island on a plain (non-LiveView) page:

- Serves the esbuild-bundled client runtime at **`/apps_runtime.js`** and island bundles at
  **`/apps/:name/main.mjs`** (both `text/javascript`), via `KeenDocs.Web.Router`.
- `config :keen_docs, KeenDocs.Extensions.App, runtime: "/apps_runtime.js"` → the App
  extension emits a footer `mountStatic()` bootstrap + `#keen-apps` manifest + modulepreload.
- New seed page `web-multiselect/2.0.0/islands` mounts the **real published apps** from the
  external CDN `apps.keen-phoenix-svelte.keenmate.dev` — `hello` (single-file), `metrics`
  (multi-file, self-resolves its CSS/JSON via `import.meta.url`) and `dashboard` (code-split,
  lazy-loads view chunks) — imported `:direct` via the page's front-matter `apps:` map, with
  `crossorigin` modulepreloads. A local `hello` bundle in `priv/web/apps/` remains as the
  served-locally example.
- Corrects the earlier assumption that islands require LiveView — `mountStatic()` is a
  first-class path for plain pages (LiveView only adds the live channel bridge).

### Added — Full-text index inspector (2026-08-03)

The document page now renders a collapsible **🔍 search index** panel showing exactly what
the full-text layer indexed for that page — the front-matter keywords (weight B) and the
prose extracted from the markdown (weight C), with directive syntax, fenced code and HTML
chrome stripped. Backed by the new `public.get_document_index/3` (via `KeenDocs.Content`).
The raw markdown is stored but never what gets searched — see the DB changelog for the
`markdown_to_search_text` / weighted-`tsvector` / keyword-folding work behind it.

### Added — Web test harness (2026-08-03)

A minimal, browsable web layer over the content database — Plug on Bandit (the substrate
Phoenix runs on), so it promotes to full Phoenix + LiveView later without rework.

- **`KeenDocs.Application`** — supervises `KeenDocs.Repo` + the Bandit/Plug server
  (`config :keen_docs, KeenDocs.Web, port: 4000`).
- **`KeenDocs.Content`** — the data API (`use KeenDocs.Database, repo: KeenDocs.Repo`) plus
  `rows/1`/`one/1` helpers.
- **`KeenDocs.Web.Router` / `.View`** — routes exercising every aspect over the live
  `public.*` functions: `/` hub, `/:set` variant nav, `/:set/:variant/:slug` rendered document
  (markdown → `KeenMarkdown.render` → head/body/footer regions), `/:set/:seg` (guide pretty-URL
  vs variant landing, decided from `show_in_path`), `/search?q=&kind=`, and `/resolve`
  (paste a `package.json` → matched `doc_set` + version resolution via `applies_to`, with fallback).
- **`Makefile`** — `dev` (harness, frees the port first via `kill-port`), `iex`, `db-gen`,
  `demo`, `poc`, `deps`, `test`, `clean`; `kill-port` mirrors `../web-multiselect`.
- **`tmp/docs_variant_demo.exs`** — read-only visualizer over the seeded content (nav tree,
  URL construction, `package.json` → doc-version resolution).
- Deps: `{:plug, "~> 1.16"}`, `{:bandit, "~> 1.0"}`.

### Added — Database layer (P7, for real) (2026-08-03)

Persistence via stored SQL functions + raw Postgrex + code generation — **no Ecto** (mirrors
`../keen-auth-permissions`). The SQL lives in `../keen-docs-database` (managed by debee); this
repo consumes it. See that repo's changelog for the schema (`doc_set → doc_variant → document`,
content-addressed `content_blob`, package resolution, fulltext search).

- **`KeenDocs.Repo`** — thin Postgrex wrapper (`start_link/1`, `query/2`, `query!/2`,
  `child_spec/1`, `after_connect` sets `search_path`). Config in `config :keen_docs, KeenDocs.Repo`.
- **`KeenDocs.PostgrexTypes`** — `Postgrex.Types.define(..., json: Jason)` so jsonb params/returns
  encode as maps.
- **`KeenDocs.Database.*`** — db-gen-generated typed wrappers (`db-gen.json` + `db-gen/*.gotmpl`
  retargeted from keen-auth-permissions to the `KeenDocs.Database` namespace / `lib/keen_docs/database/`).
  `public`-schema functions generate with no prefix (`KeenDocs.Content.ensure_document/10`, …).
- Dep: `{:postgrex, "~> 0.19"}`. Update loop: `make setup` (in keen-docs-database) → `make db-gen`.

### Added — Markdown → live-docs POC pipeline

The core proof: a custom markdown superset (YAML front matter + `:::` container directives +
role-flagged code fences) rendering to real, live component demos. The rendering **engine was
extracted** to `../keen-markdown` (`KeenMarkdown`); this repo is its first consumer and adds only
the docs-specific extensions (`lib/keen_docs/extensions/`: `demo`, `cdn_package`, `app`) plus
`KeenDocs.POC` (the standalone-page shell, `mix run -e "KeenDocs.POC.build()"`).

Proven POC spikes (details in `DESIGN.md` §8): live CDN web-component demos, keen-phoenix-svelte
islands, generic data endpoint, publish/ingest + content-hash dedup, multi-version + domain-scoped
routing, CEM → API reference, and the Postgres fulltext layer (now delivered for real, above).

### Changed

- `DESIGN.md` — kept as the architecture of record; §8 documents the `doc_variant` content model
  and toolchain, §9 marks the web harness as the first cut of "Phoenix-ify".
