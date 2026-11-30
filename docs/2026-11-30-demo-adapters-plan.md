# Plan — demo adapters: one `:::controls` block, any framework

Status: **under discussion** (2026-11-30). Nothing implemented yet. Current behaviour is in
[demos.md](./demos.md); this plan changes it.

## Problem

`:::controls` bindings describe a DOM mechanism (`attribute:`, `property:`, `call:` on `el`). That
only fits a web component. A React or Svelte demo has no element to poke — it changes by being
re-rendered with new props. So the same knobs can't drive a React, Svelte, Lit and web-component
version of one demo.

## Decision so far

Split **what** a control changes from **how** it reaches the component.

- A control names the component's API: `prop: searchPlaceholder` (JS property name, camelCase),
  `call: clear`.
- The bar keeps the control values as one state object and hands changes to the demo's **adapter**:

```js
adapter.setProps({ searchPlaceholder: "Find…", showCheckboxes: true })
adapter.call("clear", [])
```

- `property:` is **replaced** by `prop:` (no alias — nothing uses it yet).
- `attribute:` stays, **web-component demos only** — for pages that document the HTML attribute
  itself (`open-key`). On a non-element demo it is a render-time error box.
- `control(name, fn)` in `:::run` stays as the escape hatch.

## The adapter contract

The same shape keen-phoenix-svelte islands already return (`{ setProps, destroy }`), plus `call`:

```js
{
  setProps(next),          // merge a partial props object into the component
  call(name, args),        // invoke a component method (optional)
  destroy()                // tear down (tabs / re-mount; optional)
}
```

| Adapter | Used for | `setProps` | `call` |
|---|---|---|---|
| `element` | `:::demo` markup — web components and Lit | `Object.assign(el, next)` | `el[name](...args)` |
| `island` | `:::app` — React / Svelte / Lit via a mount module | the mount handle's `setProps` | the handle's `call`, if any |
| custom | anything else | registered in `:::run` | registered in `:::run` |

The adapter is inferred from what the controls attach to (`:::demo` → `element`, `:::app` →
`island`); `:::demo{adapter=…}` overrides.

Example — one controls block, the same in every framework:

```yaml
:::controls
- type: text
  label: placeholder
  prop: searchPlaceholder
- type: checkbox
  label: checkboxes
  prop: showCheckboxes
- type: button
  label: Clear
  call: clear
:::
```

## Steps

1. **Adapter layer in the runtime** (`demo-controls.js`): bar state object → `adapter.setProps` /
   `adapter.call`; `element` adapter built in. `attribute:` handled by the element adapter only.
2. **Parser** (`DemoControls`): `property:` → `prop:`; validate `attribute:` against the demo kind;
   the rendered `data-kd-controls` JSON carries `prop` / `attribute` / `call`.
3. **Convert** the web-commandpalette demos and `form-integration.md`; tests; demos.md.
4. **Island adapter**: `:::app` exposes its mount handle to the bar (needs the open questions below).
5. **Framework tabs / `:::playground`**: one bar above several framework variants of one demo; each
   tab brings its own adapter; the bar re-applies its state when a tab mounts. This is what the
   web-multiselect-showcase port needs (31 playgrounds).

## Open questions

1. **Where a React / Svelte demo's code comes from.** A bundle can't compile JSX / `.svelte`.
   Options: (a) the component package ships a prebuilt mount module per framework
   (`dist/react/mount.js` → `{ setProps, call, destroy }`), loaded by URL like `cdn_package`;
   (b) the content bundle ships the built module as an asset. Leaning (a).
2. **Custom adapters**: built-in `element` + `island` only, and custom ones only via `:::run`?
   (Content repos stay data + demo scripts, no framework glue.)
3. **Initial props**: does the bar's initial state override props given in the markup / `:::props`
   (as `value` overrides markup attributes today), or should the controls read their initial value
   from the component?
4. **Events back into the bar**: should a control reflect a change the component makes itself
   (e.g. `open` toggled by Escape) — an optional `event:` per control — or is the bar one-way?
5. **Tabs syntax**: one `:::demo` with framework children, or sibling demos grouped by a
   `:::playground` wrapper? Ties into the open `:::code{tabs}` syntax (DESIGN §7).
