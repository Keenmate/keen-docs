---
paths:
  - "lib/keen_docs/database/**"
  - "lib/keen_docs/repo.ex"
  - "lib/keen_docs/content.ex"
  - "lib/keen_docs/postgrex_types.ex"
  - "lib/keen_docs/application.ex"
  - "lib/keen_docs/web/**"
  - "db-gen*"
  - "db-gen/**"
  - "Makefile"
---

# Database & web layer

(The "no Ecto" rule and the `doc_variant` vocabulary rule stay in the root CLAUDE.md.)

- **The SQL lives in `../keen-docs-database`** (managed by **debee**), NOT here. The keen_docs content
  domain is `100`–`105` (`100_tables_docs` … `105_functions_site`; `public.doc_set → doc_variant → document` + content-addressed
  `content_blob`; `const` lookups `doc_set_kind`/`package_ecosystem`/`version_maturity`), example seed
  is `999_examples.sql` (swept, recreated every `make setup`). Authored to the **Bliss PostgreSQL
  guidelines** — verbs from the registry (`ensure`, not "ingest"), tables in `public`, audit columns
  first, `search_*` two-jsonb signature, public-API types only. See that repo's CHANGELOG.
- **`db-gen`** (vendored `db-gen-win.exe`/`db-gen-linux` + `db-gen.json` + `db-gen/*.gotmpl`, retargeted
  to `KeenDocs.Database`) reads those functions → generates typed wrappers into `lib/keen_docs/database/`
  (committed). `public`-schema functions get no prefix. **Regenerate after changing the SQL** — the loop
  is `make setup` (in keen-docs-database) → `make db-gen` (here). Both need the DB reachable (VPN to
  `db-01.km8.local`).
- **`KeenDocs.Repo`** is a thin Postgrex wrapper (`query/2`, `child_spec/1`, `after_connect` sets
  `search_path`); **`KeenDocs.PostgrexTypes`** enables jsonb-as-map via Jason; **`KeenDocs.Content`**
  (`use KeenDocs.Database, repo: KeenDocs.Repo`) is the content API.
- **Web harness** — `KeenDocs.Application` supervises `KeenDocs.Repo` + Bandit(`KeenDocs.Web.Router`).
  It's Plug (Phoenix's substrate), deliberately minimal so it promotes to `phx.new` + LiveView without
  rework. Keep handlers thin — data shape comes from the DB (`kind_code`/`show_in_path`/`applies_to`),
  never hardcoded per content type. The `Makefile` `kill-port` target mirrors `../web-multiselect`.
