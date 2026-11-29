# web-commandpalette docs (content repo)

The docs for [`@keenmate/web-commandpalette`](https://github.com/Keenmate/web-commandpalette),
written as a keen-docs content repo — `keendocs.json` + `docs/` — so the folder can move into the
component repo unchanged.

```bash
echo '{ "apiKey": "dev-publish-key" }' > .keendocs.json   # gitignored
keendocs publish                                          # → http://localhost:4000/web-commandpalette
```

**The component build.** npm has 1.0.0-rc02; these pages document rc03, whose API differs. Until
rc03 is published, `docs/1.x/assets/web-commandpalette.js` is a copy of the repo's `dist/` build and
every page loads it with a same-origin `cdn.script`:

```yaml
uses: "@keenmate/web-commandpalette"
version: "1.0.0-rc03"
cdn:
  script: "/web-commandpalette/1.x/_assets/web-commandpalette.js"
```

Once rc03 is on npm, set `script: "dist/web-commandpalette.js"` (jsdelivr, pinned to `version`) and
delete the copied file.

**Demo data** in `docs/1.x/assets/data/` is exported from the component repo's `examples-data.js`;
the demos `fetch` it from the docs server.
