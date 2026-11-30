# Plan — page state: `:::controls`, `:::when`, demo adapters

Status: **under discussion** (2026-11-30). Nothing implemented yet. Current behaviour is in
[demos.md](./demos.md); this plan changes it.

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

## `:::when`

````markdown
:::controls{state=complaint}
- type: radio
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

1. **State + `:::when`**: `:::controls{state=…}` standalone; `:::when` directive (server renders all
   branches, hidden ones marked); runtime toggles them; validation of state / control names.
2. **Adapter layer** in `demo-controls.js`; `element` adapter; `property:` → `prop:`; `attribute:`
   restricted to element demos.
3. **Convert** the web-commandpalette demos and `form-integration.md`; add a `:::when` sample;
   tests; demos.md / authoring.md.
4. **Island adapter** (`:::app` exposes its mount handle) — needs open question 1.
5. **Framework tabs / `:::playground`** — one bar over several framework variants of one demo
   (the web-multiselect-showcase port).
6. *(Later, separate)* live query target against a per-doc-set sandbox (permissions model).

## Open questions

1. **Where a React / Svelte demo's code comes from** — the component package ships prebuilt mount
   modules (leaning) vs. the content bundle ships them as assets. Depends on whether the components
   ship framework wrappers at all.
2. **Where the bar sits** on a long page: sticky at the top of the content while a `:::when` reading
   its state is on screen? Or repeated / summarized next to each section?
3. **Shareable state in the URL** (`?complaint.channel=phone`) so a link opens the right situation?
4. **No-JS / print**: show every branch with a "when channel = phone" caption, or only the defaults?
5. **Table of contents**: headings inside hidden branches — listed, hidden, or shown with the condition?
6. **Initial values**: the control's `value` (as today) is the only source of truth?
7. **Events back into the bar** for component demos (a control reflecting a change the component
   made itself), or one-way?
8. **Tabs syntax** for framework variants — ties into `:::code{tabs}` (DESIGN §7).
