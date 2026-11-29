---
title: Labels & i18n
description: Every visible string comes from labels — per instance, page-wide through window.components.locale, or a translateCallback.
keywords: [labels, i18n, localization, translate, locale]
uses: "@keenmate/web-commandpalette"
version: "1.0.0-rc03"
cdn:
  script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"
---

# Labels & i18n

Every visible and announced string goes through `labels`. The map is **partial**: unset keys fall
back to the page-wide dictionary, then English. Keys are flat `<elementType>.<name>` —
`placeholders.idle`, `messages.noResults`, `labels.pageOf`, … — one per place a text is shown.

Dynamic labels read their spot's context with dotted placeholders: `{ctx.name}`, `{ctx.page}`,
`{ctx.total}`, `{ctx.count}`. Numbers are formatted for the resolved `locale`.

## Switching the instance labels

The *Numbers* context returns 12,345 rows, so the page footer shows a formatted count: `12,345`
in English, `12 345` in Czech. Switching while the palette is open re-renders it in place.

:::demo
<web-command-palette></web-command-palette>
<button type="button" class="kd-btn kd-btn--primary" data-open=":n 1">Open the Numbers context</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open="">Open (home)</button>
<label style="margin-inline-start: 1.6rem">labels
  <select data-lang>
    <option value="en" selected>English (default)</option>
    <option value="cs">Čeština</option>
  </select>
</label>
:::
:::run
const CS = {
  'placeholders.idle': 'Napište / pro příkazy, : pro hledání, nebo cokoli…',
  'messages.noResults': 'Nic nenalezeno',
  'messages.searching': 'Hledám…',
  'labels.scopeSearchingIn': 'Hledání v: {ctx.name}',
  'messages.typeToSearch': 'Začněte psát pro hledání v: {ctx.name}',
  'headers.commands': 'Příkazy', 'headers.search': 'Hledání',
  'labels.scopeCommands': 'Příkazy', 'labels.scopeContexts': 'Oblasti hledání',
  'labels.navigate': 'Pohyb', 'labels.select': 'Vybrat', 'labels.back': 'Zpět', 'labels.close': 'Zavřít', 'labels.pages': 'Stránky',
  'labels.pageOf': 'Strana {ctx.page} z {ctx.total} · Výsledky: {ctx.count}',
};

el.commands = [{ id: 'home', trigger: '/home', text: 'Go home', icon: '🏠' }];
el.contexts = [
  { id: 'numbers', trigger: ':numbers', aliases: [':n'], text: 'Numbers', description: '12,345 rows', icon: '🔢',
    searchCallback: () => Array.from({ length: 12345 }, (_, i) => ({ id: `n${i}`, title: `Row ${i + 1}` })) },
];

el.parentElement.querySelector('[data-lang]').addEventListener('change', (e) => {
  el.labels = e.target.value === 'cs' ? CS : {};
  el.locale = e.target.value === 'cs' ? 'cs' : null;
});
el.parentElement.querySelectorAll('[data-open]').forEach((b) =>
  b.addEventListener('click', () => el.controller.openWith(b.dataset.open)));
:::

## Where a string comes from

1. the instance `labels` (property, or a JSON `labels` attribute);
2. the element's own `translateCallback`;
3. the page-wide `window.components.locale` — a flat dictionary of full keys
   (`web-command-palette.messages.noResults`), or its `translateCallback` for i18next / ICU;
4. English.

:::code{lang=js}
// One dictionary for every Keenmate component on the page.
window.components.locale = {
  locale: 'cs',
  labels: {
    'web-command-palette.labels.pageOf': 'Strana {ctx.page} z {ctx.total} · Výsledky: {ctx.count}',
    'web-command-palette.messages.noResults': 'Nic nenalezeno',
  },
};
:::

Assigning `window.components.locale` re-renders an open palette in place.

:::code{lang=html}
<!-- Instance labels as an attribute -->
<web-command-palette labels='{"placeholders.idle":"Hledat…"}'></web-command-palette>
:::
