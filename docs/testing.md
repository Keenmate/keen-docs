# Testing — the suites and how to run them

Five suites, each owning one layer. Run the ones your change touches; before a commit that crosses
layers, run them all.

| Suite | Command | Covers | Needs |
|---|---|---|---|
| keen-docs (ExUnit) | `mix test` | extensions (demo, controls, cdn, app), publish (bundle validation, ingest), web (upload API, sidebar, layout widths), themes | Postgres (`db-01.km8.local`); **port :4000 free** |
| keen-markdown (ExUnit) | `cd ../keen-markdown && mix test` | the parser, renderer, generic extensions | nothing |
| CLI (node:test) | `cd cli && npm test` | rolled-up shas, validation, pack contents, config layering, upload | nothing |
| SQL | `cd ../keen-docs-database && python debee.py -o runTests --test-filter docs_publish` | single default variant, nav url rules, asset dedup, pruning | Postgres |
| Browser e2e (Playwright) | `make e2e` (`make e2e-install` once) | the real shell: navbar fit, sidebar drawer, panels, runtime, no console errors | Postgres; starts the app on :4000 unless one is running (`E2E_BASE_URL` to point elsewhere) |

Plus the POC build: `make poc` → `build/poc.html` renders
[`priv/content/form-integration.md`](../priv/content/form-integration.md), the page that exercises
every content feature. Re-run it after a rendering change; it also binds :4000.

## Gotchas

- **`mix test` and `make poc` boot the app on :4000.** With `make dev` running they fail with
  `:eaddrinuse` — `make kill-port` first, restart `make dev` afterwards. `make dev` frees the port itself.
- **The dev server doesn't hot-reload.** After an Elixir or inline-CSS change in `View`, restart it.
- **Tests write to the shared DB** under their own doc-set codes (`ingest-test-set`,
  `api-test-set`) and delete them afterwards (`KeenDocs.BundleFixture.delete_doc_set!/1`). Never
  reuse a real doc set's code in a test.
- **Bundle tests don't need the Node CLI**: `test/support/bundle_fixture.ex` packs a zip from
  `examples/example-component` the way `keendocs pack` does; tweak the file map, then `zip/2`.
- **e2e depends on seeded content** (`/web-multiselect`); `make setup` in the database repo reseeds
  but also wipes everything published — republish content repos afterwards.
- **Windows**: `MSYS_NO_PATHCONV=1` for paths with leading `/`; Git Bash heredocs mangle `\` and
  `$$` — write scripts to a file instead of inline.

## Checking a page by hand (Playwright scripts)

For a visual or behavioural check outside the suites, a throwaway script in the repo root (so
`playwright` resolves from `node_modules`) is quickest:

```js
import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto('http://localhost:4000/web-commandpalette/1.x/guides/search');
await p.waitForFunction(() => customElements.get('web-command-palette'));
await p.locator('.kd-demo').first().screenshot({ path: 'tmp/shot.png' });
console.log(errors);
await b.close();
```

Check **light and dark**, and measure rather than eyeball when alignment is in question
(`getBoundingClientRect` of a `Range` over the text gives where the text actually starts).
`tmp/` is gitignored — keep screenshots there.

## What a new feature should add

- An ExUnit test next to the module (`test/keen_docs/<area>/…_test.exs`); a regression test that
  fails without the fix when fixing a bug.
- A use in `priv/content/form-integration.md` for a content feature, then `make poc`.
- An e2e spec when it changes the shell's behaviour in the browser.
