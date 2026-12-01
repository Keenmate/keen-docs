---
title: Who can do what
description: Six situations from the complaint process, each with its own switch — pick who acts, see what happens.
controls: local
---

# Who can do what

Each example below has its own switch: pick who acts and the example shows what happens. The
switches are independent — changing one doesn't touch the others, and none of them goes into the
link (this page has `controls: local` in its front matter).

## Reopening a closed complaint

:::controls{state=reopen}
- type: segmented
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

## Why reopening is restricted

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

Deadlines are counted in working days, Monday to Friday, excluding public holidays of the country the customer is in — not the country the agent is in. The service desk shows the computed date on the ticket; trust it rather than counting by hand.

## Issuing a refund

:::controls{state=refund}
- type: select
  label: Amount
  name: amount
  options: [{ label: Up to 50 EUR, value: small }, { label: 50–500 EUR, value: medium }, { label: Over 500 EUR, value: large }]
- type: segmented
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

The refund is booked against the ticket, not against the customer: a customer with three complaints
gets three separate refunds, each with its own reason. Finance reconciles them weekly; a refund
without a ticket number is returned to the agent who issued it.

If the customer asks for the refund in a different form — a voucher, a credit note, a discount on
the next order — that's allowed at the same limits, but it has to be written on the ticket in the
same words the customer will see. "We'll sort something out" is not a refund.

| Form | Allowed | Booked as |
|---|---|---|
| Money back | yes | refund |
| Voucher | yes | refund (voucher value) |
| Credit note | business customers only | refund |
| Discount on the next order | no | — |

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

The refund is booked against the ticket, not against the customer: a customer with three complaints
gets three separate refunds, each with its own reason. Finance reconciles them weekly; a refund
without a ticket number is returned to the agent who issued it.

If the customer asks for the refund in a different form — a voucher, a credit note, a discount on
the next order — that's allowed at the same limits, but it has to be written on the ticket in the
same words the customer will see. "We'll sort something out" is not a refund.

| Form | Allowed | Booked as |
|---|---|---|
| Money back | yes | refund |
| Voucher | yes | refund (voucher value) |
| Credit note | business customers only | refund |
| Discount on the next order | no | — |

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

## How refunds are reported

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

## Seeing the customer's history

:::controls{state=history}
- type: segmented
  label: Who looks
  name: who
  options: [{ label: Agent, value: agent }, { label: Team lead, value: lead }, { label: Auditor, value: auditor }]
:::

The history holds every past ticket, call note and refund of the customer.

:::when{history.who=agent}
An agent sees the history of the customer **on the ticket they are handling** — not a search
across customers. Notes older than two years are hidden.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

| What | Visible |
|---|---|
| Past tickets | yes |
| Call notes | yes |
| Refunds | yes |
| Notes older than two years | no |
| Who viewed the history | no |
:::

:::when{history.who=lead}
A team lead sees the full history of any customer of their team, including notes older than two
years, and who viewed it.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

| What | Visible |
|---|---|
| Past tickets | yes |
| Call notes | yes |
| Refunds | yes |
| Notes older than two years | yes |
| Who viewed the history | yes |
:::

:::when{history.who=auditor}
An auditor sees everything, read-only, and every view is logged with the reason they entered.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

| What | Visible |
|---|---|
| Past tickets | yes |
| Call notes | yes |
| Refunds | yes |
| Notes older than two years | yes |
| Who viewed the history | yes |
:::

## Keeping the history clean

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

## Escalating to legal

:::controls{state=legal}
- type: segmented
  label: Trigger
  name: trigger
  options: [{ label: Customer mentions a lawyer, value: lawyer }, { label: Regulator letter, value: regulator }, { label: Data breach, value: breach }]
- type: checkbox
  label: Customer is a business
  name: business
:::

Some complaints stop being complaints and become legal matters. The moment one of the triggers
below appears, the normal process pauses: no more promises, no refunds, no "we'll fix it".

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

:::when{legal.trigger=lawyer}
A customer who mentions a lawyer is not yet a legal case — but every word written from now on may be
read by one. The agent stops answering on substance and hands the ticket to the team lead the same
day.

```mermaid
sequenceDiagram
  participant C as Customer
  participant A as Agent
  participant L as Team lead
  participant Legal
  C->>A: "my lawyer will…"
  A->>C: acknowledges, nothing on substance
  A->>L: hands over (same day)
  L->>Legal: informs, with the full ticket
  Legal-->>L: advises within 2 working days
  L->>C: answers, as advised
```

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

| Step | Who | Deadline |
|---|---|---|
| Acknowledge, nothing on substance | agent | as the original severity |
| Hand over | agent | same day |
| Inform legal | team lead | 1 working day |
| Advice | legal | 2 working days |
| Answer the customer | team lead | 1 working day after the advice |
:::

:::when{legal.trigger=regulator}
A letter from a regulator goes to legal **directly** — not through the service desk, not through the
team lead. Whoever opens it scans it into the ticket and forwards the original the same hour.

```mermaid
flowchart TD
  R[Regulator letter arrives] --> S[Scan into the ticket]
  S --> F[Forward the original to legal]
  F --> L{Legal}
  L --> A[Answer to the regulator]
  L --> C[Instructions for the service desk]
  C --> T[Ticket continues, as instructed]
```

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

