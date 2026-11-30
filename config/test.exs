import Config

# Tests run against the same `keen_docs` database as dev. The rendering tests are pure, but the
# publish tests (ingest, upload API) write to it under their own doc-set codes and delete them
# afterwards, so those need the DB reachable (see docs/testing.md).
#
# Point this at a throwaway database in `config/test.local.exs` to keep tests off the shared one.
config :keen_docs, KeenDocs.Repo,
  hostname: "db-01.km8.local",
  port: 5432,
  username: "keen_docs",
  password: "keen_docs",
  database: "keen_docs"

config :keen_docs, KeenDocs.Publish,
  api_keys: ["test-publish-key"],
  min_cli_version: "0.1.0"
