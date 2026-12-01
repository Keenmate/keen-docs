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

:::when{num.reminders=2}
````

`:::when` compares values as text, so a number matches one exact value — there are no ranges (no
`>`, no `<`) on purpose. Type 0, 1 or 2:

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

:::when{num.reminders=2}
**2** — close the ticket "without confirmation".
:::

Any other number shows none of the three: nothing above matches it.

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

Conditions in one `:::when` are ANDed. Write one block per case that matters, not per combination.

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
