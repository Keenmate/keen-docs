# Feedback for pure-css — the navbar search has no component

Context: keen-docs is a **pure-css-only** consumer (no pure-admin dependency — see CLAUDE.md,
"Front-end runtime"). Found 2026-09-24 while converting the keen-docs header from media queries onto
fit.js's priority ladder, against vendored `@keenmate/pure-css@1.0.6`.

---

## 🔴 `.pc-navbar-search` is referenced by the foundation but styled nowhere in it

**Symptom.** A header search built from the documented markup renders as **bare inline content** — no
box, no border, no background, no flex row. The icon, the input and the `<kbd>` shortcut sit in normal
inline flow and **wrap to a second line** as soon as the centre slot narrows, which in turn doubles the
height of the whole navbar. Worse for the fit engine: wrapped content does not overflow, so
`scrollWidth` never exceeds `clientWidth` and **fit sees no deficit to degrade**. The row silently
grows instead of shedding.

**Root cause.** In pure-css 1.0.6 the class exists only as a *selector target*, never as a component:

| where | what it does |
|---|---|
| `pure-css.css:1974` | `.pc-navbar__center:has(.pc-navbar-search) { min-width: 18rem }` |
| `pure-css.css:1977` | `.pc-navbar__center:has(.pc-navbar-search) > * { min-width: 0 }` |
| `fit.js` (comment) | mentions `.pc-navbar-search { display: flex }` as a rule to beat |
| `src/scss/_navbar-elements.scss:9` | same, in a comment |

There is no `.pc-navbar-search { … }` rule in the source or the dist. The actual chrome lives in
**pure-admin core**, `packages/core/src/scss/core-components/_command-palette.scss:487`, together with
the `--field` / `--input` variants and `__icon`.

**Why that's a foundation gap, not a keen-docs mistake.** pure-css already ships the *sidebar twin*,
`.pc-sidebar__search` / `--input` / `__search-field` / `__search-icon`
(`pure-css.css:2429-2505`) — fully styled, icon-collapse aware, drawn with `--base-icon-search`. And
`fit.js`'s relocate sink exists precisely to move a header search into the sidebar. So the foundation
owns the destination and the machinery for the trip, but not the thing making the trip. Any consumer
that isn't pure-admin has to re-author the header half by hand, and will re-author it differently —
which is exactly the drift the `--pc-*` contract exists to prevent.

**Suggested fix.** Move the base `.pc-navbar-search` box (flex row, height, padding, border,
`--base-input-bg`, `--pc-border-radius`, `focus-within`) from pure-admin core into pure-css beside
`.pc-sidebar__search`, matching its tokens and metrics. Leave the *palette-specific* parts
(`--field` autocompletion, the Ctrl+K trigger behaviour) in pure-admin, since those depend on
pure-admin components pure-css doesn't have.

**Local workaround in keen-docs.** `.pc-navbar-search.kd-search` in `KeenDocs.Web.View.harness_css/0`
re-creates the box, deliberately mirroring `.pc-sidebar__search`'s height/tokens/radius so the two
boxes the fit engine swaps between read as one component. It carries a comment saying to delete it
and inherit if pure-css ever adopts the twin.

---

## 🟡 Note on the older pure-admin feedback

`docs/pure-admin-feedback.md` bugs 1 and 2 (the centre slot's `min-width`, and the tablet sidebar
width literal) appear **fixed** in pure-css 1.0.6 — `.pc-navbar__center:has(.pc-navbar-search)` and
`.pc-navbar__start:has(.pc-navmenu[data-pc-fit-nav]) { flex-shrink: 1 }` now live in the foundation,
and keen-docs' local copies of both were deleted in this change. That document is otherwise stale
(it predates the pure-admin → pure-css split) and should be re-verified before anyone acts on it.
