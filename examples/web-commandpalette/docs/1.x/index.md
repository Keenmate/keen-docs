---
title: Overview
description: A framework-agnostic command palette web component — commands with multi-step wizards, scoped and global search, keyboard control.
keywords: [command palette, web component, keyboard, search]
uses: "@keenmate/web-commandpalette"
version: "1.0.0-rc03"
cdn:
  script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"
---

# Web Command Palette

`<web-command-palette>` holds the whole command-palette state machine — routing, wizards, search,
keyboard, focus and scroll-lock — and talks to its host only through **properties, events and
async callbacks**. Plain JS, Svelte, React, Blazor or Phoenix LiveView hosts stay thin adapters.

:::callout{type=info}
These pages run the **1.0.0-rc03** build shipped with the docs; npm has rc02, whose API differs
(the rc03 release notes list every rename).
:::

## Try it

Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd> anywhere on this page, or use the buttons. Type `/`
for commands; `/theme` asks one question before it runs. Every run lands in the log below.

:::demo
<web-command-palette></web-command-palette>
<button type="button" class="kd-btn kd-btn--primary" data-open="">Open (Ctrl/⌘+K)</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open="/">/ commands</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open="/theme ">/theme …</button>
:::
:::run
el.commands = [
  { id: 'reload', trigger: '/reload', text: 'Reload data', description: 'Runs at once', shortcut: 'g r', icon: '🔄' },
  { id: 'theme', trigger: '/theme', text: 'Switch theme', description: 'Asks one question', icon: '🎨',
    steps: [{ id: 'theme', options: [
      { text: 'Light', value: 'light', icon: '☀️' },
      { text: 'Dark', value: 'dark', icon: '🌑' },
    ] }] },
];

el.parentElement.querySelectorAll('[data-open]').forEach((b) =>
  b.addEventListener('click', () => el.controller.openWith(b.dataset.open)));

el.addEventListener('action', (e) => out({ action: e.detail.id, selections: e.detail.selections }));
:::

With the palette closed and nothing focused, <kbd>g</kbd> <kbd>r</kbd> runs `/reload` straight away.

## Install

:::code{lang=bash}
npm install @keenmate/web-commandpalette
:::

## The minimal setup

One element per page — it owns the global <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd> listener.
Give it `commands`, listen for `action`, and you have a working palette:

:::code{lang=html}
<web-command-palette></web-command-palette>

<script type="module">
  import '@keenmate/web-commandpalette';

  const palette = document.querySelector('web-command-palette');
  palette.commands = [
    { id: 'reload', trigger: '/reload', text: 'Reload data', shortcut: 'g r' },
    { id: 'go', trigger: '/go', text: 'Go to page',
      steps: [{ id: 'page', options: [{ text: 'Users', value: '/users' }, { text: 'Orders', value: '/orders' }] }] },
  ];

  // One `action` event per command: at once without steps, after the last answer with them.
  palette.addEventListener('action', (e) => {
    if (e.detail.id === 'reload') reload();
    if (e.detail.id === 'go') location.href = e.detail.selections[0].value;
  });
</script>
:::

## What the user types decides the mode

| You type | Mode | Data source |
|---|---|---|
| *(nothing)* | home: favorites, recent, commands, contexts | in memory |
| `/dep` | command list | in memory, filtered client-side |
| `/deploy ` | command wizard | step `options`, `getOptionsCallback` or `getStepOptionsCallback` |
| `:` | context list | in memory, filtered client-side |
| `:p ` | scoped search | **nothing until you type**, then `searchCallback({ scope: { contextId }, term })` |
| `mac` | global search | matching commands first, then `searchCallback({ scope: 'global', term })` |

Next: [commands and wizards](/web-commandpalette/1.x/guides/commands), then
[search](/web-commandpalette/1.x/guides/search).
