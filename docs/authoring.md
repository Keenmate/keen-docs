# Authoring — the markdown vocabulary

What a page author writes. A page is **YAML front matter + a markdown superset**: GitHub-flavoured
markdown (MDEx/comrak, raw HTML allowed) plus `:::` block directives. The engine is
[`../keen-markdown`](../../keen-markdown) (`KeenMarkdown.render/2`); keen-docs adds the live-demo
vocabulary on top. The exercise-everything sample is
[`priv/content/form-integration.md`](../priv/content/form-integration.md) — `make poc` renders it to
`build/poc.html`.

Related: [demos.md](./demos.md) (the live half in depth) · [content-repos.md](./content-repos.md)
(where pages live and how they are published) · [markup-contract.md](./markup-contract.md) (the
classes the output uses).

## Front matter

```yaml
---
title: Commands & wizards          # required by the publish validator; the page <h1> / <title>
description: One-line summary.     # page lead, <meta description>, og:description
keywords: [commands, wizard]       # search
image: /set/_assets/social.png     # og:image (optional)
uses: "@keenmate/web-commandpalette"   # the component this page documents (see demos.md)
version: "1.0.0-rc03"
cdn:
  script: "dist/web-commandpalette.js" # a path in the package, or "/…" for a same-origin build
  style: "dist/style.css"
apps: { org-browser: /apps/org-browser.js }   # island bundles (rare)
---
```

Only `title` is required. Unknown keys are kept in the page meta and ignored by the renderer.

## Directives

A directive opens with `:::name{attrs}` on its own line and closes with `:::`. Attributes are
`key=value` or `key="value with spaces"`. Directives nest; the parser is code-fence-aware, so
`:::` inside a ```` ``` ```` fence is just text.

**Raw-body** directives (`code`, `demo`, `run`, `controls`) capture their body verbatim — no
markdown processing — and count `:::` depth, so a balanced `:::demo … :::` can be shown *inside* a
`:::code` block (docs about docs).

### Layout and blocks — generic (keen-markdown)

| Directive | Attributes | Renders |
|---|---|---|
| `:::columns` | `cols="80/20"` (ratios → CSS grid `fr`) | a grid; each child `:::col` is a column |
| `:::col` | `title`, `accent` | a labelled column, no chrome |
| `:::showcase` | `title`, `subtitle`, `cols` | a preset over `:::columns` with positional accent colours |
| `:::card` | `title` | a boxed block |
| `:::callout` | `type=info\|warning\|danger`, `title` | an admonition |
| `:::code` | `lang` (or `language`), raw body | a server-highlighted code block (lumis) |
| ```` ```mermaid ```` | — | a mermaid diagram |

Layout is generic and **decoupled from demos**: a column is never "the demo column"; liveness is
only ever an explicit `:::demo`. A plain ```` ```lang ```` fence still renders as highlighted code;
the old fence role flags (`demo` / `run` / `example`) were retired.

### Live demos — keen-docs ([demos.md](./demos.md))

| Directive | Body | Does |
|---|---|---|
| `:::demo{lang=html}` | raw markup | mounts it for real and shows its highlighted source under a "source" toggle |
| `:::run` | raw JS | behaviour for the **preceding** demo; `el` = the demo's first element, `out(v)` = print to its pane, `control(name, fn)` = read its controls |
| `:::controls` | raw YAML list | a themed control bar drawn inside the preceding demo |

### Page state — keen-docs ([page-state.md](./page-state.md))

| Directive | Body | Does |
|---|---|---|
| `:::controls{state=name}` | raw YAML list | a named state for the whole page — the reader picks the situation |
| `:::controls{state=name local}` | raw YAML list | a local state: one example's knobs, framed with its `:::when`s, not in the URL (front matter `controls: local` makes it the page default; `page` overrides) |
| `:::when{if="…"}` / `:::when{name.control=value …}` | markdown | shown only while the condition holds (`and` `or` `not` `in` `like` `<` …, or the short form's ANDed equalities); every branch is rendered, captioned |

### Islands — keen-docs (rare)

`:::app{name="org-browser" component="tree"}` with child `:::props` (a JSON fence) and
`:::placeholder` mounts a keen-phoenix-svelte island. Attributes: `name` (required), `id`,
`component`, `class`, `tag`, `eager`, `src`. Use only for genuinely app-like demos; most demos are
markup + a web component ([demos.md](./demos.md)).

## Links and assets

- Pages link each other by site path: `/web-commandpalette/1.x/guides/search`.
- Bundle assets are served at `/:set/_assets/<path>` (doc-set-wide) and
  `/:set/:variant/_assets/<path>` (per version) — e.g. `/web-commandpalette/1.x/_assets/data/users.json`.
  Relative `assets/…` links are **not** resolved yet (open item).
- Images: plain markdown `![alt](/set/_assets/logo.svg)`.

## Rules the renderer keeps

- **Deterministic**: the same document renders to the same bytes (demo ids come from a per-render
  counter). Ingest dedups by content hash, so never emit timestamps or random ids.
- **Server-side highlighting only** — no client-side re-highlighting.
- A mistake renders **visibly** (a red `kd-demo-orphan` box saying why) instead of vanishing: a
  stray `:::run`, a stray or malformed `:::controls`, a `:::when` naming an unknown state, control or value.
- New block types are **extensions**, not renderer edits: generic ones go to keen-markdown,
  docs-specific ones to `lib/keen_docs/extensions/`. Register in `config :keen_markdown, :extensions`.
