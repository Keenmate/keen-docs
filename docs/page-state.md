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
- type: radio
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

- **`:::controls{state=name}`** — a named state for the whole page, rendered where it is written.
  The name is lowercase letters, digits, `-`, `_`. One bar per state; a page may have several.
  Controls: `select`, `radio`, `checkbox`, `text`, `number` (same keys as a demo bar — `label`,
  `name`, `options`, `value`). **No buttons and no bindings**: a state only holds values.
- **`:::when{state.control=value …}`** — its content (any markdown, directives, diagrams, tables)
  shows only while every condition holds; several attributes are ANDed. A bare
  `:::when{complaint.vip}` means `=true`. Values compare as text (`true`, `3`, `phone`).
- A `:::when` may read a state declared **anywhere** on the page, above or below it.
- Write one `:::when` per condition, not per combination: three channels × VIP is 3 + 2 blocks, not 6.
- No expression language on purpose — `not` / value lists come only when a real page needs them.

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
(keyed footer asset). For page states it:

- holds one value map per state; the bar and its pin copy are two views, kept in sync;
- **reads the URL** first: `?complaint.channel=phone&complaint.vip=true` opens that situation
  (unknown values are ignored); on every change it writes back only the values that differ from
  the declared defaults, with `history.replaceState` (no history entry per click);
- toggles every `:::when`, then hides **table-of-contents** entries whose heading sits in a hidden
  branch;
- dispatches `kd-state` on `document` (`{ state, name, value }`) for scripts that want to react.

No globals: state lives in the module; demos' bars keep theirs on the bar (`bar.kdControl`).

## The pin

A long page scrolls far past its bar. While the bar is scrolled away above **and** a `:::when`
reading the state is on screen, a **strip** docks at the top of the content, right under the
navbar: "Channel: Phone · Severity: Major · VIP customer: yes ▾". Clicking it opens the full
controls as a popover (`pureCss.menus.open` — Esc / outside click close it, per the
frontend-runtime rule).

- A full-width, opaque band (accent edge on the left) — it reads as part of the chrome, not a pill
  floating over the text. (The first version was a floating pill: easy to miss, yet in the way.)
- The runtime moves every state's strip into one `.kd-state-dock`, the first child of the content's
  **scroll box** (`.pc-layout__content` in the shell; the page's `main`/`article` when the whole
  document scrolls), `position: sticky; top: var(--kd-pin-top, 0)`. Several states stack.
- The strip takes real space; showing or hiding it corrects the scroll by its height, so the text
  being read doesn't move.
- Visibility: two `IntersectionObserver`s rooted at the scroll box (the bar; the state's `:::when`
  blocks) trigger the check, and the bar's position is read live — a jump past the bar (an anchor
  link) never makes it intersect, so no observer entry would report it. No scroll or resize listener.
- Hidden in print.

## Errors (shown on the page, `kd-demo-orphan`)

`:::when`: no condition; a key that isn't `state.control`; an unknown state ("declare it with
`:::controls{state=…}`"); an unknown control; a value the control can't take ("use one of: …").
The branch's content is still rendered after the error box. `:::controls{state=…}`: a bad name, a
second bar for the same state, a button, a binding, plus every demo-bar body error.
