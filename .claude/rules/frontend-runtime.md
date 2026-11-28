---
paths:
  - "priv/web/**"
  - "lib/keen_docs/web/**"
  - "lib/keen_docs/themes.ex"
---

# Front-end runtime — `window.pureCss`

keen-docs is a **pure-css-only** consumer (no pure-admin dependency). The app shell *and* its JS
runtime live in `@keenmate/pure-css` (rc05+), vendored to `priv/web/vendor/pure-css/` by
`make vendor-css` (local sibling) or `make vendor-css-npm` (the pinned `PURE_CSS_VERSION`).

**pure-css owns the foundation runtime; keen-docs does not wrap it.** `window.pureCss` provides the
event bus, `viewport` (the single throttled resize source), `colorScheme` (the single
`prefers-color-scheme` watcher), `device`, `overlay`, `menus`, `position`, `config`, `debug`, and the
`components` registry with the shell engines (fit, navbar-dropdown, sidebar-resize, sidebar-drawer,
container-breakpoint).

Note the contrast with the *other* consumer: `pure-admin` repacks the same runtime behind
`window.pureAdmin` as an **adopt-and-extend facade** (buses adopted by reference,
`components = Object.create(pureCss.components)` for read-through) because it layers its own
components — toast, tooltips, splitter, overflow — on top. **keen-docs deliberately has no such
facade**: it ships no components of its own, so the indirection would buy nothing. Call sites name
`window.pureCss` directly, guarded. Don't introduce a `window.keenDocs` namespace without a
concrete set of keen-docs-owned components to justify it.

### Invariants

- **Never re-create what pure-css owns.** Before writing a listener or a watcher, check
  `priv/web/vendor/pure-css/pure-css.js` for an existing owner.
- **The mobile sidebar is pure-css' `sidebarDrawer`** (an overlay layer: scroll-lock, Esc, scrim
  close, breakpoint close). The burger only calls `kdToggleSidebar()` → `sidebarDrawer.toggle()`.
- **keen-docs' own panels are `pureCss.overlay` layers** — `settings-panel.js` (non-modal) and
  `profile-panel.js` (modal; the layer is `.kd-profile-panel__content` so the scrim counts as
  outside). They own only their `--open` class, set in `onClose`; never add their own Esc /
  outside-click / scroll-lock handling. A new panel or popover follows the same pattern.
- **Never add a second `window.resize` listener** — subscribe to `viewport:resize`. An *element*
  box still needs its own `ResizeObserver`.
- **Never open a second `prefers-color-scheme` matchMedia** — read `pureCss.colorScheme.mode` and
  subscribe to `colorscheme:change`. A one-shot read is the subtler version of this bug: "auto"
  mode must keep following the OS, not sample it once.
- **One owner per preference** (mode / font-size / font-family / sidebar). Controls call the owner's
  API; they never toggle the class or touch `localStorage` themselves. pure-css exposes **no**
  storage module, so the `kd-*` `localStorage` helpers in `settings-panel.js` are legitimately
  keen-docs' own — that is not duplication.
- **Single-source rule:** a value that also exists as a CSS token is read from the token, never
  re-typed as a JS literal — the mobile breakpoint comes from `pureCss.config.mobileBreakpoint`
  (itself read from `--pc-breakpoint-mobile`; the old `--pc-mobile-breakpoint` is deprecated since pure-css rc05), not a bare `768`. The exception is a CSS `@media`
  query, which cannot read a custom property.
- **Don't conflate `config.mobileBreakpoint` with `device.class`.** The first is a layout *width*
  (sidebar → overlay); the second is *what kind of machine this is* (a narrowed desktop window is
  still `desktop`). "Should this be a fullscreen sheet?" is a `device` question.
- **Header items shed by declared priority, not media queries** — give the slot `data-pc-fit="hide"`
  + `data-pc-fit-priority`; the fit engine measures the real row. The keen-docs ladder is declared on
  the slots in `View` (10 header_links → 15 brand-set → 20 Resolve → 25 brand-label → 30 cta-label →
  40 cta → 45 search `/`-hint → 50 search); `.kd-mode` and the profile button carry
  `data-pc-fit-ignore`. `pc-navbar__end` is armed with `data-pc-fit-auto`, so **any new child that
  forgets a priority drops first** — rank it or pin it.
- **The header search relocates, it does not disappear.** It is a `data-pc-fit-managed` relocate slot:
  fit decides and hides the bar copy but moves no DOM, and `priv/web/keendocs/navbar-search.js`
  reveals the sidebar twin (`.pc-sidebar__search--input`) on the `pc:fit-relocate` event. Two copies,
  one visible — that is what lets each end use its own native component.
- **`.pc-navbar-search` is NOT a pure-css component** despite the name — pure-css references it only
  from a `:has()` rule and fit.js; the real chrome lives in pure-admin core, which keen-docs does not
  depend on. Its box in `harness_css/0` is therefore legitimately keen-docs' own, modelled on the
  `.pc-sidebar__search` twin pure-css *does* own. See `docs/pure-css-feedback.md`.
- **How the top nav folds is a theme decision** — `header.navCollapse` in the render contract:
  `"menu"` (default, a "More ▾" dropdown that stays in the bar), `"sidebar"` (real `.pc-sidebar__*`
  items under "Browse" in `#kd-nav-overflow`), or `"off"`. Both destinations are always declared, so
  switching costs one key. Per-item collapse priority is **data**, inverted from the DB's
  `sort_order` — not DOM order.
- **Script order matters.** The `pure-css/*.js` tags come first, in pure-css' order
  (`floating-ui.min.js` → `pure-css.js` → `position.js` → engines); keen-docs' inline `layout_js` and
  `settings-panel.js` follow, so `window.pureCss` is installed before they run. The one script that
  must precede everything is the pre-paint `pref_init_js` in `<head>` — it beats the first paint, so
  it is the *only* sanctioned place to read `localStorage` / `matchMedia` directly.
- **No new inline `<script>` strings in View** beyond what is already there; new behaviour goes in
  `priv/web/keendocs/*.js`.
- `priv/web/vendor/pure-css/*` is **vendored, not authored** — change `../pure-css` and re-vendor.
- **Write CSS in pure-css 2.0 token names** (`--base-primary-color`, `--base-*-bg-subtle`,
  `--base-*-text-color`, `--base-on-*-text-color`, `--pc-primary-color`, `--pc-<role>-color`,
  `--pc-link-color`) — never the 1.x `accent` / `-bg-light` / `-text` / `--pc-accent` names. A stale
  name doesn't error: its `var()` fallback renders, so the baseline looks fine and only an installed
  theme exposes it. After every re-vendor, scan every `var(--base-*|--pc-*)` in keen-docs CSS against
  what the vendored CSS defines (only keen-docs' own `--pc-brand-*` / `--pc-sidebar-*` / `--kd-*`
  knobs may be undefined).
- **Text on a fill is `--base-on-<role>-text-color`** (pure-css derives black/white against the fill),
  never a literal `#fff` — a theme's fill can be light (cobalt2's yellow primary).
- **Page widths are two server-rendered body classes**, resolved by `KeenDocs.Web.LayoutWidth`:
  the shell is pure-css' `pc-container-<size>` (absent = fluid, pure-admin's model) and the reading
  measure is `kd-content--readable|full`. Precedence: reader cookie (`kd-layout` / `kd-content`) →
  doc_set `settings.layout` → theme render block `width` → fluid + readable. Don't reintroduce a
  hardcoded content cap outside that switch. Doc bodies render in `article.kd-doc` (style-free);
  `.kd-page` is the standalone POC's page shell only.
