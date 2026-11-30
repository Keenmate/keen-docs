import Config

# Use the Lumis engine for MDEx server-side syntax highlighting. This configures the
# :mdex_native application (highlighting is opt-in; the precompiled NIF bundles no
# engine), so the running app must set it even though keen_markdown carries the code.
config :mdex_native, syntax_highlighter: :lumis

# The markdown vocabulary available to content, assembled from the keen_markdown generic
# set plus keen-docs' own docs-specific extensions (live demos, CDN packages, islands).
# Content bundles are pure data and never register their own — they use what is listed
# here. Both the built-ins and keen-docs' extensions exercise the same behaviour.
config :keen_markdown,
  extensions: [
    KeenMarkdown.Extensions.Layout,
    KeenMarkdown.Extensions.Blocks,
    KeenMarkdown.Extensions.Code,
    KeenMarkdown.Extensions.Mermaid,
    KeenMarkdown.Extensions.OpenGraph,
    KeenDocs.Extensions.Demo,
    KeenDocs.Extensions.Controls,
    KeenDocs.Extensions.CdnPackage,
    KeenDocs.Extensions.App
  ],
  # keen-docs' presentation profile: renders content columns on pure-css's pc grid
  # (`:::columns` -> `.pc-row`, `:::col` -> `.pc-col-*`); other blocks keep the engine's
  # default BEM `km-*`. See `KeenDocs.Markup`.
  profile: KeenDocs.Markup

# The presentation THEME — an installed package from ../keen-docs-themes (declared in keendocs.json,
# per-machine `path:` overrides in the gitignored .keendocs.json — pure-admin's pureadmin.json model).
# Its theme.json carries both halves: dist/<id>.css (--base-*/--pc-* tokens linked after pure-css)
# and a `keendocs` render-contract block (hero / TOC / regions / navbar composition). This ONE global
# default is overridable per doc_set via `settings["theme"]["id"]` (the same settings.theme map also
# carries a per-doc_set accent/vars micro-override). nil / "none" / an undeclared or unresolvable id →
# the pure-css baseline + default render contract. See `KeenDocs.Themes`.
config :keen_docs, :theme, "none"

# keen-phoenix-svelte islands mounted by `:::app`. `base_path` mirrors
# `KeenPhoenixSvelte.Apps.base_path/0`. This harness is a plain (non-LiveView) page, so it
# sets `runtime` to the esbuild-bundled keen-phoenix-svelte client (served at
# /apps_runtime.js by KeenDocs.Web.Router); the App extension emits a footer bootstrap that
# imports it and calls mountStatic(), which mounts every island under /apps/<name>/main.mjs.
config :keen_docs, KeenDocs.Extensions.App,
  base_path: "/apps",
  context: %{site: "keen-docs harness"},
  runtime: "/apps_runtime.js"

# ── config layering (Bliss four-tier) ────────────────────────────────────────
# 1. this file            — cross-environment defaults (checked in)
# 2. <env>.exs            — what differs per environment, same for everyone (checked in)
# 3. .local.exs           — per-developer, EVERY environment (gitignored)
# 4. <env>.local.exs      — per-developer, ONE environment (gitignored, the common shape)
#
# The `File.regular?/1` guards mean a missing override is silent, so a fresh clone boots with
# no .local.exs present. Put machine-specific values (your local Postgres, a path: dep) in a
# .local.exs — NOT here, and not in <env>.exs, where they would force every other developer to
# either share your value or override it.
import_config "#{config_env()}.exs"

File.regular?("config/.local.exs") && import_config(".local.exs")
File.regular?("config/#{config_env()}.local.exs") && import_config("#{config_env()}.local.exs")
