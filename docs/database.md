# Database — stored functions, raw Postgrex, generated wrappers

**Status: in use (2026-11-30).** The SQL lives in a sibling repo,
[`../keen-docs-database`](../../keen-docs-database), and is managed by **debee**. This app calls it
through wrappers that **db-gen** generates into [`lib/keen_docs/database/`](../lib/keen_docs/database).
The publish write path is described in [`content-bundle.md`](./content-bundle.md); this page covers
the layer underneath it.

## 1. Why no Ecto

The schema and all data logic live in the database as stored functions, following the KeenMate
convention ([`../keen-auth-permissions`](../../keen-auth-permissions) is the pattern). The app layer
has three parts:

| Piece | File | Does |
|---|---|---|
| `KeenDocs.Repo` | [`repo.ex`](../lib/keen_docs/repo.ex) | A thin Postgrex wrapper: `query/2`, `query!/2`, `transaction/1`, `rollback/1`. A named pool (`pool_size` 10) whose `after_connect` sets the `search_path`. |
| `KeenDocs.Database` | [`database/db_context.ex`](../lib/keen_docs/database/db_context.ex) + `models/` + `parsers/` | **Generated — never edit.** One function per stored function (`select * from public.<fn>($1, …)`), parsed into typed model structs. `public` functions get no name prefix. |
| `KeenDocs.Content` | [`content.ex`](../lib/keen_docs/content.ex) | `use KeenDocs.Database, repo: KeenDocs.Repo`, plus `rows/1` (unwrap `{:ok, rows}` or raise) and `one/1` (the first row or nil). |

[`postgrex_types.ex`](../lib/keen_docs/postgrex_types.ex) makes `jsonb` encode and decode as Elixir
maps through Jason, for front matter, `settings`, `applies_to` and the search criteria.

Don't add Ecto schemas or hand-written SQL in the app. New data access means a new stored function,
then regenerating the wrappers.

## 2. The content model

All tables live in `public` (KeenMate convention); lookup values live in `const`. Every table
starts with the audit columns `created_at/by` and `updated_at/by`. The 000–099 migrations are the
borrowed permission-model framework, so keen-docs' own domain starts at 100.

