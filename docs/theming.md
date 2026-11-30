# Theming

**This is the current theming reference.** It replaces [`themes.md`](./themes.md), which is the
original mechanism plan and is partly superseded: the pure-admin CSS bundles are gone, and the render
contract moved into each theme's `theme.json`. Code of record: [`KeenDocs.Themes`](../lib/keen_docs/themes.ex),
`styles/3` / `theme_css/1` / `brand_html/2` in [`KeenDocs.Web.View`](../lib/keen_docs/web/view.ex),
[`priv/web/dark-theme.css`](../priv/web/dark-theme.css), and the theme packages in
[`../keen-docs-themes`](../../keen-docs-themes).

## The idea

Every pixel on a page reads one variable contract: pure-css's `--base-*` tokens (plus the `--pc-*`
app-shell tokens). The chrome, keen-docs' own `kd-*` components, rendered content, and the shadow
roots of embedded KeenMate web components all read the same contract. So a theme is mostly a **token
file**. Overriding the tokens re-themes everything at once, including a live `<web-multiselect>` or
`<web-command-palette>` inside a demo.

A theme has two halves:

| Half | Where | Controls |
|---|---|---|
| **Colour** | `<id>/dist/<id>.css` (built from `src/scss/<id>.scss`) | `--base-*` / `--pc-*` values |
| **Shape** | the `keendocs` block in `<id>/theme.json` | the render contract: layout, page head, TOC, regions, header composition, fonts, brand, version control |

Either half may be missing. A theme with no CSS only changes the layout. A theme with no `keendocs`
block renders the baseline layout.

## The layers, lowest to highest

| # | Layer | Source | Notes |
|---|---|---|---|
| 1 | **pure-css foundation** | `/vendor/pure-css/pure-css.css` (vendored, never edited) | baseline `--base-*` / `--pc-*`, reboot, grid, utilities, `pc-*` app shell |
| 2 | **Theme token file** | `/themes/<id>/dist/<id>.css` | only when the active theme ships CSS. Such a theme **owns its modes**, so layer 3a is skipped |
| 3a | **Built-in dark palette** | `dark-theme.css`, inlined, scoped to `html.pc-mode-dark` | themeless pages only. Inlined so the toggle flips with no flash |
| 3b | **Doc-set tuning** | `settings.theme.accent` / `settings.theme.vars`, inlined `:root{…}` | dropped when the *reader* picked a theme (that's the site's tuning, not theirs) |
| 3c | **keen-docs CSS** | [`keendocs-components.css`](../priv/web/keendocs-components.css) (`kd-btn`, panels, tabs…), the harness CSS in `View`, [`keendocs.css`](../priv/web/keendocs.css) (content: cards, callouts, demos, the `:::controls` bar) | defines only `--kd-*` aliases. **Never re-sets `--base-*`** |
| 4 | **Render contract fonts** | `font_head/1`: a `<link>` plus `--base-font-family*` / `--kd-heading-font` | from the theme's `keendocs.fonts` |
| 5 | **Reader preferences** | settings panel + `pref_init_js` | mode, font size, font family, layout width, content width, theme. See below |

The cascade order lives in `styles/3` in `View`. Its comment block is the authoritative description.

## Selecting a theme

`KeenDocs.Themes.resolve(reader, site)` picks the theme for one request:

1. **The reader's choice:** the `kd-theme` cookie written by the settings panel's Theme select.
   `"none"` gives the pure-css baseline even on a themed doc set. An id only counts if it is
   declared and resolves, so a stale or forged cookie falls through to the site's choice.
2. **The site's choice:** the doc set's `settings.theme.id`, else `config :keen_docs, :theme`
   (`"none"` in [`config/config.exs`](../config/config.exs)).

Changing the theme reloads the page, because a theme can change the layout and lock the colour mode.
Only a server render keeps colours and layout consistent.

An id is a whitelist key (`^[a-z][a-z0-9-]*$`), never a path. Files are served by
`/themes/:id/dist/:file` and `/themes/:id/assets/*path` through `Themes.file/2`, which guards against
path traversal. A relative `../assets/…` inside a theme's CSS therefore lands on
`/themes/<id>/assets/…`.

### Mode lock

`Themes.mode_lock/1` returns `"dark"` or `"light"` when a theme's default colour variant declares
exactly one mode (`colorVariants[].modes[].id`). cobalt2 is dark-only. For a locked theme the View:
- stamps `class="pc-mode-dark" data-kd-mode-lock="dark"` on `<html>` server-side;
- drops the mode toggle and the panel's Appearance section;
- `pref_init_js` leaves the class alone.

## Declaring, installing, building

Declaration mirrors pure-admin's `pureadmin.json` / `.pureadmin.json`:

