import Config

# Production connection. FILL_ME_UP is the project-wide sentinel for "this MUST be overridden"
# — it is greppable, never matches a real value, and fails obviously if it reaches a deploy.
#
# When keen-docs is Phoenix-ified these belong in `config/runtime.exs` (read from the
# environment, after compilation) rather than here: a compiled release must be reconfigurable
# per deploy without a rebuild. See the Bliss `.local.exs` vs `runtime.exs` split.
config :keen_docs, KeenDocs.Repo,
  hostname: "FILL_ME_UP",
  port: 5432,
  username: "FILL_ME_UP",
  password: "FILL_ME_UP",
  database: "FILL_ME_UP"

# Publish API keys. FILL_ME_UP is never accepted as a key (KeenDocs.Web.PublishApi skips it), so
# an unconfigured deploy rejects every upload instead of trusting the sentinel.
config :keen_docs, KeenDocs.Publish,
  api_keys: ["FILL_ME_UP"],
  min_cli_version: "0.1.0"
