import Config

# DB connection for KeenDocs.Repo (raw Postgrex — no Ecto). Targets the `keen_docs` database
# built by debee in ../keen-docs-database; mirrors the db-gen connection in .local.db-gen.json
# (role name == password == "keen_docs").
#
# This is the SHARED dev default — the team database on the VPN (db-01.km8.local). If you run
# Postgres locally instead, override it in `config/dev.local.exs` (gitignored) rather than
# editing this file:
#
#     import Config
#     config :keen_docs, KeenDocs.Repo, hostname: "localhost"
#
# Only the keys you name are merged — Config deep-merges keyword lists, so the username /
# password / database above carry through.
config :keen_docs, KeenDocs.Repo,
  hostname: "db-01.km8.local",
  port: 5432,
  username: "keen_docs",
  password: "keen_docs",
  database: "keen_docs"

# `keendocs publish` (POST /api/doc-sets/upload). A dev-only key, so a local CLI can publish to
# `make dev` out of the box; put a real one in config/dev.local.exs if this server is reachable.
config :keen_docs, KeenDocs.Publish,
  api_keys: ["dev-publish-key"],
  min_cli_version: "0.1.0"
