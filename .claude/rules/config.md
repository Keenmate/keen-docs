---
paths:
  - "config/**"
  - ".gitignore"
---

# Configuration — the Bliss four-tier layering

`config/config.exs` holds cross-environment defaults and ends with the three import lines that
establish the layering (see the Bliss Elixir guidelines,
`../blissframework-web/docs/coding-guidelines-elixir/index.md` §Configuration):

| Layer | File | Checked in? | Purpose |
|---|---|---|---|
| 1. Project defaults | `config/config.exs` | Yes | Extensions, markup profile, theme, App islands |
| 2. Environment | `config/{dev,test,prod}.exs` | Yes | Differs per env, same for every developer |
| 3. Machine-global | `config/.local.exs` | **No** (gitignored) | Per-developer, every environment |
| 4. Machine + env | `config/{dev,test,prod}.local.exs` | **No** (gitignored) | Per-developer, one environment (the common shape) |

Both `.local.exs` forms load behind `File.regular?/1`, so a fresh clone with no override boots
silently. `.gitignore` carries **both** patterns (`config/.local.exs` and `config/*.local.exs`) so
an absent-minded `git add config/` cannot leak credentials.

- **The `KeenDocs.Repo` connection lives in `dev.exs`/`test.exs`**, not `config.exs`. The shared
  default is the team DB on the VPN (`db-01.km8.local`). Running Postgres locally instead is a
  `config/dev.local.exs` — never an edit to `dev.exs`:

  ```elixir
  import Config
  config :keen_docs, KeenDocs.Repo, hostname: "localhost"
  ```

  Config **deep-merges keyword lists**, so naming only `hostname` keeps the username / password /
  database / port from `dev.exs`. Verified.
- **`.local.exs` vs `runtime.exs`:** `.local.exs` is "only *this machine* needs it" (local Postgres,
  a `path:` dep, a personal OIDC registration). `runtime.exs` is "every *deploy* must reconfigure it
  without a recompile". keen-docs has no `runtime.exs` yet — `prod.exs` carries `FILL_ME_UP`
  sentinels, and those move to `runtime.exs` when the app is Phoenix-ified.
- **`FILL_ME_UP`** is the project-wide sentinel for a value a deployment must override: greppable,
  never a real value, fails obviously. The Elixir analogue of the SQL `error.raise_NNNNN` story.
