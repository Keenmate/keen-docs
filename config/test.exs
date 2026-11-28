import Config

# Tests run against the same `keen_docs` database as dev. The suite does not currently touch
# Postgres (KeenDocs.Repo is supervised but the rendering tests are pure), so an unreachable
# host does not fail the run — Postgrex retries in the background.
#
# Point this at a throwaway database in `config/test.local.exs` if you add tests that write.
config :keen_docs, KeenDocs.Repo,
  hostname: "db-01.km8.local",
  port: 5432,
  username: "keen_docs",
  password: "keen_docs",
  database: "keen_docs"

config :keen_docs, KeenDocs.Publish,
  api_keys: ["test-publish-key"],
  min_cli_version: "0.1.0"
