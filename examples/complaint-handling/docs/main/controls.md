---
title: Control panels — every input
description: Every control a :::controls panel can hold, every way to write its options, and what reacts to it.
controls: local
---

# Control panels — every input

A `:::controls` panel is a YAML list of controls. Each control has a `type` and a `label`; the rest
is optional. This page shows every type, every way to write options, and both things a panel can
drive: **content** (`:::when` blocks, the first sections) and **a live demo's element** (the last
section — the only place buttons and bindings exist).

| `type` | Draws | Value |
|---|---|---|
| `select` | a dropdown | the chosen option's value |
| `segmented` | a row of joined buttons, one chosen | the chosen option's value |
| `radio` | a plain radio group | the chosen option's value |
| `checkbox` | a checkbox | `true` / `false` |
| `text` | a text field | the text |
| `number` | a number field | the number |
| `button` | a button — demo panels only | — (a click) |

Every panel on this page is **local** (front matter `controls: local`): each one drives only the
blocks under it, and none of them goes into the link.

## select

````markdown
:::controls{state=sel}
- type: select
  label: Channel
  name: channel
  options: [{ label: E-mail, value: email }, { label: Phone, value: phone }, { label: In person, value: in-person }]
  value: phone
:::
````

`options` as `{ label, value }` maps: the label is shown, the value is what `:::when` compares.
`value` sets the initial choice (otherwise the first option).

:::controls{state=sel}
- type: select
  label: Channel
  name: channel
  options: [{ label: E-mail, value: email }, { label: Phone, value: phone }, { label: In person, value: in-person }]
  value: phone
:::

:::when{sel.channel=email}
**E-mail** — the service desk turns the message into a ticket on its own.
:::

