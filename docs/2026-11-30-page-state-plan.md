# Plan — page state: `:::controls`, `:::when`, demo adapters

Status (2026-11-30): **step 1 done** — page state, `:::when` and the pin are built and documented in
[page-state.md](./page-state.md). Steps 2+ (adapters, framework tabs) are still in discussion; the
demo bar's current behaviour is in [demos.md](./demos.md).

## Problem

`:::controls` was built as *demo knobs*: bindings describe a DOM mechanism (`attribute:`,
`property:`, `call:` on `el`), so they only fit a web component. Two things don't fit:

- **Other frameworks.** A React / Svelte demo has no element to poke — it changes by being
  re-rendered with new props.
- **Docs with no component at all.** keen-docs is a universal documentation tool: a "how to deal
  with a complaint" process whose diagram / table depends on conditions; the permissions model
  ("when a plain user does X, this happens"). The reader picks the situation, the page shows what
  applies.

## The model

```
:::controls  →  named state (channel = "phone", vip = true)  →  any number of targets react
```

Controls produce **page state**. Targets react to it:

| Target | What | When |
|---|---|---|
| `:::when` | pre-rendered content shown / hidden by a condition | **first** |
| demo adapter | a live component re-configured (`setProps` / `call`) | with it |
| live query | state → sandbox endpoint → rendered result | later, separate project |

## Decisions

1. **State is page-wide and named.** `:::controls{state=complaint}` stands on its own anywhere on
   the page; any `:::when` on the page can read it. Several sections driven by one bar is the
   expected case (process docs: "when this happens, do that").
2. **`:::when` first** — authors write each outcome; the live sandbox comes later.
3. **Demo-attached controls are the special case**: `:::controls` directly after a `:::demo` is a
   state scoped to that demo whose target is the demo's adapter.
4. **Controls say *what*, not *how***: `prop: searchPlaceholder` (JS property name) replaces
   `property:` (no alias — nothing uses it). `attribute:` stays for web-component demos only (pages
   that document the attribute itself); elsewhere it is a render-time error box. `call: clear`
   invokes a method. `control(name, fn)` in `:::run` stays as the escape hatch.
5. **The pin**: while the bar is scrolled away and a `:::when` reading the state is on screen, a
   strip docks at the top of the content (full-width band over the top edge of the scroll box) and
   opens the controls as a popover. *Was a floating pill first — the owner found it both easy to miss
   and in the way (2026-12-01).*
6. **State in the URL** (`?complaint.channel=phone`), non-default values only, `replaceState`.
7. **No JS / print**: without JavaScript every branch shows, captioned. With JavaScript, print shows
   the selected situation (the captions say which).
8. **Table of contents** lists only headings in visible branches, updated on change.
9. **Initial values**: the control's `value`; the URL overrides it. Nothing is read back from content.
10. **Page vs local scope** (2026-12-01): `local` on a bar (or front matter `controls: local`, with
    `page` to override) — not in the URL, framed with its `:::when`s, local pins take turns.
    *Built; the owner wants to see the frame and the turn-taking at work before it's final.*

## `:::when`

````markdown
:::controls{state=complaint}
- type: segmented
  label: Channel
  name: channel
  options: [email, phone, in-person]
- type: checkbox
  label: VIP customer
  name: vip
:::

:::when{complaint.channel=phone}
```mermaid
flowchart LR
  call[Call logged] --> triage --> callback[Callback within 4h]
```
:::

:::when{complaint.vip=true}
| Step | Owner | SLA |
|---|---|---|
| Escalation | Account manager | 1h |
:::
````

- **Every branch renders on the server**; the runtime only toggles visibility. Output stays
  deterministic, search indexes every branch, no client-side markdown.
- **Conditions are dumb on purpose**: `state.name=value`; several attributes are ANDed. No
  expression language. (Maybe `not` / a value list later — only when a real page needs it.)
- One `:::when` per condition, not per combination — no 3 × 2 case explosion.
- An unknown state or control name is a render-time error box, like other directive errors.

## Demo adapters

The contract is the shape keen-phoenix-svelte islands already return, plus `call`:

```js
{ setProps(next), call(name, args), destroy() }   // call / destroy optional
```

| Adapter | Used for | `setProps` | `call` |
|---|---|---|---|
| `element` | `:::demo` markup — web components and Lit | `Object.assign(el, next)` | `el[name](...args)` |
| `island` | `:::app` — React / Svelte / Lit mount modules | the mount handle's `setProps` | the handle's `call` |
| custom | anything else | registered in `:::run` | registered in `:::run` |

Inferred from what the controls attach to (`:::demo` → `element`, `:::app` → `island`);
`:::demo{adapter=…}` overrides. The same controls block works for every framework:

```yaml
:::controls
- type: text
  label: placeholder
  prop: searchPlaceholder
- type: button
  label: Clear
  call: clear
:::
```

## Steps

1. ✅ **State + `:::when`** (2026-11-30): `:::controls{state=…}`, `:::when`, captions, URL, TOC, the
   pin, the `examples/complaint-handling` doc set, a sample in `form-integration.md`.
2. **Adapter layer** in `controls.js`; `element` adapter; `property:` → `prop:`; `attribute:`
   restricted to element demos.
3. **Convert** the web-commandpalette demos and `form-integration.md` to `prop:`; tests; demos.md.
4. **Island adapter** (`:::app` exposes its mount handle) — needs open question 1.
5. **Framework tabs / `:::playground`** — one bar over several framework variants of one demo
   (the web-multiselect-showcase port).
6. *(Later, separate)* live query target against a per-doc-set sandbox (permissions model).

## Open questions

1. **Where a React / Svelte demo's code comes from** — the component package ships prebuilt mount
   modules (leaning) vs. the content bundle ships them as assets. Depends on whether the components
   ship framework wrappers at all.
2. **Events back into the bar** for component demos (a control reflecting a change the component
   made itself), or one-way?
3. **Tabs syntax** for framework variants — ties into `:::code{tabs}` (DESIGN §7).
