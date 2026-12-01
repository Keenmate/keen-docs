---
title: Who can do what
description: Three situations from the complaint process, each with its own switch — pick who acts, see what happens.
controls: local
---

# Who can do what

Each example below has its own switch: pick who acts and the example shows what happens. The
switches are independent — changing one doesn't touch the others, and none of them goes into the
link (this page has `controls: local` in its front matter).

## Reopening a closed complaint

:::controls{state=reopen}
- type: radio
  label: Who asks
  name: who
  options: [{ label: Customer, value: customer }, { label: Agent, value: agent }, { label: Team lead, value: lead }]
- type: checkbox
  label: Closed more than 30 days ago
  name: old
:::

A closed complaint stays closed unless someone with the right to reopen it says so. What happens
depends on who asks and how long ago it was closed.

:::when{reopen.who=customer}
The customer can't reopen a complaint themselves. Their reply to the closing e-mail lands in the
service desk as a **new ticket linked to the old one**; an agent decides.

```mermaid
sequenceDiagram
  participant C as Customer
  participant SD as Service desk
  participant A as Agent
  C->>SD: replies to the closing e-mail
  SD->>SD: new ticket, linked to the closed one
  SD->>A: assigned (same agent if available)
  A->>C: acknowledges within the original deadline
```

| Step | Who | Deadline |
|---|---|---|
| New linked ticket | service desk (automatic) | immediately |
| Acknowledge | agent | as the original severity |
| Decide: reopen or answer | agent | 1 working day |
:::

:::when{reopen.who=agent reopen.old=false}
An agent can reopen a complaint closed in the last 30 days. The original deadlines restart from
the moment it is reopened; the reopen reason is mandatory.

```mermaid
sequenceDiagram
  participant A as Agent
  participant SD as Service desk
  participant L as Team lead
  A->>SD: reopen, with a reason
  SD->>SD: deadlines restart
  SD-->>L: notified (no action needed)
```

| Step | Who | Deadline |
|---|---|---|
| Reopen with a reason | agent | — |
| Deadlines restart | service desk (automatic) | from the reopen |
| Lead informed | service desk (automatic) | immediately |
:::

:::when{reopen.who=agent reopen.old=true}
After 30 days an agent can't reopen — they **ask the team lead**, who decides within a working
day. Until then the customer gets an acknowledgement, not an answer.

```mermaid
sequenceDiagram
  participant A as Agent
  participant L as Team lead
  participant C as Customer
  A->>L: request to reopen (reason + new facts)
  L->>L: decides within 1 working day
  L-->>A: reopened, or a written refusal
  A->>C: tells the customer the decision
```

| Step | Who | Deadline |
|---|---|---|
| Request | agent | — |
| Decide | team lead | 1 working day |
| Tell the customer | agent | same day as the decision |
:::

:::when{reopen.who=lead}
A team lead can reopen any complaint, any age. The reopen is logged with the lead as the owner
until they hand it back to an agent.

| Step | Who | Deadline |
|---|---|---|
| Reopen | team lead | — |
| Hand over to an agent | team lead | 1 working day |
:::

## Issuing a refund

:::controls{state=refund}
- type: select
  label: Amount
  name: amount
  options: [{ label: Up to 50 EUR, value: small }, { label: 50–500 EUR, value: medium }, { label: Over 500 EUR, value: large }]
- type: radio
  label: Who issues it
  name: who
  options: [{ label: Agent, value: agent }, { label: Team lead, value: lead }]
:::

Refunds follow the amount, not the severity: a small refund on a major complaint is still a small
refund.

:::when{refund.amount=small}
Anyone handling the complaint can refund up to 50 EUR straight from the ticket. No approval; the
refund shows in the weekly report.

```mermaid
flowchart LR
  T[Ticket] --> R[Refund from the ticket] --> P[Paid next working day]
```
:::

:::when{refund.amount=medium refund.who=agent}
An agent proposes, the team lead approves. The customer hears nothing about the refund until it is
approved — promising it early is the most common mistake.

```mermaid
flowchart LR
  A[Agent proposes] --> L{Team lead}
  L -- approves --> P[Paid within 3 working days]
  L -- refuses --> W[Written reason to the agent]
```

| Step | Who | Deadline |
|---|---|---|
| Propose | agent | — |
| Approve or refuse | team lead | 1 working day |
| Pay | finance | 3 working days |
:::

:::when{refund.amount=medium refund.who=lead}
A team lead issues refunds up to 500 EUR directly; finance pays within 3 working days.
:::

:::when{refund.amount=large}
Over 500 EUR always goes to the **head of service**, whoever proposes it. Attach the root-cause note:
a large refund without one is sent back.

```mermaid
flowchart LR
  P[Proposal + root-cause note] --> H{Head of service}
  H -- approves --> F[Finance pays within 5 working days]
  H -- needs more --> P
```

| Step | Who | Deadline |
|---|---|---|
| Proposal with root-cause note | agent or team lead | — |
| Decide | head of service | 2 working days |
| Pay | finance | 5 working days |
:::

## Seeing the customer's history

:::controls{state=history}
- type: radio
  label: Who looks
  name: who
  options: [{ label: Agent, value: agent }, { label: Team lead, value: lead }, { label: Auditor, value: auditor }]
:::

The history holds every past ticket, call note and refund of the customer.

:::when{history.who=agent}
An agent sees the history of the customer **on the ticket they are handling** — not a search
across customers. Notes older than two years are hidden.
:::

:::when{history.who=lead}
A team lead sees the full history of any customer of their team, including notes older than two
years, and who viewed it.
:::

:::when{history.who=auditor}
An auditor sees everything, read-only, and every view is logged with the reason they entered.
:::
