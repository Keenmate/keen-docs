# 2026-09-24 — navbar fit conversion, sidebar search, nav collapse modes

Working notes so this can be picked up cold. Status at the end of the session: **all three pieces
landed and verified in a real browser; nothing half-finished in the tree.** What follows is the
mental model, then what is genuinely still open.

---

## Where this started

The navbar was cramped — the search field squeezed to a sliver with its `/` hint wrapping onto a
second line, and the brand splitting mid-word into "keen-/docs".

The first question asked was the right one: *do we use the same nav compression/expansion mechanism
as pure-admin?* The answer was **half**. `fit.js` has two independent halves and keen-docs used one:

| half | folds | was keen-docs using it? |
|---|---|---|
| nav collapse (`data-pc-fit-nav`) | top-nav `<li>`s | ✅ yes |
| slot degradation (`data-pc-fit`) | every other header slot — brand, title, search, actions | ❌ no |

In place of the second half were four viewport media queries (1200 / 1150 / 768 / 560). That is what
CLAUDE.md already forbade, and the reason it matters is not purity: a media query cannot know what is
actually *in* the bar, so a doc_set with four `header_links` degraded at the same width as one with
none.

---

## The three things that changed

### 1. The slot ladder (replaces the media queries)

Declared on the slots themselves in `KeenDocs.Web.View`, degrading lowest-first:

```
10  .kd-top-link (per-doc_set header_links, each its own slot)
15  .kd-brand-set        ("/ web-multiselect")
20  Resolve link
25  .kd-brand-label      (wordmark → logo alone)
30  .kd-cta__label
40  .kd-cta              (whole button)
45  search /-hint
50  the search itself
--  .kd-mode, .pc-navbar__profile-btn  →  data-pc-fit-ignore (pinned)
```

`pc-navbar__end` is armed with `data-pc-fit-auto`. **Consequence worth remembering:** any new child
added there that forgets a priority becomes an implicit slot at the global default `0` and therefore
**drops first, before everything above**. Rank it or pin it.

The burger also moved out of `pc-navbar__start` to be a direct child of `pc-navbar__inner`, matching
pure-admin, so it sits outside the degradable zones.

### 2. The search relocates instead of disappearing

It used to be `display:none` below 560px. It is now a **managed** relocate slot:

```
data-pc-fit="relocate" data-pc-fit-target="sidebar" data-pc-fit-managed data-pc-fit-priority="50"
```

`data-pc-fit-managed` is the hands-off contract: fit still measures, decides, and hides the bar copy,
but performs **no DOM move**. It fires a bubbling cancelable `pc:fit-relocate` with
`detail.action = 'out' | 'in'`, and `priv/web/keendocs/navbar-search.js` owns placement.

**Why two copies rather than one moved node.** The built-in `sidebar` sink rebuilds whatever it takes
as `<li class="pc-sidebar__item">` in the nav `<ul>` — right for nav links, wrong for a search form.
Managed mode lets each end use the component built for it: `.pc-navbar-search` in the bar,
`.pc-sidebar__search--input` in the sidebar. The typed query is copied across on each flip so a
resize mid-search doesn't eat it.

The aside's self-hide needed a guard, or the search would land in a sidebar that `display:none`s
itself on the sidebar-less hub:

```css
.kd-sidebar:not(:has(.pc-sidebar__item)):not(:has(.pc-sidebar__section)):not(:has(.pc-sidebar__search:not([hidden])))
```

The `:not([hidden])` is load-bearing — the always-rendered hidden copy must not pin the aside open.

### 3. Nav collapse is a theme decision, priority is data

`header.navCollapse` in the `KeenDocs.Themes` render contract:

- `"menu"` — **new default**. Items fold into a generated "More ▾" dropdown that stays in the bar.
- `"sidebar"` — the previous behaviour: real `.pc-sidebar__*` entries under "Browse" in
  `#kd-nav-overflow`.
- `"off"` — never fold.

Both destinations are declared on the `<nav>` unconditionally, so switching modes costs one key and
no markup change. Per-item priority now comes from the DB: `get_site_nav` projects `sort_order`, and
`nav_priority/2` inverts it (`100 - sort_order`) so the item an editor put first yields last. The
active section is pinned at `900` above the whole ladder.

---

## Two findings that were not on the plan

