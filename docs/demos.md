# Live demos — `:::demo`, `:::run`, `:::controls`, `cdn_package`

How a docs page runs the real component. Code:
[`lib/keen_docs/extensions/demo.ex`](../lib/keen_docs/extensions/demo.ex) (demo / run / pairing),
[`controls.ex`](../lib/keen_docs/extensions/controls.ex) (pairing a bar with its demo) +
[`controls_bar.ex`](../lib/keen_docs/extensions/controls_bar.ex) (the control bar),
[`cdn_package.ex`](../lib/keen_docs/extensions/cdn_package.ex) (loading the component),
[`priv/web/keendocs/controls.js`](../priv/web/keendocs/controls.js) (the bar's runtime).
Tests: `test/keen_docs/extensions/{demo,controls,cdn_package}_test.exs`.
A bar with a `state` is a **page state** read by `:::when`, not a demo's bar — see [page-state.md](./page-state.md).
Worked example: [`../web-commandpalette-docs`](../../web-commandpalette-docs) (four demos).

## The model

A demo is **markup + the real web component, pinned to the documented version** — not a compiled
app. Three directives, each one job:

```
:::demo                      ← the markup, mounted live; its source shown under "source"
<web-command-palette></web-command-palette>
:::
:::controls                  ← the knobs (optional) — a bar above the live area, not in the source
- type: segmented
  label: open-key
  attribute: open-key
  options: [k, p, { label: "(off)", value: "" }]
:::
:::run                       ← behaviour (optional) — data, callbacks, event logging
el.commands = [{ id: 'reload', trigger: '/reload', text: 'Reload data' }];
el.addEventListener('action', (e) => out(e.detail));
:::
```

`:::controls` and `:::run` belong to the **preceding** `:::demo`, in either order; nothing but
blank lines may sit between them and the demo.

## Loading the component — `cdn_package`

Front matter declares the package; `document/3` puts the tags in the page head (keyed, so once per page):

```yaml
uses: "@keenmate/web-multiselect"
version: "2.0.0-rc01"
cdn: { script: "dist/multiselect.js", style: "dist/style.css" }
```

→ `<script type="module" src="https://cdn.jsdelivr.net/npm/@keenmate/web-multiselect@2.0.0-rc01/dist/multiselect.js">`.

A path starting with a single `/` is a **same-origin URL used as given** — for a release not on
npm yet, ship the build in the bundle's `assets/` and point at it
(`script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"`). Switching to the CDN later is a
one-line change. `//host/…` (protocol-relative) is *not* treated as same-origin; it stays a package path.

## Rendered output

```html
<div class="kd-demo" id="kd-demo-1">
  <div class="kd-controls" data-kd-controls="[…bindings JSON…]">…controls…</div>   ← only with :::controls
  <div class="kd-demo-live"> …the demo markup… <pre class="kd-out">…</pre> </div>
  <details class="kd-demo-source"><summary>source</summary> …highlighted markup… </details>
</div>
```

`:::run` contributes nothing to the body; its script goes to the **footer**:

```js
<script type="module">
(function () {
  const root = document.getElementById("kd-demo-1");
  const el = root.querySelector(".kd-demo-live > *") || root;   // the demo's FIRST element
  const control = (name, fn) => …;                              // see below
  const out = (v) => …;                                         // print into the live pane
  /* your :::run body */
})();
</script>
```

- `el` is the first element of the markup — put the component first.
- `out(v)` creates a `pre.kd-out` at the end of the live pane (strings as-is, anything else as
  JSON). If nothing visible precedes it (a palette, a dialog host — zero-height elements) it gets
  `kd-out--first` and sits flush with the pane's top.
- Script order on the page: head component module → footer assets (the controls runtime) → the
  `:::run` modules. Module scripts run in document order, so by the time a `:::run` executes the
  element is defined and upgraded and its control bar is wired.

## `:::controls`

A YAML list. Each control: `type`, `label`, at most one binding, plus options/value.

| Key | Meaning |
|---|---|
| `type` | `button`, `select`, `segmented` (a row of joined buttons, one chosen), `radio` (a plain radio group), `checkbox`, `text`, `number` |
| `label` | required; shown before the control (a button's text) |
| `attribute: name` | `setAttribute(name, String(v))`; `true` → present (`""`), `false` / `null` → removed |
| `property: name` | `el[name] = v` — the YAML value as is (number, bool, map, list) |
| `call: path` + `args: […]` | buttons only; a method path on the element, e.g. `controller.openWith` |
| *(no binding)* | handled in `:::run` with `control(name, fn)` |
| `name` | the handle for `control()`; defaults to the label slugified |
| `options` | for select / segmented / radio: scalars or `{ label, value }` maps; values keep their YAML types |
| `value` | the initial value; default = first option, `false` (checkbox), `0` (number), `""` |
| `variant: primary` | a button's accent style (others are secondary) |
| `wide: true` | the control takes a full row (in a group: label above the input) |

### Big panels: groups

A `group:` item holds its controls, indented under `controls:`; optionally `collapsed: true`.
Nested rather than flat headings (`- group: X` followed by sibling controls, the first version) on
purpose: what belongs to a group is what is indented under it, visibly. A panel has either groups
or loose controls, not both.

```
:::controls{cols=3}
- group: Data
  controls:
    - type: select
      label: Rows
      options: [10, 1000, 100000]
- group: Appearance
  collapsed: true
  controls:
    - type: segmented
      label: Density
      options: [compact, normal, comfy]
- actions:
    - type: button
      label: Refresh
:::
```

- A group is a `<fieldset>` with a `<legend>`, or (`collapsed`) a closed `<details>`. Groups sit side
  by side as grid columns — as many as fit at 26rem, capped by `cols=N` (1–6, the `--kd-cols`
  custom property) — and stack on a narrow screen.
- Inside a group the controls share one label/input grid (`subgrid`), so the inputs line up; a
  checkbox or a button sits in the input column.
- Layout only: the parser flattens the sections, so names, the `data-kd-control` indices and
  `control()` / `:::when` don't see groups. The spec carries each control's group title, for the
  strip summary (`docs/page-state.md`).
- Errors (named by section: "group `Data`, control 2: …"): a group without a title or without
  `controls:`, a key other than `group` / `collapsed` / `controls` on a group, a loose control next
  to groups, `cols` outside 1–6.
- No groups → the one-row bar, unchanged.

### Dependent controls: `when:`

A control — or a group, for all of its controls — can be active only when a condition on its own
panel holds. Same language as `:::when{if="…"}` (`docs/page-state.md` → *Conditions*), names without
a state:

```
- type: select
  label: Page size
  when: paging
- type: number
  label: Every (s)
  when: auto
  inactive: hide         # default: disable
- type: button
  label: Log selection
  when: mode in (single, multi)
```

- The control is wrapped in `<fieldset class="kd-control-if" data-kd-if="i" title="Only when …">`
  with `display: contents` — still its row's / grid's item. Inactive = the fieldset `disabled`
  (every input and button inside, natively; greyed) or `hidden` (`inactive: hide`). A group whose
  controls are all hidden hides too. Server-set for the declared values, so nothing flashes.
- Evaluation: active when the condition holds, every inactive control **read as empty** — chains
  switch off together. The value is kept (not re-applied, not cleared) for when it comes back.
- Checked at render: a name that isn't in the panel, a button as a name (it has no value), an
  option the control doesn't have, a control depending on itself (directly or in a circle).
- The spec carries `when` (the tree) and `hide`; `controls.js` re-evaluates after every change, in
  demo bars and page-state bars (both copies).

### The actions row

`- actions:` with its controls indented under it, last in the list, is the **actions row**: drawn as
`.kd-controls__actions`, a full-bleed row under a rule at the bottom of the panel with its controls
at the end (pure-admin's card footer actions). Buttons there — Refresh, Run, Clear — keep their
place however the fields above wrap or whichever groups are open. With groups or loose controls;
any control type may sit there (an Auto-refresh checkbox next to Refresh). Errors: an empty
`actions:`, anything after it, a second one.

Behaviour:

- **Initial values are applied** at load: a bound control sets its attribute/property to the
  control's initial value, so the element and the bar agree (this overrides the same attribute in
  the markup — declare the starting state in the control's `value`).
- `control(name, fn)` calls `fn(currentValue)` immediately and on every change. For a button it
  fires on each click with the button's `value` (no initial call).
- Each change also dispatches a `kd-control` CustomEvent (`{ name, value }`) on the `.kd-demo` root.

Example handled in `:::run`:

```
:::controls
- type: select
  label: labels
  name: lang
  options: [{ label: English, value: en }, { label: Čeština, value: cs }]
:::
:::run
control('lang', (lang) => { el.labels = lang === 'cs' ? CS : {}; });
:::
```

### How the bar gets *above* the demo

`:::controls` is written after the `:::demo`, but the bar renders inside it. No client-side DOM
moving: the controls extension's `document/3` hook sees the **whole tree before rendering** and pairs
each demo with the controls among the run/controls blocks right after it, walking depth-first in
document order — the same order `next_demo_id` hands out ids. It stores two queues in the render
context's private store (`demos`: one controls body or nil per demo; `paired`: one boolean per
`:::controls`). Rendering a demo pops its controls and draws the bar; rendering a `:::controls`
pops its flag and emits nothing — or an error box when it wasn't paired. Deterministic, no globals.

### Errors (shown on the page, `kd-demo-orphan`)

Stray block / prose between demo and controls ("must directly follow a :::demo"), a second
`:::controls` on one demo, unknown `type`, missing `label`, two bindings, `call` on a non-button, a
select/segmented/radio without `options`, a body that isn't a YAML list. Labels and option text are escaped.

### The runtime

[`priv/web/keendocs/controls.js`](../priv/web/keendocs/controls.js) — one module per
page, added as a keyed footer asset only when a page has a bar. It wires every
`.kd-controls[data-kd-controls]` without a `data-kd-state`; state lives on the bar element (`bar.kdControl`), no
`window.*` namespace (see the frontend-runtime rule). The standalone POC page inlines it
(`KeenDocs.Poc`), since a `file://` page can't load `/keendocs/…`.

Styling: `.kd-controls` / `.kd-control*` in [`priv/web/keendocs.css`](../priv/web/keendocs.css),
theme tokens only, so the bar follows the doc set's palette and dark mode.

## Writing good demos

- Pick bindings the component **observes**. Check `customElements.get('web-x').observedAttributes`
  — e.g. web-multiselect ignores `placeholder` / `disabled` but observes `search-placeholder` /
  `show-checkboxes`. A control that visibly does nothing misleads the reader.
- Keep scaffolding out of `:::demo`: no buttons, selects or wrappers that aren't the component's
  usage — they belong in `:::controls`.
- "Talk to a real server": fetch data the bundle ships (`/:set/:variant/_assets/data/*.json`) and
  pass the component's `signal` to `fetch`, so aborts are real.
- Give a boxless component's pane something to show (an initial `out('…')` line).
- One global-hotkey component (a palette) per page — every demo on that page shares its key.