| File | Checked in | Holds |
|---|---|---|
| [`keendocs.json`](../keendocs.json) | yes | `themesDir` (default `themes`) and the declared `themes`: `{}` = the snapshot at `themesDir/<id>`, `{"path": "…"}` = serve a package in place |
| `.keendocs.json` | **no** (gitignored) | per-machine overrides, deep-merged on top. Typically `{"themes": {"cobalt2": {"path": "../keen-docs-themes/cobalt2"}}}` to serve a sibling checkout live while co-developing |
| `keendocs.lock.json` | written | `{themesDir, themes: {id: {source, version}}}` |

(The publish CLI also reads its target and API key from `keendocs.json` / `.keendocs.json`, but that
is a content repo's own pair of files, not keen-docs'.)

```bash
# in ../keen-docs-themes: build the colour half (sass + the pure-css file: dependency)
make install            # once
make build              # every theme → <id>/dist/<id>.css   (make build THEME=cobalt2 for one)

# in keen-docs: snapshot every theme that resolves to a path into themes/ and write the lock
make themes-install     # stand-in for the future `keendocs themes install`
```

**A fresh clone of `../keen-docs-themes` has no `dist/`.** Build it before serving, or the theme
resolves but ships no CSS.

The keen-docs-themes repo is organised as follows:
- Any directory holding a `theme.json` is a theme (`$schema` → `schemas/keen-docs-theme.schema.json`).
- The SCSS sets `$base-*`, imports `@keenmate/pure-css/src/scss/base-css-variables`, and emits inside
  `:root`.
- Only cobalt2 exists today.
- Porting a pure-admin theme means stripping its component layer (`$card-*`, `$btn-*`, …), because
  keen-docs has no pure-admin components.

## The render contract (`theme.json` → `keendocs`)

The defaults are `@render_defaults` in `KeenDocs.Themes` and reproduce the baseline exactly.
`render_block/1` deep-merges a theme's block over them, so a partial block such as
`{"toc": {"placement": "right-rail"}}` keeps every sibling default. cobalt2 sets only
`toc: {show: true, placement: "right-rail"}`.

| Key | Values (default first) | Effect |
|---|---|---|
| `contract` | `"1.0"` | version of this vocabulary |
| `layout` | `"default"` \| a slug | adds a `kd-layout--<slug>` hook class on `.pc-layout` |
| `pageHead` | `{hero, crumbs, badges: true, subtitleFrom: "description"}` | the in-content page head |
| `toc` | `{show: false, placement: "off"}` \| `"inline"` \| `"right-rail"` | table of contents from the headings |
| `width` | `{container: "fluid", content: "readable"}` | default page widths (see Reader preferences) |
| `regions` | `{sidebar: true, footer: true, search: "center"}` | region toggles (`search: "off"` hides the header search) |
| `fonts` | `nil` \| `{href, body, heading, mono}` | web-font `<link>` plus the font-family tokens |
| `brand` | `nil` \| `{logo, label}` | navbar brand: a logo image (theme asset URL) and a stacked label, replacing the "keen-docs" wordmark. The doc-set title stays as the suffix |
| `versionControl` | `nil` \| `{type: "web-multiselect", module, style, label}` | the version switcher as a live `<web-multiselect>` instead of the native `<select>` |
| `header.nav` | `"hub"` \| `"off"` | the hub top nav |
| `header.navCollapse` | `"menu"` \| `"sidebar"` \| `"off"` | how the top nav folds when the header narrows: a "More ▾" dropdown, real sidebar items under "Browse", or never |
| `header.links` | `"show"` \| `"off"` | the doc set's `header_links` |
| `header.resolve` / `modeToggle` / `profile` | `true` | the Resolve link, the dark-mode button, the profile button |
| `header.cta` | `nil` \| `{label, url, icon, style}` | a primary button pinned at the navbar's end (`style` → `kd-btn--<style>`) |

Navbar items shed by declared priority (`data-pc-fit-priority`), not by media queries. The ladder is
in [`.claude/rules/frontend-runtime.md`](../.claude/rules/frontend-runtime.md).

## Per-doc-set settings (`doc-set.json` → `settings.theme`)

A content repo can tune the active palette for its own doc set. The publish pipeline validates this
block ([`KeenDocs.Publish.Bundle`](../lib/keen_docs/publish/bundle.ex)); unknown keys are rejected:

| Key | Validation | Rendered as |
|---|---|---|
| `id` | a theme id | the site's theme choice (above) |
| `accent` | a CSS colour | `--base-primary-color`, with hover / active / subtle derived at runtime via `color-mix`. The raw value is also published as `--kd-doc-accent`, so `dark-theme.css` can brighten it on dark surfaces while keeping the hue |
| `vars` | map of name → bounded CSS value | `--base-<name>: <value>`. An escape hatch for any token |
| `logo`, `favicon` | asset paths in the bundle | **accepted but not rendered yet.** The navbar brand currently comes only from a theme's `brand`. Open item |