### `.pc-navbar-search` is not a pure-css component

This was the actual root cause of the cramped search, and it is worth internalising because the name
actively misleads. In pure-css 1.0.6 the class appears **only** as a `:has()` selector target
(`pure-css.css:1974,1977`) and in a `fit.js` comment. There is no `.pc-navbar-search { … }` rule
anywhere in the source or the dist. The real chrome lives in **pure-admin core**,
`packages/core/src/scss/core-components/_command-palette.scss:487` — and keen-docs deliberately has no
pure-admin dependency.

So the search rendered as bare inline content. And the failure mode was subtle: inline content
**wraps** rather than overflows, so `scrollWidth` never exceeds `clientWidth`, so **fit saw no deficit
to degrade** and the row silently grew to two lines instead of shedding anything. Fixing the ladder
alone would not have fixed the symptom.

`harness_css/0` now supplies the box, deliberately mirroring `.pc-sidebar__search` — the twin pure-css
*does* own — so the two boxes the engine swaps between read as one component. Filed upstream in
[`pure-css-feedback.md`](./pure-css-feedback.md) with a suggested fix. **If pure-css ever adopts the
twin, delete that block and inherit it** (the CSS carries a comment saying so).

Same class of bug on the brand: `.kd-brand` wasn't `.pc-app-header`, so it never got pure-css's
`white-space: nowrap`.

### `make db-gen` was destructive on macOS

It ran `rm -rf lib/keen_docs/database` **before** invoking `./db-gen-linux` — for which upstream ships
no darwin build. On this Mac it deleted 25 committed generated files and then failed, leaving nothing.
Recovered with `git checkout -- lib/keen_docs/database` (the generated tree is committed precisely so
that recovery is free — keep it that way).

The target now selects by platform, **preflights the generator before deleting anything**, and on
macOS runs the linux binary through an amd64 podman container, rewriting the connection host to
`host.containers.internal` in the gitignored `.local.db-gen.json` rather than putting the DB password
on a command line. Verified a full wipe-and-regenerate reproduces the tree byte-identically.

---

## How this was verified

Not by reading the diff. Playwright drove a real Chrome (`channel: 'chrome'` — the system browser, so
no `npx playwright install` download is needed; the driver is borrowed from
`../pure-admin/node_modules`) across nine viewport widths, asserting per-slot visibility, the sidebar
search's hidden state, nav fold counts, and `scrollWidth - clientWidth` (zero overflow at every
width). Scripts were throwaway and live in the session scratchpad, not the repo — rewrite them if
needed, they're ~40 lines.

Worth repeating if you touch this: the logo and CTA slots are **not reachable with current data** (the
only theme is `nato`, which sets neither `brand.logo` nor `header.cta`, and the default theme is
`"none"`). They were exercised by temporarily patching `keendocs.json` + `config/dev.local.exs`, then
reverted. Both nav collapse modes were checked the same way, by flipping the default in `themes.ex`.

---

## Open / next

- **Nothing is pushed.** `git push` has failed all session with
  `fatal: could not read Username for 'https://github.com'` — reads work, writes find no credential,
  and `gh` isn't installed. Either run the pushes manually or switch the remotes to SSH. This applies
  to keen-docs, keen-docs-database, **and** `../keen-docs-themes`, which has **no remote at all** —
  its commits exist only on local disk.
- **Three icons are still emoji** — ⭐ (favourites ×2), 📝 (notes), ❓ (help). No `--base-icon-*` token
  exists for them; they'd need authoring in `../base-css-variables` first, then mirroring into
  pure-css. The other five glyphs were converted to masks earlier.
- **pure-css is unpublished with the theme fix.** `../keen-docs-themes` depends on `file:../pure-css`
  (a real symlink), so theme work is unblocked — but a fresh clone by anyone else gets published
  1.0.6 and fails immediately on `$base-accent-color`. The `@import 'variables/index'` fix is being
  re-carried manually through every rebase until it ships.
- **`/favicon.ico` 404s.** Pre-existing, unrelated, untouched.
- **`docs/pure-admin-feedback.md` is stale.** Its bugs 1 and 2 appear fixed upstream in pure-css 1.0.6
  (both local workarounds were deleted in this change). It predates the pure-admin → pure-css split
  and should be re-verified before anyone acts on it.
