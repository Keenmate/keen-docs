---
title: Handling a complaint
description: What to do with a customer complaint — pick the situation, the page shows the steps, deadlines and owners that apply.
---

# Handling a complaint

Pick the situation below. The steps, the flow and the deadlines on this page follow your choice;
a link to this page keeps it (`?complaint.channel=phone`), so you can send a colleague exactly the
situation you mean.

:::controls{state=complaint}
- type: segmented
  label: Channel
  options:
    - { label: E-mail, value: email }
    - { label: Phone, value: phone }
    - { label: In person, value: in-person }
- type: select
  label: Severity
  options:
    - { label: Minor — inconvenience, value: minor }
    - { label: Major — money or data lost, value: major }
- type: checkbox
  label: VIP customer
  name: vip
:::

## 1. Take it in

Every complaint is logged in the service desk before anything else happens — a complaint that
isn't logged can't be tracked, escalated or reported on.

:::when{complaint.channel=email}
### By e-mail

The message arrives in `complaints@` and the service desk turns it into a ticket automatically.
Check that the ticket picked up the customer (by sender address) and attach anything the customer
sent as a link rather than a copy.

```mermaid
flowchart LR
  mail[E-mail arrives] --> ticket[Ticket created] --> check[Check the customer match] --> triage[Triage]
```
:::

:::when{complaint.channel=phone}
### By phone

You create the ticket yourself, **during the call**. Read the summary back to the customer before
you hang up and give them the ticket number.

```mermaid
flowchart LR
  call[Call] --> ticket[Create the ticket while talking] --> readback[Read the summary back] --> number[Give the ticket number] --> triage[Triage]
```
:::

:::when{complaint.channel=in-person}
### In person

Use the paper form at the desk, have the customer sign it, and create the ticket the same day —
scan the form into the ticket.

```mermaid
flowchart LR
  desk[At the desk] --> form[Paper form, signed] --> ticket[Ticket the same day] --> scan[Scan the form in] --> triage[Triage]
```
:::

## 2. Triage

Set the ticket's category and severity. Severity is about the customer's loss, not their tone: an
angry customer with a cosmetic problem is still *minor*; a calm one who was double-charged is *major*.

:::when{complaint.severity=minor}
A minor complaint stays with the first-line team. Assign it to yourself unless it needs a specialist.
:::

:::when{complaint.severity=major}
A major complaint goes to the **second-line queue** immediately, and the team lead is notified by
the service desk. Don't promise a refund or a fix — promise a call back within the deadline below.
:::

## 3. Deadlines

:::when{complaint.vip=false complaint.severity=minor}
| Step | Deadline | Owner |
|---|---|---|
| First reply | 2 working days | first line |
| Resolution | 10 working days | first line |
:::

:::when{complaint.vip=false complaint.severity=major}
| Step | Deadline | Owner |
|---|---|---|
| First reply | 4 hours | second line |
| Resolution | 3 working days | second line |
| Root-cause note | 5 working days | team lead |
:::

:::when{complaint.vip=true complaint.severity=minor}
| Step | Deadline | Owner |
|---|---|---|
| First reply | 4 hours | account manager |
| Resolution | 2 working days | first line |
:::

:::when{complaint.vip=true complaint.severity=major}
| Step | Deadline | Owner |
|---|---|---|
| First reply | 1 hour, by phone | account manager |
| Resolution | 1 working day | second line |
| Root-cause note | 2 working days | team lead |
| Follow-up call | after resolution | account manager |
:::

## 4. Escalation

The deadlines above are hard limits. When one is about to pass, escalate rather than let it slip.

:::when{complaint.vip=true}
For a VIP customer the **account manager** owns the relationship from the first reply on: keep
them in copy on every message, and let them make the follow-up call.
:::

:::when{complaint.severity=major}
```mermaid
flowchart TD
  due[Deadline in 1 hour] --> lead[Team lead]
  lead -->|can't resolve today| head[Head of service]
  head --> customer[Call the customer with a new date]
```
:::

:::when{complaint.severity=minor}
Escalate to your team lead when the resolution deadline is two days away and you're still waiting
on someone else.
:::

## 5. Close

Close the ticket only after the customer confirmed the resolution — or after two reminders with
no answer, five working days apart. Note what fixed it; the monthly report groups complaints by
the fix, not by the complaint.

:::when{complaint.channel=phone}
Confirmation by phone counts: note the date and time of the call in the ticket.
:::

:::when{complaint.channel=in-person}
If the customer confirmed in person, a note in the ticket is enough — no second signature.
:::
