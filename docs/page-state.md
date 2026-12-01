# Page state — `:::controls{state=…}` and `:::when`

Content that depends on the reader's situation: a process ("how to deal with a complaint") whose
steps, diagram and deadlines depend on the channel and severity; a permissions model ("when a plain
user does X, this happens"). The reader picks the situation in a bar; the page shows what applies.

Code: [`lib/keen_docs/extensions/controls.ex`](../lib/keen_docs/extensions/controls.ex) (states,
`:::when`, demo pairing), [`controls_bar.ex`](../lib/keen_docs/extensions/controls_bar.ex) (parsing
and drawing a bar), [`priv/web/keendocs/controls.js`](../priv/web/keendocs/controls.js) (the
runtime). Tests: `test/keen_docs/extensions/controls_test.exs`. Worked example:
[`examples/complaint-handling`](../examples/complaint-handling) (published at `/complaint-handling`).
Plan and open questions: [2026-11-30-page-state-plan.md](./2026-11-30-page-state-plan.md).

A `:::controls` bar is one mechanism with two uses — a **demo's bar** (no `state`, drives the
demo's element; see [demos.md](./demos.md)) and a **page state** (this page).

## Authoring

````markdown
:::controls{state=complaint}
- type: segmented
  label: Channel
  options: [{ label: E-mail, value: email }, { label: Phone, value: phone }]
- type: select
  label: Severity
  options: [{ label: Minor, value: minor }, { label: Major, value: major }]
- type: checkbox
  label: VIP customer
  name: vip
:::

:::when{complaint.channel=phone}
### By phone
```mermaid
flowchart LR
  call[Call] --> ticket[Create the ticket while talking]
```
:::

:::when{complaint.vip=true complaint.severity=major}
| Step | Deadline |
|---|---|
| First reply | 1 hour, by phone |
:::
````

- **`:::controls{state=name}`** — a named state, rendered where it is written; page-wide unless
  marked `local` (see *Page scope and local scope*).
  The name is lowercase letters, digits, `-`, `_`. One bar per state; a page may have several.
  Controls: `select`, `segmented`, `radio`, `checkbox`, `text`, `number` (same keys as a demo bar — `label`,
  `name`, `options`, `value`). **No buttons and no bindings**: a state only holds values.
- **`:::when{if="…"}`** — its content (any markdown, directives, diagrams, tables) shows only while
  the condition holds: `if="complaint.severity = major and (complaint.channel = phone or
  complaint.vip)"`. The language — `and` `or` `not` `( )`, `=` `!=` `<` `<=` `>` `>=`, `in (…)`,
  `like`, `startswith` / `endswith` / `contains` and their `not` forms — is
  `KeenDocs.Extensions.Condition`, shared with a panel control's `when:` (see *Conditions* below).
- **`:::when{state.control=value …}`** — the short form: equalities, all of them true (the
  attributes arrive as a map, so there is nothing else it could say). A bare `:::when{complaint.vip}`
  means `=true`. Values compare as text (`true`, `3`, `phone`).
- A `:::when` may read a state declared **anywhere** on the page, above or below it.
- Write one `:::when` per condition, not per combination: three channels × VIP is 3 + 2 blocks, not 6.

## Conditions

One language for `:::when{if="…"}` and a control's `when:` (`docs/demos.md`). Parsed and checked
**on the server** (`KeenDocs.Extensions.Condition`) into a small tree carried as JSON —
`data-kd-when` on a `:::when`, `when` in a bar's spec; `controls.js` only evaluates trees, so the
grammar lives in one place.

| Form | Meaning |
|---|---|
| `a and b`, `a or b`, `not a`, `( … )` | `not` > `and` > `or`; also `&&` `\|\|` `!`; keywords in any case |
| `x = v`, `x != v` (`==`, `<>`) | text equality |
| `x < v` … `x >= v` | numeric when both sides are numbers (`^-?\d+(\.\d+)?$`), text order otherwise |
| `x in (a, b)`, `x not in (…)` | one of |
| `x like 'a%_'`, `not like` | SQL pattern, case-insensitive |
| `x startswith v`, `endswith`, `contains` (+ `not`) | case-insensitive |
| `x` | truth: not `""`, `0` or `false` |

- Values: words (`phone`, `2`, `in-person`) or quoted (`'In person'`; single quotes inside `if="…"`).
- Checked at render time: unknown state / control, an option the control doesn't have (for `=` /
  `in`), `<` on a checkbox, unbalanced parentheses — a red notice where the block would be.
- **An inactive control** (its own `when:` off) **reads as empty** everywhere — so `:::when` blocks
  testing it don't fire, chains of `when:` switch off together, and the strip doesn't list it.
  Its value is kept for when it comes back.
- Captions come from the tree: "When Severity = Major and (Channel = Phone or VIP customer)"; a
  plain AND keeps the short form's "·".

## What renders

```html
<div class="kd-controls kd-controls--state" id="kd-state-complaint" data-kd-state="complaint" data-kd-controls="[…spec…]">…</div>
<div class="kd-state-pin" data-kd-pin="complaint" hidden>             ← the pin (see below)
  <button class="kd-state-pin__summary">…</button>
  <div class="kd-state-pin__panel"><div class="kd-controls kd-controls--state" data-kd-state="complaint">…</div></div>
</div>

<div class="kd-when" data-kd-when='[["complaint","channel","phone"]]'>
  <div class="kd-when__caption">When Channel = Phone</div>
  …the branch, rendered on the server…
</div>
<div class="kd-when kd-when--off" …>  ← off at the declared initial values
```