:::when{sel.channel=phone}
**Phone** — the agent creates the ticket while still on the call. (This one is selected first: the
control's `value: phone`.)
:::

:::when{sel.channel=in-person}
**In person** — fill in the paper form, then type it into the service desk the same day.
:::

## segmented

````markdown
:::controls{state=rad}
- type: segmented
  label: Size
  name: size
  options: [small, medium, large]
:::
````

A row of joined buttons, one of them chosen — every option visible at once, for short lists.
Options can be plain values: the value is also the label.

:::controls{state=rad}
- type: segmented
  label: Size
  name: size
  options: [small, medium, large]
:::

:::when{rad.size=small}
**small** — handled by the agent who took it in.
:::

:::when{rad.size=medium}
**medium** — goes to the second-line queue.
:::

:::when{rad.size=large}
**large** — the team lead owns it from the start.
:::

## radio

````markdown
:::controls{state=plain}
- type: radio
  label: Priority
  name: priority
  options: [{ label: Low, value: low }, { label: Normal, value: normal }, { label: Urgent, value: urgent }]
  value: normal
:::
````

The same choice as `segmented`, drawn as plain radio buttons with their labels — for readers who
expect a classic form, or for longer option labels that would make a row of buttons too wide.
Underneath, both are the same native radio group: arrow keys move the choice, screen readers announce
"radio button, 2 of 3".

:::controls{state=plain}
- type: radio
  label: Priority
  name: priority
  options: [{ label: Low, value: low }, { label: Normal, value: normal }, { label: Urgent, value: urgent }]
  value: normal
:::

:::when{plain.priority=low}
**Low** — answered in the order it came in.
:::

:::when{plain.priority=normal}
**Normal** — the default deadlines. (Selected first: `value: normal`.)
:::

:::when{plain.priority=urgent}
**Urgent** — first in the queue; the team lead sees it on the dashboard.
:::

## checkbox

````markdown
:::controls{state=chk}
- type: checkbox
  label: VIP customer
  name: vip
:::

:::when{chk.vip}            ← a bare condition means =true
:::when{chk.vip=false}
````

Starts unchecked unless `value: true`.

:::controls{state=chk}
- type: checkbox
  label: VIP customer
  name: vip
:::

:::when{chk.vip}
**Checked** — the account manager is copied on every reply. (`:::when{chk.vip}` — a bare condition
means `=true`.)
:::

:::when{chk.vip=false}
**Unchecked** — the normal queue. (`:::when{chk.vip=false}`; the caption reads "When not VIP
customer".)
:::

## number

````markdown
:::controls{state=num}
- type: number
  label: Reminders sent
  name: reminders
  value: 0
:::

:::when{if="num.reminders >= 2"}
````

The short form `num.reminders=2` matches one exact value; a range needs the full form,
`if="num.reminders >= 2"` (see *Conditions* below). Type 0, 1, 2 or more:

:::controls{state=num}
- type: number
  label: Reminders sent
  name: reminders
  value: 0
:::

:::when{num.reminders=0}
**0** — send the first reminder.
:::

:::when{num.reminders=1}
**1** — wait five working days, then send the second one.
:::

:::when{if="num.reminders >= 2"}
**2 or more** — close the ticket "without confirmation".
:::

A negative number shows none of the three: nothing above matches it.

## text

````markdown
:::controls{state=txt}
- type: text
  label: Ticket prefix
  name: prefix
  value: CMP
:::
````

Like a number, a text value matches only exactly. Try `CMP`, `VIP` or `LEGAL`:

:::controls{state=txt}
- type: text
  label: Ticket prefix
  name: prefix
  value: CMP
:::

:::when{txt.prefix=CMP}
**CMP** — an ordinary complaint.
:::

:::when{txt.prefix=VIP}
**VIP** — a VIP customer's complaint; the account manager is copied.
:::

:::when{txt.prefix=LEGAL}
**LEGAL** — a legal matter; see *Escalating to legal* in *Who can do what*.
:::

## Several controls in one panel

````markdown
:::controls{state=combo}
- type: segmented
  label: Channel
  …
- type: select
  label: Severity
  …
- type: checkbox
  label: VIP customer
  name: vip
:::

:::when{combo.channel=phone combo.severity=major combo.vip}   ← all three must hold
````

Conditions in one short-form `:::when` are ANDed (for `or`, `not` and the rest, see *Conditions*).
Write one block per case that matters, not per combination.

:::controls{state=combo}
- type: segmented
  label: Channel
  name: channel
  options: [{ label: E-mail, value: email }, { label: Phone, value: phone }]
- type: select
  label: Severity
  name: severity
  options: [{ label: Minor, value: minor }, { label: Major, value: major }]
- type: checkbox
  label: VIP customer
  name: vip
:::

:::when{combo.channel=email}
Any **e-mail** complaint: answered within 24 hours.
:::

:::when{combo.channel=phone}
Any **phone** complaint: a ticket is created during the call.
:::

:::when{combo.severity=major}
Any **major** complaint: the team lead is notified.
:::

:::when{combo.channel=phone combo.severity=major combo.vip}
**Phone + major + VIP**, all three: the account manager calls back within the hour.
:::

## Every way to write options

````markdown
:::controls{state=opts}
- type: segmented
  label: Plain values
  name: plain
  options: [k, p, x]
- type: radio
  label: Label and value
  name: mapped
  options: [{ label: Yes, value: y }, { label: No, value: n }]
- type: segmented
  label: Numbers
  name: level
  options: [1, 2, 3]
  value: 2
- type: segmented
  label: With an empty value
  name: key
  options: [k, p, { label: "(off)", value: "" }]
:::
````

Values keep their YAML types (`1` is a number, not `"1"`) — which matters to a demo's element, not
to `:::when`, which compares text. An empty value is a real option.

:::controls{state=opts}
- type: segmented
  label: Plain values
  name: plain
  options: [k, p, x]
- type: radio
  label: Label and value
  name: mapped
  options: [{ label: "Yes", value: y }, { label: "No", value: n }]
- type: segmented
  label: Numbers
  name: level
  options: [1, 2, 3]
  value: 2
- type: segmented
  label: With an empty value
  name: key
  options: [k, p, { label: "(off)", value: "" }]
:::

:::when{opts.mapped=y}
**Label and value**: "Yes" is shown, `y` is compared.
:::

:::when{opts.level=3}
**Numbers**: level 3 — the condition is written `opts.level=3`.
:::

:::when{opts.key=k}
**Plain values**: key `k`. Pick "(off)" to see the empty value's branch.
:::

:::when{opts.key=""}
**Empty value**: "(off)" is selected — the condition is written `opts.key=""`.
:::

## A demo's panel: driving an element

Directly after a `:::demo`, a `:::controls` without `state` is that demo's panel, drawn inside it.
Here — and only here — controls can be **buttons** and can be **bound** to the demo's first element:

| Binding | Does |
|---|---|
| `attribute: name` | `setAttribute(name, value)`; `true` → present, `false` → removed |
| `property: name` | `el[name] = value` |
| `call: path` + `args: […]` | buttons: calls a method on the element (a dotted path is allowed) |
| *(none)* | handled in `:::run` with `control(name, fn)` |

:::demo
<details open style="border: 2px solid #64748b; border-radius: 8px; padding: 12px 16px;">
  <summary>The demo's element — a plain &lt;details&gt;</summary>
  <p>Every control in the panel above changes this element. Open, close, flip the direction,
  hover for the tooltip, change the colour and the text size.</p>
</details>
:::

:::controls
- type: checkbox
  label: Open
  attribute: open
  value: true
- type: segmented
  label: Direction
  attribute: dir
  options: [ltr, rtl]
- type: text
  label: Tooltip
  attribute: title
  value: Hover me
- type: select
  label: Border
  name: border
  options: [{ label: Grey, value: "#64748b" }, { label: Blue, value: "#2563eb" }, { label: Amber, value: "#f59e0b" }]
- type: number
  label: Text size
  name: size
  value: 16
- actions:
    - type: button
      label: Toggle (calls a method)
      call: firstElementChild.click
      variant: primary
    - type: button
      label: Log a click
      name: ping
:::

:::run
control('border', (c) => { el.style.borderColor = c; });
control('size', (n) => { el.style.fontSize = n + 'px'; });
control('ping', () => out('clicked at ' + new Date().toLocaleTimeString()));
:::

- **Open** — `attribute: open`: checked adds `open`, unchecked removes it.
- **Direction** — `attribute: dir`: `rtl` flips the element.
- **Tooltip** — `attribute: title` from a text field, on every keystroke.
- **Border** and **Text size** — no binding: the `:::run` handles them with `control(name, fn)`.
- **Toggle** — `call: firstElementChild.click`: clicks the `<summary>`, a dotted method path.
- **Log a click** — a button with no binding: `control('ping', fn)` runs on each click; `out()`
  prints into the demo.
- The two buttons sit under `actions:`: the **actions row**, the panel's last row, its controls
  at the end. Buttons there keep their place however the fields above wrap (narrow the window to
  see the fields reflow and the buttons stay put).

## A big panel: groups

A grid-sized demo has twenty knobs, and one wrapping row of twenty is a wall. A `group:`
holds its controls, indented under `controls:`:

````markdown
:::controls{cols=3}
- group: Data
  controls:
    - type: select
      label: Rows
      …
- group: Appearance
  collapsed: true          ← a closed <details>; for the knobs most readers never touch
  controls:
    - type: segmented
      label: Density
      …
    - type: text
      label: Filter
      wide: true           ← the group's full width, label above the input
- actions:                 ← the actions row: last, at the bottom right
    - type: button
      label: Refresh
:::
````

- The groups sit side by side as columns — as many as fit, at most `cols` — and stack on a
  narrow screen. Inside a group the labels line up in one column and the inputs in another.
- Without groups the panel stays one row, as everywhere above. A panel has either groups or loose
  controls, not both — a loose control would have no column to go to.
- Groups are layout only: a control's `name` doesn't change, and neither does how `:::run` or
  `:::when` reach it.
- `actions:` — last in the list, its controls indented under it — is the **actions row**: Refresh, Run, Clear,
  always at the bottom right of the panel, under every group, whichever groups are open.

:::demo
<table class="grid-demo">
  <thead><tr><th>#</th><th>Customer</th><th>Channel</th><th>Severity</th><th>Status</th></tr></thead>
  <tbody>
    <tr><td>1041</td><td>Alena Nováková</td><td>E-mail</td><td>Minor</td><td>Open</td></tr>
    <tr><td>1042</td><td>Petr Svoboda</td><td>Phone</td><td>Major</td><td>Waiting</td></tr>
    <tr><td>1043</td><td>Jana Dvořáková</td><td>In person</td><td>Minor</td><td>Closed</td></tr>
    <tr><td>1044</td><td>Tomáš Černý</td><td>E-mail</td><td>Critical</td><td>Open</td></tr>
    <tr><td>1045</td><td>Lucie Procházková</td><td>Phone</td><td>Major</td><td>Open</td></tr>
    <tr><td>1046</td><td>Martin Kučera</td><td>E-mail</td><td>Minor</td><td>Waiting</td></tr>
    <tr><td>1047</td><td>Eva Veselá</td><td>In person</td><td>Major</td><td>Closed</td></tr>
    <tr><td>1048</td><td>Jakub Horák</td><td>Phone</td><td>Critical</td><td>Open</td></tr>
  </tbody>
</table>
:::

:::controls{cols=3}
- group: Data
  controls:
    - type: select
      label: Rows
      name: rows
      options: [{ label: "3", value: 3 }, { label: "5", value: 5 }, { label: All, value: 8 }]
      value: 8
    - type: text
      label: Filter
      name: filter
      wide: true
    - type: select
      label: Sort by
      name: sort
      options: [{ label: Number, value: 0 }, { label: Customer, value: 1 }, { label: Severity, value: 3 }]
    - type: segmented
      label: Direction
      name: dir
      options: [{ label: "↑", value: asc }, { label: "↓", value: desc }]
- group: Selection
  controls:
    - type: segmented
      label: Mode
      name: mode
      options: [none, single, multi]
      value: single
    - type: checkbox
      label: Highlight on hover
      name: hover
      value: true
    - type: number
      label: Preselect #
      name: pre
      value: 1042
      when: mode != none
- group: Columns
  controls:
    - type: checkbox
      label: Channel
      name: col-channel
      value: true
    - type: checkbox
      label: Severity
      name: col-severity
      value: true
    - type: checkbox
      label: Status
      name: col-status
      value: true
- group: Appearance
  collapsed: true
  controls:
    - type: segmented
      label: Density
      name: density
      options: [compact, normal, comfy]
      value: normal
    - type: checkbox
      label: Striped
      name: striped
    - type: radio
      label: Borders
      name: borders
      options: [none, rows, all]
      value: rows
    - type: number
      label: Text size
      name: size
      value: 14
- actions:
    - type: checkbox
      label: Auto-refresh
      name: auto
    - type: number
      label: Every (s)
      name: every
      value: 3
      when: auto
      inactive: hide
    - type: button
      label: Refresh
      name: refresh
    - type: button
      label: Clear selection
      name: clear
      when: mode != none
    - type: button
      label: Log selection
      name: log
      variant: primary
      when: mode in (single, multi)
:::

:::run
const table = el;
const body = table.tBodies[0];
const rows = [...body.rows];
const opts = { rows: 8, filter: '', sort: 0, dir: 'asc', mode: 'single', pre: 1042 };
const selected = new Set();
const sevRank = { Minor: 0, Major: 1, Critical: 2 };
const key = (tr, col) => col === 3 ? sevRank[tr.cells[3].textContent] : col === 0 ? Number(tr.cells[0].textContent) : tr.cells[col].textContent;
const draw = () => {
  const q = opts.filter.toLowerCase();
  const list = rows.filter((tr) => !q || tr.textContent.toLowerCase().includes(q))
    .sort((a, b) => { const x = key(a, opts.sort), y = key(b, opts.sort); return (x > y ? 1 : x < y ? -1 : 0) * (opts.dir === 'asc' ? 1 : -1); })
    .slice(0, opts.rows);
  body.replaceChildren(...list);
  for (const tr of rows) tr.classList.toggle('is-selected', selected.has(tr.cells[0].textContent));
};
const select = (id) => {
  if (opts.mode === 'none') return;
  if (opts.mode === 'single') { const had = selected.has(id); selected.clear(); if (!had) selected.add(id); }
  else selected.has(id) ? selected.delete(id) : selected.add(id);
  draw();
};
body.addEventListener('click', (e) => { const tr = e.target.closest('tr'); if (tr) select(tr.cells[0].textContent); });
const col = (i) => (on) => table.querySelectorAll(`tr > :nth-child(${i})`).forEach((c) => { c.hidden = !on; });
control('rows', (v) => { opts.rows = v; draw(); });
control('filter', (v) => { opts.filter = v; draw(); });
control('sort', (v) => { opts.sort = v; draw(); });
control('dir', (v) => { opts.dir = v; draw(); });
control('mode', (v) => { opts.mode = v; if (v === 'none') selected.clear(); draw(); });
control('hover', (on) => table.classList.toggle('grid-demo--hover', on));
control('pre', (n) => { selected.clear(); if (opts.mode !== 'none' && n) selected.add(String(n)); draw(); });
// Refresh: the rows come back from the "server" in a new order; filter, sort and row limit still apply.
const refresh = () => { rows.sort(() => Math.random() - 0.5); draw(); out('refreshed at ' + new Date().toLocaleTimeString()); };
let timer = null, auto = false, every = 3;
const schedule = () => { clearInterval(timer); timer = auto && every > 0 ? setInterval(refresh, every * 1000) : null; };
control('refresh', refresh);
control('auto', (on) => { auto = on; schedule(); });
control('every', (n) => { every = n; schedule(); });
control('clear', () => { selected.clear(); draw(); });
control('log', () => out(selected.size ? 'selected: ' + [...selected].join(', ') : 'nothing selected'));
control('col-channel', col(3));
control('col-severity', col(4));
control('col-status', col(5));
control('density', (d) => { table.dataset.density = d; });
control('striped', (on) => table.classList.toggle('grid-demo--striped', on));
control('borders', (b) => { table.dataset.borders = b; });
control('size', (n) => { table.style.fontSize = n + 'px'; });
const css = document.createElement('style');
css.textContent = `
  .grid-demo { width: 100%; border-collapse: collapse; }
  .grid-demo th { text-align: left; }
  .grid-demo td, .grid-demo th { padding: 6px 10px; }
  .grid-demo[data-density=compact] td, .grid-demo[data-density=compact] th { padding: 2px 8px; }
  .grid-demo[data-density=comfy] td, .grid-demo[data-density=comfy] th { padding: 12px 14px; }
  .grid-demo[data-borders=rows] tr { border-bottom: 1px solid #94a3b855; }
  .grid-demo[data-borders=all] td, .grid-demo[data-borders=all] th { border: 1px solid #94a3b855; }
  .grid-demo--striped tbody tr:nth-child(even) { background: #94a3b81a; }
  .grid-demo--hover tbody tr:hover { background: #2563eb1a; cursor: pointer; }
  .grid-demo tr.is-selected { background: #2563eb33; }`;
document.head.append(css);
:::

The same groups work on a page-state panel. Its strip then shows only what you changed — scroll
past this panel after changing something:

:::controls{state=big cols=2}
- group: The complaint
  controls:
    - type: segmented
      label: Channel
      name: channel
      options: [{ label: E-mail, value: email }, { label: Phone, value: phone }]
    - type: select
      label: Severity
      name: severity
      options: [{ label: Minor, value: minor }, { label: Major, value: major }]
    - type: checkbox
      label: VIP customer
      name: vip
- group: The handling
  controls:
    - type: radio
      label: Owner
      name: owner
      options: [{ label: Agent, value: agent }, { label: Team lead, value: lead }]
    - type: checkbox
      label: Customer confirmed
      name: confirmed
    - type: number
      label: Reminders sent
      name: reminders
      value: 0
      when: not confirmed
:::

:::when{big.channel=email}
**E-mail** — answered within 24 hours.
:::

:::when{big.channel=phone}
**Phone** — the ticket is created during the call.
:::

:::when{big.severity=major}
**Major** — the team lead is notified the same day.
:::

:::when{big.owner=lead}
**Team lead** owns it — the agent stays in copy.
:::

:::when{big.confirmed}
**Confirmed** — close the ticket.
:::

:::when{big.confirmed=false}
**Not confirmed yet** — wait for the customer, or send a reminder.
:::

:::when{if="big.severity = major and (big.channel = phone or big.vip)"}
**Major, and by phone or from a VIP** — the account manager calls back within the hour.
:::

:::when{if="big.reminders >= 2"}
**Two reminders and no answer** — close the ticket "without confirmation". (Tick *Customer
confirmed* and this goes away: *Reminders sent* switches off, and an inactive control reads as
empty.)
:::

## Conditions

Two places take a condition: a **`:::when`** (show this content when…) and a control's **`when:`**
inside a panel (this control only makes sense when…). Both speak the same small language:

| Write | Means |
|---|---|
| `a and b`, `a or b`, `not a`, `( … )` | logic — `not` binds tightest, then `and`, then `or`; also `&&` `\|\|` `!` |
| `channel = phone`, `channel != phone` | equal / not equal (`==`, `<>` too) |
| `reminders >= 2` (`<` `<=` `>` `>=`) | numbers when both sides are numbers, text order otherwise |
| `severity in (major, critical)` · `not in` | one of a list |
| `customer like 'Nov%'` · `not like` | a pattern: `%` any run of characters, `_` exactly one |
| `prefix startswith 'VIP'` · `endswith` · `contains` | text tests; `not startswith` etc. |
| `vip` · `not vip` | a bare name is a truth test: a ticked checkbox, any value that isn't empty, `0` or `false` |

Keywords in any case (`AND`, `startsWith`). Values are words (`phone`, `2`, `in-person`) or quoted
(`'In person'`). `like`, `startswith`, `endswith` and `contains` ignore case; `=` and `in` don't.

**In a `:::when`** a name is `state.control`, and the whole condition goes into `if="…"` (single
quotes inside it):

````markdown
:::when{if="big.severity = major and (big.channel = phone or big.vip)"}
:::when{big.channel=phone big.vip}     ← the short form: equalities, all of them true
````

**In a panel**, a control's `when:` names the panel's own controls, without a state:

````markdown
- type: number
  label: Every (s)
  when: auto                 ← only when Auto-refresh is ticked
  inactive: hide             ← hidden while off (default: disabled, greyed, in place)
- type: button
  label: Log selection
  when: mode in (single, multi)
````

- An **inactive** control stays where it is, greyed out, with a tooltip saying what it waits for
  ("Only when Auto-refresh"); `inactive: hide` takes it out instead. A group can have `when:` and
  `inactive:` too — they apply to every control in it, and a group whose controls are all hidden
  disappears.
- An inactive control **keeps its value** (turn it back on and it's still there) but **reads as
  empty** to every condition — so chains switch off together, and a `:::when` testing it doesn't
  fire. Its value doesn't count in the strip's summary either.
- Every name and every value is checked when the page is built: a misspelled control, an option a
  control doesn't have, `>` on a checkbox, a control that depends on itself — each shows as a red
  notice where the panel or the `:::when` would be.

Try it in the grid demo above: set *Mode* to *none* and *Preselect*, *Clear* and *Log* grey out;
tick *Auto-refresh* and *Every (s)* appears.

## Choosing a layout

**One row** — no groups — is right for up to four or five controls. The reader takes in
the whole panel at a glance, and in a page-state panel the strip lists every value.

**Groups** start paying off around eight controls, or as soon as some of them belong together:
everything about the data, everything about selection, everything about looks. Name a group after
what its controls change, not after their type — "Selection", not "Checkboxes".

**`collapsed: true`** is for the knobs most readers never touch. The group's title stays visible,
so whoever needs it knows where to look, and the panel's first look stays short.

**`cols`** is rarely needed. Without it the groups fill the width at about 26rem each; set it when
a panel has groups of very different heights and you want them in a fixed order, two by two.

**`actions:`** is for what you *do* rather than *set*: Refresh, Run, Reset, Log. Put the buttons
there and they're always in the same place — the bottom right of the panel — instead of wherever
the row happened to wrap. A checkbox that belongs to an action (Auto-refresh) can sit with it.

**`wide: true`** is for a text field that takes a sentence (a filter, a template), or for a
segmented control with many options — anything that would be cramped next to its label.

In a page-state panel's strip, a grouped panel (or any panel with more than four controls) lists
only the values that differ from their declared `value` — "Severity: Major · Owner: Team lead" —
and says "Defaults" when nothing has changed. The whole panel is one click away in the strip's
popover, drawn with the same groups.
