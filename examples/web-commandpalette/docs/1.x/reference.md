---
title: Events & attributes
description: The events, attributes, controller methods and keyboard model of web-command-palette.
keywords: [events, attributes, controller, keyboard, reference, api]
---

# Events & attributes

## Events

All bubble and are **not** composed. Each has a camelCase twin property
(`el.onAction = (detail) => …`), called with the same detail first; then the DOM event fires.

| Event | Twin | `detail` | When |
|---|---|---|---|
| `open` / `close` | `onOpen` / `onClose` | context only | Opened / closed (`close` also follows every command and selection). |
| `result-select` | `onResultSelect` | `{ result, scope }` | A search result was chosen. Veto with `beforeResultSelectCallback`. |
| `action` | `onAction` | `{ id, item, selections, sourceEvent, triggerElement, … }` | A command ran — at once (no steps, `selections: []`) or after the wizard's last answer. |
| `ready` | `onReady` | context only | First build done, once per element lifetime. |

Running a command follows the shared order: `beforeActionCallback(detail)` (`false` cancels) →
the command's `onClick(detail)` → `onAction` → the `action` event. The palette **closes itself**
afterwards; the host performs the effect.

## Attributes

| Attribute | Default | Does |
|---|---|---|
| `open` | — | Reflected while open; set / remove it to open / close. |
| `open-key` | `k` | Ctrl/⌘ + this key toggles; empty disables the global hotkey. |
| `display` | `inline` | Wizard display: `inline` or `tokens`. |
| `size` | — | `sm`, `lg`, `xl` width / height preset. |
| `page-size` | `8` | Search results per page. |
| `search-debounce` | `150` | ms before a provider call. |
| `search-behavior` | `normalized` | `normalized` (ignores case + diacritics), `case-insensitive`, `exact`. |
| `search-match` | `contains` | `contains`, `equals`, `starts-with`, `word-starts-with`, `ends-with`, `word-ends-with`, `regex`. |
| `presentation` | `auto` | `auto` (fullscreen sheet on phones), `floating`, `fullscreen`. |
| `labels` | — | JSON map of UI strings. |
| `locale` | page / browser | BCP-47 locale for numbers in labels. |
| `usage-storage` | `local` | Favorites + recents on (`local`) or off (`none`). |
| `storage-key` | `web-commandpalette:usage` | Key of the persisted favorites / recents. |
| `max-favorite-count` / `max-recent-count` | `3` | Rows each home section shows; `0` hides it. |
| `show-feedback` / `feedback-duration` | `true` / `1500` | The one-line "Done" summary after a command. |
| `custom-styles` | — | Extra CSS for the shadow root. |

Objects and functions — `commands`, `contexts`, `searchCallback`, `getStepOptionsCallback`,
`beforeActionCallback`, … — are **properties only**.

## Controller

`el.controller` is the frozen public facade, also carried in every callback ctx and event detail:
`open()`, `close()`, `toggle()`, `openWith(term)` (open already filled in — `':products '`,
`'/deploy '`).

## Keyboard

| Keys | Where | Does |
|---|---|---|
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd> | anywhere | open / close (`open-key`) |
| <kbd>g</kbd> then a letter | not typing, palette closed | run the command with that `shortcut` |
| <kbd>↑</kbd><kbd>↓</kbd> <kbd>PgUp</kbd><kbd>PgDn</kbd> <kbd>Home</kbd><kbd>End</kbd> | list | move — never waits on a provider |
| <kbd>←</kbd><kbd>→</kbd> | search, caret at the edge | previous / next page |
| <kbd>Enter</kbd> | list | select |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | wizard | accept this step / step back |
| <kbd>Esc</kbd> | anywhere open | step back, then close |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>D</kbd> / <kbd>F</kbd> / <kbd>R</kbd> | palette open | star the active row / all favorites / all recent |