Because embedded components read the same tokens, an `accent` reaches into their shadow roots too.
The web-commandpalette docs' violet accent colours the palette's focus ring and selected row.

## Reader preferences

| Preference | Stored | Applied |
|---|---|---|
| Colour mode | `localStorage` `kd-mode` (explicit choice wins, else `prefers-color-scheme`) | `pc-mode-dark` on `<html>`, **pre-paint** by `pref_init_js` |
| Font size | `localStorage` `kd-font-size` | `font-size-*` class on `<html>`, pre-paint |
| Font family | `localStorage` | `--base-font-family` override, by [`settings-panel.js`](../priv/web/keendocs/settings-panel.js) |
| Layout / content width | cookies `kd-layout` / `kd-content` | body classes `pc-container-<size>` / `kd-content--readable\|full`, resolved by [`KeenDocs.Web.LayoutWidth`](../lib/keen_docs/web/layout_width.ex): reader cookie → doc set `settings.layout` → theme `width` → fluid + readable |
| Theme | cookie `kd-theme` | server render (reload) |

The ownership rules (one owner per preference, `pureCss.colorScheme` as the only
`prefers-color-scheme` watcher, `pref_init_js` as the only pre-paint storage read) are in
[`.claude/rules/frontend-runtime.md`](../.claude/rules/frontend-runtime.md).

## Embedded web components

KeenMate components render in a shadow root, but custom properties inherit through it. Each
component maps its own knobs onto the contract. In web-command-palette, for example,
`--cp-accent-color: var(--base-primary-color, …)` and
`--cp-text-color-on-accent: var(--base-on-primary-text-color, …)`. In practice:
- **No per-component theming is needed.** A theme, a doc-set `accent` or the dark palette restyles
  demos automatically.
- **Set component knobs (`--cp-*`, …) on the element**, not an ancestor, when a demo needs to
  deviate. They are declared on the host.
- **A component built against an older contract shows its fallbacks.** That is a component bug,
  not a theme bug.

## Rules

- **Use pure-css 2.0 token names:** `--base-primary-color`, `--base-*-bg-subtle`,
  `--base-text-color-1..3`, `--base-on-<role>-text-color`, `--pc-primary-color`, `--pc-<role>-color`,
  `--pc-link-color`. Never the 1.x names: `accent`, `-bg-light`, `-text`, `--pc-accent`, `--pa-*`.
  A stale name doesn't fail. Its `var()` fallback renders, so the baseline looks fine and only an
  installed theme or dark mode exposes it. (The keen-docs-themes README still says
  `--base-accent-color` in its example.)
- **Text on a fill uses `--base-on-<role>-text-color`**, never `#fff`. A theme's fill can be light
  (cobalt2's primary is yellow).
- **No light-mode hex fallbacks for anything that must flip in dark mode.** Chain to a token
  instead. The navbar brand used `var(--pc-navbar-text, #0f172a)`: no default theme sets
  `--pc-navbar-text`, so the wordmark rendered dark-on-dark until it was changed to
  `var(--pc-navbar-text, var(--base-text-color-1))`.
- **keen-docs CSS defines `--kd-*` aliases and reads `--base-*`; it never writes `--base-*`.** Only
  layers 2, 3a and 3b set palette tokens.
- **Author in the 10px rem convention.** pure-css sets `html { font-size: 62.5% }`, so `1.6rem` =
  16px. A consumer page without that base renders everything 1.6× too big.
- **`priv/web/vendor/pure-css/*` is vendored.** Fix things in `../pure-css` and re-vendor
  (`make vendor-css` from the sibling, `make vendor-css-npm` for the pinned `PURE_CSS_VERSION`).

## Verifying a theming change

1. **After any re-vendor**, scan every `var(--base-*|--pc-*)` in keen-docs CSS (`priv/web/*.css`,
   the CSS strings in `view.ex`) against what the vendored `pure-css.css` defines. Only keen-docs' own
   `--pc-brand-*`, `--pc-sidebar-*` and `--kd-*` knobs may be undefined. Also grep for `pa-mode`,
   `.pa-row` and `--pa-`, the stragglers of the pa- → pc- rename.
2. **Screenshot light *and* dark** with the default theme, then with cobalt2. Check the navbar
   brand, the sidebar (active link, section headings), a callout, code, and a page with a live demo.
   The demo shows whether the tokens reach into a shadow root. Playwright with
   `colorScheme: 'dark'` is enough. Restart `make dev` first, because the harness CSS is compiled
   into `View`.
3. **Measure instead of eyeballing alignment.** `getBoundingClientRect()` on the text ranges of
   `.pc-sidebar__section`, `.pc-sidebar__label` and `.kd-version-l` caught the sidebar's three
   different left edges. They now share `--pc-sidebar-inset`.
4. `make e2e`: the Playwright suite covers the shell runtime (navbar fit, drawer, panels).