| Step | Who | Deadline |
|---|---|---|
| Scan and forward | whoever opens it | same hour |
| Answer the regulator | legal | as the letter says |
| Instructions for the desk | legal | 2 working days |
:::

:::when{legal.trigger=breach}
A suspected data breach is an incident first and a complaint second. The incident process starts
immediately; the complaint waits until the incident owner releases it.

```mermaid
flowchart LR
  C[Complaint mentions leaked data] --> I[Open an incident]
  I --> O[Incident owner]
  O --> N{Notifiable?}
  N -- yes --> DPA[Notify the authority within 72 hours]
  N -- no --> LOG[Record why not]
  DPA --> REL[Release the complaint]
  LOG --> REL
```

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

| Step | Who | Deadline |
|---|---|---|
| Open the incident | agent | immediately |
| Decide if notifiable | incident owner | 24 hours |
| Notify the authority | data protection officer | 72 hours from discovery |
| Release the complaint | incident owner | when the incident is contained |
:::

:::when{legal.business=true}
For a business customer, check the contract first: many have their own complaint and liability
clauses that override this process. The account manager knows where the contract is.
:::

## What legal needs from you

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

Deadlines are counted in working days, Monday to Friday, excluding public holidays of the country the customer is in — not the country the agent is in. The service desk shows the computed date on the ticket; trust it rather than counting by hand.

## Changing the severity

:::controls{state=severity}
- type: segmented
  label: Direction
  name: direction
  options: [{ label: Up, value: up }, { label: Down, value: down }]
- type: segmented
  label: Who changes it
  name: who
  options: [{ label: Agent, value: agent }, { label: Team lead, value: lead }]
:::

Severity is set at triage, but facts change: a "cosmetic" problem turns out to have cost the
customer money, or a "major" one turns out to be a misunderstanding.

:::when{severity.direction=up}
Raising the severity is always allowed and never needs approval. The new, shorter deadlines start
from the moment of the change — not from the original intake.

```mermaid
flowchart LR
  F[New facts] --> U[Raise severity] --> D[Shorter deadlines from now]
  U --> N[Team lead notified]
```

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.
:::

:::when{severity.direction=down severity.who=agent}
An agent can't lower the severity alone — lowering it lengthens the deadlines, which is exactly the
temptation the rule guards against. The agent proposes; the team lead decides.

```mermaid
sequenceDiagram
  participant A as Agent
  participant L as Team lead
  A->>L: propose lowering, with the reason
  L->>L: checks the facts
  L-->>A: approved or refused
```

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

| Step | Who | Deadline |
|---|---|---|
| Propose | agent | — |
| Decide | team lead | 1 working day |
| Deadlines recomputed | service desk (automatic) | on approval |
:::

:::when{severity.direction=down severity.who=lead}
A team lead can lower the severity directly. The reason goes on the ticket; the monthly report lists
every lowered severity, so an unexplained one will be asked about.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.
:::

## Severity in the monthly report

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

## Closing without an answer

:::controls{state=closing}
- type: select
  label: Reminders sent
  name: reminders
  options: [{ label: None yet, value: "0" }, { label: One, value: "1" }, { label: Two, value: "2" }]
- type: checkbox
  label: Customer is a VIP
  name: vip
:::

The customer stopped answering. The ticket can't stay open forever, but closing it too early is
the fastest way to a second, angrier complaint.

:::when{closing.reminders=0}
Send the first reminder: a short message restating what was done and asking for a yes or no. Not a
survey, not a newsletter — one question.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.
:::

:::when{closing.reminders=1}
Wait five working days after the first reminder, then send the second one. Say that the ticket will
be closed in five more working days without an answer, and how to reopen it.

```mermaid
flowchart LR
  R1[First reminder] -->|5 working days| R2[Second reminder]
  R2 -->|5 working days| CL[Close]
```

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.
:::

:::when{closing.reminders=2 closing.vip=false}
Two reminders, ten working days, no answer: close the ticket with the note "closed without
confirmation". The customer can still reopen it by replying — see *Reopening a closed complaint*
above.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.
:::

:::when{closing.reminders=2 closing.vip=true}
A VIP ticket is never closed without a call. The account manager calls once; if there's still no
answer, close it with the note "closed without confirmation, called on (date)".

| Step | Who | Deadline |
|---|---|---|
| Call | account manager | 2 working days |
| Close with the note | agent | after the call |
:::

## After the ticket is closed

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

The rule is deliberately strict. A softer version was tried for a quarter and the numbers were clear: when everyone could decide everything, the same complaint was decided twice, by two people, in two different ways, and the customer heard both answers. The strict version is slower by a few hours in the rare case and saves days in the common one.

If the situation you are in isn't covered by any of the options above, don't pick the closest one and hope. Write to the team lead with the ticket number and one sentence on what doesn't fit; the answer becomes a new option on this page.

Every step below is logged on the ticket with who did it and when. The log is what the monthly report reads, so a step done outside the ticket — a phone call nobody wrote down, an e-mail from a personal inbox — didn't happen as far as the report is concerned.

Deadlines are counted in working days, Monday to Friday, excluding public holidays of the country the customer is in — not the country the agent is in. The service desk shows the computed date on the ticket; trust it rather than counting by hand.

Most of the time nobody needs to think about this rule — the service desk applies it on its own and the ticket simply moves on. It matters in the cases that end up in front of a team lead: a customer who insists, an agent who is unsure, a deadline that has quietly passed. Those are the cases this section is written for.

