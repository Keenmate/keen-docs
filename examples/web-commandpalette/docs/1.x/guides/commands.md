---
title: Commands & wizards
description: Instant commands, multi-step wizards with fixed, loaded-once and live-searched steps, and the action event.
keywords: [commands, wizard, steps, action, shortcut]
uses: "@keenmate/web-commandpalette"
version: "1.0.0-rc03"
cdn:
  script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"
---

# Commands & wizards

A command is a core action item: `id`, `trigger` (`/deploy`), `text`, and optionally `aliases`,
`shortcut` (`'g d'`), `icon` and `steps`. Without steps it runs at once; with steps the palette
walks the user through them and fires **one** `action` event after the last answer.

## A wizard with three kinds of step

`/deploy` asks for an environment from **fixed options**, then a branch from a **live** step: its
options come from `getStepOptionsCallback` on every keystroke, here filtered from
[`branches.json`](/web-commandpalette/1.x/_assets/data/branches.json) fetched from the docs
server. `isFreeTextAllowed` accepts a branch that isn't in the list. `/assign` loads its users
**once** from [`users.json`](/web-commandpalette/1.x/_assets/data/users.json).

:::demo
<web-command-palette></web-command-palette>
<button type="button" class="kd-btn kd-btn--primary" data-open="/deploy ">/deploy …</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open="/assign ">/assign …</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open="/">all commands</button>
:::
:::run
const data = (name) => fetch(`/web-commandpalette/1.x/_assets/data/${name}.json`).then((r) => r.json());

el.commands = [
  { id: 'deploy', trigger: '/deploy', aliases: ['/d'], shortcut: 'g d', icon: '🚀',
    text: 'Deploy to environment', description: 'Fixed options, then a live step',
    steps: [
      { id: 'environment', prompt: ' to ', placeholder: 'Select environment…', options: [
        { id: 'prod', text: 'Production', description: 'Live servers', icon: '🔴', value: 'production' },
        { id: 'staging', text: 'Staging', description: 'Pre-production', icon: '🟡', value: 'staging' },
        { id: 'dev', text: 'Development', description: 'Dev servers', icon: '🟢', value: 'development' },
      ] },
      { id: 'branch', prompt: ' branch ', placeholder: 'Select or type a branch…', isFreeTextAllowed: true, isLiveSearch: true },
    ] },
  { id: 'assign', trigger: '/assign', aliases: ['/a'], shortcut: 'g a', icon: '👤',
    text: 'Assign to user', description: 'Options loaded once',
    steps: [{ id: 'user', prompt: ' to ', placeholder: 'Select user…' }] },
  { id: 'reload', trigger: '/reload', shortcut: 'g r', icon: '🔄', text: 'Reload data', description: 'Instant command (no steps)' },
];

el.getStepOptionsCallback = async ({ commandId, stepId, term, signal }) => {
  if (commandId === 'deploy' && stepId === 'branch') {
    const branches = await fetch('/web-commandpalette/1.x/_assets/data/branches.json', { signal }).then((r) => r.json());
    return branches.filter((b) => b.includes(term.toLowerCase())).map((b) => ({ id: b, text: b, icon: '🌿', value: b }));
  }
  if (commandId === 'assign' && stepId === 'user') {
    return (await data('users')).map((u) => ({ id: `u-${u.id}`, text: u.name, description: u.email, icon: '👤', value: u.id }));
  }
  return [];
};

el.parentElement.querySelectorAll('[data-open]').forEach((b) =>
  b.addEventListener('click', () => el.controller.openWith(b.dataset.open)));

el.addEventListener('action', (e) => out({ action: e.detail.id, selections: e.detail.selections }));
:::

Keys inside a wizard: <kbd>Tab</kbd> accepts the current step, <kbd>Shift</kbd>+<kbd>Tab</kbd> steps
back, <kbd>Esc</kbd> (or <kbd>⌫</kbd> at the locked prefix) goes back a step.

## Step options: where they come from

| Step has | Options come from | Called |
|---|---|---|
| `options: [...]` | the step itself | never |
| `getOptionsCallback` | the step's own callback — a reusable picker | once per run (live: per keystroke) |
| neither | `getStepOptionsCallback({ commandId, stepId, term, selections, signal })` | once per run (live: per keystroke) |

`isLiveSearch: true` turns "once" into "per keystroke", debounced, with the previous call aborted
through `signal`.

## Running a command

The `action` event's `detail.id` is the command id and `detail.selections` the wizard's answers
(empty for an instant command). A command can also carry its own `onClick`:

:::code{lang=js}
palette.addEventListener('action', (e) => {
  if (e.detail.id === 'deploy') deploy(e.detail.selections);
});

// `false` (or a Promise of it) cancels: no onClick, no event, the palette stays open.
palette.beforeActionCallback = async ({ item }) => (item.isDanger ? confirm(`Run ${item.text}?`) : undefined);
:::

## Hide or disable per user

:::code{lang=js}
palette.commands = [
  { id: 'admin', trigger: '/admin', text: 'Admin', getIsVisibleCallback: () => user.isAdmin },
  { id: 'publish', trigger: '/publish', text: 'Publish', getIsDisabledCallback: () => !doc.isDirty },
];
:::