- **Every branch is rendered on the server.** Output stays deterministic, search indexes every
  branch, and the browser never renders markdown. The runtime only toggles `kd-when--off`.
- **Captions** say when a branch applies ("When Severity = Major · VIP customer", "When not VIP
  customer"), using the controls' labels and option labels, in the bar's control order.
- `kd-when--off` is set on the server for the declared initial values, and hidden by
  `@media (scripting: enabled)` — no flash, no inline script.
- **No JavaScript** (or printed without it): every branch shows, captioned — a printed process
  document is complete. **With JavaScript**, print shows the selected situation only; the captions
  say which one.

## The runtime

One module, [`controls.js`](../priv/web/keendocs/controls.js), loaded once per page with any bar
(keyed footer asset). For named states it:

- holds one value map per state; the bar and its pin copy are two views, kept in sync;
- **reads the URL** first (page states only): `?complaint.channel=phone&complaint.vip=true` opens that situation
  (unknown values are ignored); on every change it writes back only the values that differ from
  the declared defaults, with `history.replaceState` (no history entry per click);
- toggles every `:::when`, then hides **table-of-contents** entries whose heading sits in a hidden
  branch;
- dispatches `kd-state` on `document` (`{ state, name, value }`) for scripts that want to react.

No globals: state lives in the module; demos' bars keep theirs on the bar (`bar.kdControl`).

## Page scope and local scope

Two different situations, told apart **explicitly** — never guessed from where blocks sit:

- **page** (the default) — one bar describes the reader's situation and content all over the page
  depends on it (the complaint process). Its values travel in the URL; its pin shows while its
  content is on screen.
- **local** — a series of examples, each with its own bar right next to what it switches ("a plain
  user does X → this happens"). Not in the URL (ten examples would fill it, and nobody shares
  "example 7 set to admin"); framed with its examples; one local pin at a time.

```markdown
---
controls: local                ← front matter: every state on this page is local…
---
:::controls{state=reopen}      ← local (from the front matter)
:::controls{state=overview page}   ← …unless the bar says `page`
:::controls{state=ex1 local}   ← on a page without the front matter key: local just for this bar
```

`local` and `page` together on one bar, or a front-matter value other than `local` / `page`, are
errors. Worked example: `examples/complaint-handling/docs/main/who-can-do-what.md`.

**The frame.** A local bar and the `:::when` blocks reading it are drawn as one box, the bar as its
header (`<div class="kd-scope" data-kd-scope="name">`). Extensions can't rewrite the tree, so the
frame's tags are emitted by its first and last blocks: it is drawn when the bar and the `:::when`s
share one list of siblings (directly or via the blocks containing them) and both ends of that run are
the state's own blocks. Otherwise — readers inside a `:::card`, interleaved examples, no readers — the
content renders unframed. Prose between the bar and its last `:::when` is inside the frame.

## The pin

A long page scrolls far past its bar. A **strip** docks at the top of the content, right under the
navbar: "Channel: Phone · Severity: Major · VIP customer: yes ▾". Clicking it opens the full
controls as a popover (`pureCss.menus.open` — Esc / outside click close it, per the
frontend-runtime rule).

The strip's text lists every value for a small panel. A **big** one — grouped, or more than four
controls — lists only the values that differ from their declared `value` ("Severity: Major · Owner:
Team lead"), or "Defaults (N settings)" when nothing has changed: twenty pairs is a line nobody
reads. The popover draws the panel with its groups, widened to `min(92vw, 100rem)` so the columns
have room.

- **Page state**: shown while its bar is scrolled away above **and** a `:::when` reading it is on
  screen. Several page states stack.
- **Local states take turns**: the strip shows the last local bar scrolled past — also in the prose
  between examples — until its example (its frame, or its `:::when`s) has left the screen *and* the
  next local bar is on screen to take its place. After the last local bar there's nothing to wait
  for: its strip hides once its example has left the screen.
- A full-width, opaque band (accent edge on the left) — part of the chrome, not a pill floating over
  the text. (The first version was a floating pill: easy to miss, yet in the way.)
- The runtime moves every strip into one `.kd-state-dock`, the first child of the content's **scroll
  box** (`.pc-layout__content` in the shell; the page's `main`/`article` when the whole document
  scrolls), `position: sticky; top: var(--kd-pin-top, 0); height: 0`. The strip **covers** the top
  edge of the content, as the navbar does. Reserving its space was tried: the text slides under a
  sticky strip anyway, and a reserved, scroll-corrected space flip-flops at the end of the page,
  where the browser clamps the correction.
- "On screen" excludes what a strip covers; that height is measured once, so whether a strip is
  shown can't change the answer (no flicker).
- Checked on every scroll of the content (passive listener, at most once a frame) and on every
  change. IntersectionObservers were tried: they report crossings, and a jump past the bar (an
  anchor link) or the last pixels of a scroll often cross nothing.
- Hidden in print.

## Errors (shown on the page, `kd-demo-orphan`)

`:::when`: no condition; a key that isn't `state.control`; an unknown state ("declare it with
`:::controls{state=…}`"); an unknown control; a value the control can't take ("use one of: …").
The branch's content is still rendered after the error box. `:::controls{state=…}`: a bad name, a
second bar for the same state, a button, a binding, `local` and `page` together, a front-matter
`controls:` other than `local` / `page`, plus every demo-bar body error.