| Table | Key | What it is |
|---|---|---|
| `doc_set` | `code` (unique) | Anything documented: a component, a guide collection, an infrastructure area. `kind_code` → `const.doc_set_kind`. Also `title`, `description`, `home_slug` and a `settings` jsonb (theme, layout, header links, footer — whitelisted at publish). |
| `doc_set_package` | `(ecosystem_code, package_name)` unique | A set's package identity (npm / nuget / hex …), so an uploaded `package.json` resolves to the right docs. `is_primary`. |
| `doc_variant` | `(doc_set_id, code)` | The **neutral middle layer** (see below). `is_default`, `show_in_path`, `sort_order`, `maturity_code` → `const.version_maturity`, `applies_to` jsonb, `content_sha` (the bundle's rolled-up sha for this line). |
| `content_blob` | `sha` | Content-addressed bytes (`bytea`, `byte_size`). Stored once, however many pages or assets share them. Immutable, so it has no `updated_*` columns. |
| `document` | `(doc_variant_id, slug)` | One page: `title`, `frontmatter` jsonb, `content_sha` → blob (the raw `.md` including front matter), plus derived search columns (§5). |
| `doc_asset` | `(doc_set_id, doc_variant_id, path)` **nulls not distinct** | A bundle file (image, JSON, JS…). A null `doc_variant_id` means set-wide (`/:set/_assets/…`); otherwise per-variant. |
| `doc_nav` | `(doc_set_id, node_path)` | The sidebar, one row per node (§4). |
| `site`, `site_page`, `site_nav` | | The **hub** (docs.keenmate.dev): its own landing, global pages and cross-set nav. They parallel `doc_set` / `document` / `doc_nav`, so the hub isn't a magic doc-set code. |

**`doc_variant` is deliberately neutral.** Its meaning follows the set's kind:

- **component:** a version line (`2.x`), with `applies_to` and a maturity;
- **infrastructure:** a division (`azure` / `aws`);
- **guide:** one hidden `main` variant.

Don't reintroduce a component-only "version" vocabulary.

- **`show_in_path`** decides whether the variant code appears in the URL (`/:set/2.x/slug` or
  `/:set/slug`).
- **One default per set.** The partial unique index `uq_doc_variant_default` enforces it.
  `ensure_doc_variant(_is_default := true)` clears the other defaults first.
- **The hidden `shared` variant** (`show_in_path = false`) holds pages for the whole doc set, such
  as a changelog. A nav leaf can pin to it with `variant_code = 'shared'`.
- **`applies_to`** is a list of half-open semver bounds, `[{"range":"^2.0.0","from":"2.0.0","to":"3.0.0"}]`.
  The publisher expands npm-style ranges into it.
  - `resolve_doc_variant(set, version)` picks the highest-`sort_order` variant that covers the
    version, ignoring any pre-release suffix.
  - If none covers it, it falls back to the default and returns `__matched = false`.

## 3. Functions and naming

Everything follows the **Bliss PostgreSQL guidelines**
(`C:\Git\BlissFramework\web\docs\coding-guidelines-postgres`).
`postgresql-permissions-model` is the reference implementation: when in doubt, do what it does.

- **Verbs come from the shared registry.** `ensure_` is an idempotent upsert (never "ingest" or
  "upsert"). The others are `delete_`, `get_` (one row), `list_` (rows) and `search_` (paged),
  plus the one-off `resolve_`.
- **The underscore rule:**
  - `_param` is an input parameter;
  - `__column` is an output column of `returns table(...)` and a plpgsql local;
  - `___name` disambiguates a local from an output column.
- **Writers** take `(_created_by, _correlation_id, …, _tenant_id default 1)`. Readers are plain.
- **Public signatures use only stock types and `jsonb`.** `tsvector`, `ltree` and the like stay
  inside, because db-gen can't map them.
- **`search_*` takes two jsonb arguments:** `_search_criteria` (what to find) and `_search_settings`
  (`page`, `page_size` capped at 200, `order_by` from a whitelist, `order_dir`). Unknown keys are
  ignored, and there is no dynamic SQL.

| File | Holds |
|---|---|
| `100_tables_docs.sql` | the `const` lookups + `doc_set` … `doc_nav` |
| `101_functions_docs_internal.sql` | `internal.markdown_to_search_text`, `internal.document_keywords` |
| `102_functions_docs_write.sql` | `ensure_doc_set` / `_package` / `_variant` / `content_blob` / `document` / `doc_nav` / `doc_asset`; `delete_document` / `doc_asset` / `doc_nav`; `delete_unreferenced_content_blobs` |
| `103_functions_docs_read.sql` | `list_doc_sets`, `get_doc_set`, `get_doc_nav`, `list_doc_variants`, `get_default_variant`, `get_document`, `get_document_index`, `list_documents`, `list_doc_assets`, `get_doc_asset`, `resolve_doc_variant`, `search_documents` |
| `104_tables_site.sql` / `105_functions_site.sql` | the hub tables; `ensure_` / `get_` for `site`, `site_page` and `site_nav` |
| `999_examples.sql` | the example seed (swept, so it re-runs on every `make setup`) |

**Blob behaviour:**
- **Dedup:** `ensure_document` and `ensure_doc_asset` store their bytes through
  `ensure_content_blob`. When a blob already exists they report `__deduped = true`.
- **Pruning:** the `delete_*` functions remove rows but leave their blobs.
  `delete_unreferenced_content_blobs` collects the orphans. It's maintenance work: run it
  **outside** a publish, so it can never collect a blob that a concurrent ingest has just written.

## 4. Navigation as a materialized path

`doc_nav.node_path` is an `ext.ltree` (for example `guides.forms`). The writer precomputes three
columns:
- `sort_key`: zero-padded sibling order along the path;
- `has_children`: set on the parent;
- `full_title`: the breadcrumb.

So `get_doc_nav` is a single `order by sort_key`, with no recursion.

A node is either a **section** (no `slug` and no `url`) or a **leaf** with exactly one of `slug`
or `url`; the check constraint `ck_doc_nav_target` enforces this. `ck_doc_nav_url` allows only
`http(s)://` or site-relative `/` URLs, so a `javascript:` link can't get in even if the ingest's
own check is bypassed. A leaf's `slug` is version-independent: the app resolves it in whichever
variant it is rendering. The sidebar then hides leaves that the reader's version doesn't have.

## 5. Full-text search

The search columns on `document` are **derived** from the stored markdown:

- **`nrm_search_data`:** the readable prose, with markdown, directive and code chrome stripped by
  `internal.markdown_to_search_text`, lowercased and accent-folded.
- **`nrm_keywords`:** the front matter's `description`, `summary` and `keywords`, normalized the
  same way.
- **`search_vector`:** a generated, stored `tsvector`. It weights title as A, keywords as B and
  body as C, so a title hit ranks highest.

Indexes: GIN on the `tsvector`, plus a trigram index for substring hits.

`search_documents` combines `websearch_to_tsquery('simple', …)` ranking with a trigram fallback.
It can filter by `doc_set` and `kind`. `site_page` gets the same treatment.

## 6. The change loop

```
edit SQL in ../keen-docs-database      (a new table → a tables_* file, a new function → the matching functions_* file)
  → make setup      (there)            debee fullService: DROPS + recreates keen_docs, runs every migration + 999 seed
  → make db-gen     (here)             regenerates lib/keen_docs/database/** from the live functions (commit the result)
  → call it via KeenDocs.Content       e.g. Content.rows(Content.list_documents(set, variant))
```

- **Migrations are forward-only.** Each is wrapped in
  `start_version_update` / `stop_version_update(_component := 'keen_docs')`.
- **debee sweeps only files named `^\d{3}_.*\.sql$`.** The 2-digit `99_fix_permissions.sql` is
  the post-update grants script; it's deliberately not swept.
- **Connection settings:** `debee.env`, overridden by a gitignored `.debee.env`. db-gen uses
  `db-gen.json` (`make db-gen` picks the Windows or Linux binary; on macOS it runs the Linux one
  under podman).
- **Everything needs the VPN** to the shared host `db-01.km8.local` (see
  [`config/dev.exs`](../config/dev.exs)). For a local Postgres, set
  `config :keen_docs, KeenDocs.Repo, hostname: "localhost"` in a gitignored `config/dev.local.exs`.

## 7. Transactions — `Repo.transaction/1`

The generated wrappers take no connection argument; they call `query/2` on the repo. To make
several of them one unit, `Repo.transaction(fun)`:

1. opens `Postgrex.transaction` (with a 120 s timeout);
2. stores its connection in the **calling process's** dictionary under
   `{KeenDocs.Repo, :transaction_conn}`, the way Ecto scopes a transaction;
3. routes every `query/2` inside `fun` to that connection.

Other processes (other requests) never see it. The result is `{:ok, value}`, or
`{:error, reason}` after `Repo.rollback(reason)`. A raise rolls back and re-raises, and a nested
call joins the outer transaction. [`KeenDocs.Publish.Ingest`](../lib/keen_docs/publish/ingest.ex)
is the user. A dry-run publish runs the whole ingest and then rolls back.

## 8. Tests and the shared database

- **SQL tests** live in `../keen-docs-database/tests/test_docs_publish/`: `001_publish.sql` holds
  the checks and `900_cleanup.sql` runs with `always_cleanup`. They cover:
  - the single default variant;
  - nav URL rules;
  - asset dedup;
  - pruning;
  - blob collection.

  They write under the doc-set code `pubtest-set`. Run them from that repo:

  ```
  python debee.py -o runTests --test-filter docs_publish
  ```
- **mix tests write to the same shared `keen_docs` database**, each under its own doc-set code:
  `ingest-test-set` (`test/keen_docs/publish/ingest_test.exs`) and `api-test-set`
  (`test/keen_docs/web/publish_api_test.exs`). Each test deletes the set before and after
  (`KeenDocs.BundleFixture.delete_doc_set!/1`, which also collects orphaned blobs). Those modules
  are `async: false`. A new writing test needs its own code; never reuse a real set's code.
  - The comment in [`config/test.exs`](../config/test.exs) saying the suite doesn't touch Postgres
    is out of date.
- **`mix test` boots the app**, so it binds :4000 and starts the Repo pool. Stop `make dev`, or run
  `make kill-port`, first.

## 9. Gotchas

- **`language sql` bodies are validated when the function is created**, so every table and
  function they reference must already exist. That's why file order matters. A function that
  reaches forward must be `plpgsql`, which binds late: for example,
  `delete_unreferenced_content_blobs` in 102 reads `site_page` from 104.
- **Output-column name clashes in plpgsql.** A variable or output column named like a column of a
  queried function (`__url`, `__content`) is ambiguous. Name such locals `___url` and alias the
  function in the `from` clause (`get_doc_nav(…) n`, then `n.__url`).
- **`nulls not distinct`** on `uq_doc_asset` makes a set-wide asset (null variant) unique per path.
  The default unique index would allow duplicates.
- **`make setup` is destructive.** It drops and recreates `keen_docs` on the shared host,
  including everything published since: the example doc sets and `/web-commandpalette`. Republish
  with `keendocs publish` afterwards.
- **Read functions aren't permission-checked** (the docs are public). The `ensure_*` writers will
  move behind an `auth.*` permission check and a journal once API-key auth reaches the DB; today
  the API key is checked in the app (`KeenDocs.Web.PublishApi`).
