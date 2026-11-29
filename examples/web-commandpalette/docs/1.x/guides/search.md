---
title: Search
description: Scoped context search and global search through one searchCallback — debounced, aborted when superseded, grouped results.
keywords: [search, contexts, searchCallback, debounce, abort, AbortSignal]
uses: "@keenmate/web-commandpalette"
version: "1.0.0-rc03"
cdn:
  script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"
---

# Search

`contexts` are the `:` side of the palette: `:products` (or its alias `:p`) locks the input to a
scope. One `searchCallback({ scope, term, signal })` serves both scoped and global search:

- `scope` is `'global'` or `{ contextId }`.
- It is called only for a **non-empty** term — an empty scoped query shows "Type to search"
  without a request.
- Calls wait `search-debounce` ms after the last keystroke; a newer query **aborts** the
  in-flight one through `signal`, and a late answer is dropped.

## Against a real server

This demo's `searchCallback` fetches
[`products.json`](/web-commandpalette/1.x/_assets/data/products.json),
[`users.json`](/web-commandpalette/1.x/_assets/data/users.json) and
[`orders.json`](/web-commandpalette/1.x/_assets/data/orders.json) from the docs server, passing
`signal` to `fetch`. Global results carry a `group`, so they render under headings. Every provider
call shows up in the log. Raise the latency and type quickly to watch the aborts.

:::demo
<web-command-palette search-debounce="150"></web-command-palette>
<button type="button" class="kd-btn kd-btn--primary" data-open=":products ">:products (empty → no call)</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open=":users a">:users a</button>
<button type="button" class="kd-btn kd-btn--secondary" data-open="mac">“mac” (global)</button>
<label style="margin-inline-start: 1.6rem">latency
  <select data-latency>
    <option value="0">0 ms</option>
    <option value="300" selected>300 ms</option>
    <option value="1200">1200 ms</option>
  </select>
</label>
:::
:::run
const lines = [];
const log = (line) => { lines.unshift(`${new Date().toISOString().slice(11, 23)}  ${line}`); out(lines.slice(0, 12).join('\n')); };
const latency = el.parentElement.querySelector('[data-latency]');
const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason); }, { once: true });
});

const has = (text, q) => String(text).toLowerCase().includes(q);
const tone = { Active: 'success', 'In Stock': 'success', Delivered: 'success', New: 'info', Shipped: 'info', Popular: 'info',
  Premium: 'primary', Pro: 'primary', Processing: 'warning', Limited: 'warning', Inactive: 'warning', Pending: 'warning', Cancelled: 'danger' };
const badge = (status) => ({ badge: status, badgeVariant: tone[status] });
const hit = {
  products: (p) => ({ id: `product-${p.id}`, title: p.name, subtitle: `SKU: ${p.sku} • ${p.price}`, icon: p.icon, ...badge(p.status) }),
  users: (u) => ({ id: `user-${u.id}`, title: u.name, subtitle: `${u.email} • ${u.role}`, icon: '👤', ...badge(u.status) }),
  orders: (o) => ({ id: `order-${o.id}`, title: `Order #${o.id}`, subtitle: `${o.customer} • ${o.total}`, icon: '🧾', ...badge(o.status) }),
};
const groups = { products: 'Products', users: 'Users', orders: 'Orders' };
const fields = { products: ['name', 'sku'], users: ['name', 'email'], orders: ['customer', 'id'] };

async function find(kind, q, signal) {
  const rows = await fetch(`/web-commandpalette/1.x/_assets/data/${kind}.json`, { signal }).then((r) => r.json());
  return rows.filter((row) => fields[kind].some((f) => has(row[f], q))).map(hit[kind]);
}

el.contexts = [
  { id: 'products', trigger: ':products', aliases: [':p', ':prod'], text: 'Products', description: 'By name or SKU', icon: '📦' },
  { id: 'users', trigger: ':users', aliases: [':u'], text: 'Users', description: 'By name or email', icon: '👤' },
  { id: 'orders', trigger: ':orders', aliases: [':o'], text: 'Orders', description: 'By number or customer', icon: '🧾' },
];

el.searchCallback = async ({ scope, term, signal }) => {
  const where = scope === 'global' ? 'global' : scope.contextId;
  log(`call   ${where} "${term}"`);
  try {
    await wait(Number(latency.value), signal);
    const q = term.toLowerCase();
    const results = scope === 'global'
      ? (await Promise.all(Object.keys(groups).map(async (k) => (await find(k, q, signal)).slice(0, 3).map((r) => ({ ...r, group: groups[k] }))))).flat()
      : await find(scope.contextId, q, signal);
    log(`answer ${where} "${term}" → ${results.length}`);
    return results;
  } catch (err) {
    if (signal.aborted) log(`abort  ${where} "${term}"`);
    throw err;
  }
};

el.parentElement.querySelectorAll('[data-open]').forEach((b) =>
  b.addEventListener('click', () => el.controller.openWith(b.dataset.open)));

el.addEventListener('result-select', (e) => log(`select ${e.detail.result.id}`));
log('ready — open the palette and search');
:::

Global search also shows matching **commands and contexts first**, instantly and without calling
the provider; the server results are appended under them.

## A context with its own provider

A context can carry its own `searchCallback`, which wins over the element's for that scope — handy
when one scope talks to a different API:

:::code{lang=js}
palette.contexts = [
  { id: 'docs', trigger: ':docs', text: 'Docs',
    searchCallback: ({ term, signal }) => fetch(`/api/docs?q=${encodeURIComponent(term)}`, { signal }).then((r) => r.json()) },
];
:::

## The result shape

| Field | Shown as |
|---|---|
| `id` | identity (required) |
| `title`, `subtitle` | the two text lines; the matching part of `title` is highlighted |
| `icon` | markup, an `icons` map name, or a core built-in icon name |
| `badge`, `badgeVariant` | a pill on the right (`success`, `info`, `warning`, `danger`, `primary`) |
| `group` | a section heading; groups keep their first-appearance order |
| `href` | carried through to `result-select` — the host decides what to do |

The palette never navigates by itself: `result-select` gives you `{ result, scope }` and the
palette closes.

:::code{lang=js}
palette.addEventListener('result-select', (e) => {
  if (e.detail.result.href) location.href = e.detail.result.href;
});
:::
