.PHONY: help deps dev iex kill-port db-gen demo poc test clean vendor-css vendor-css-npm themes-install e2e e2e-install e2e-ui

# Pick the right db-gen binary for the platform. Upstream ships Windows + linux/amd64 ONLY —
# there is no darwin build, so on a Mac the linux binary is run through an amd64 container
# (the same podman that hosts local Postgres). DBGEN_NATIVE is empty there, which is what the
# db-gen target's preflight tests.
UNAME_S := $(shell uname -s)
ifneq (,$(findstring Windows_NT,$(OS)))
  DBGEN_NATIVE := ./db-gen-win.exe
else ifeq ($(UNAME_S),Linux)
  DBGEN_NATIVE := ./db-gen-linux
else
  DBGEN_NATIVE :=
endif

# Pinned @keenmate/pure-css release the vendored CSS+JS tracks. Bump + `make vendor-css` to update.
PURE_CSS_VERSION := 1.0.6

# The Bandit HTTP port (keep in sync with config :keen_docs, KeenDocs.Web, port:).
PORT := 4000

# Show available targets
help:
	@echo "Usage: make [target]"
	@echo ""
	@echo "Run:"
	@echo "  dev       Start the web test harness (Bandit on :$(PORT))"
	@echo "  iex       Start an IEx session with the app running"
	@echo "  kill-port Free port $(PORT) (stale harness)"
	@echo "  demo      Print the read-only content visualizer (nav / URLs / resolution)"
	@echo "  poc       Build the standalone markdown POC -> build/poc.html"
	@echo ""
	@echo "Codegen / deps:"
	@echo "  deps       Fetch mix dependencies"
	@echo "  db-gen     Regenerate the DB wrappers from the live keen_docs DB"
	@echo "  vendor-css Re-vendor @keenmate/pure-css CSS+JS from the local ../pure-css build (latest)"
	@echo "  vendor-css-npm  Re-vendor from the pinned npm release @$(PURE_CSS_VERSION)"
	@echo "  themes-install  Snapshot the keendocs.json themes into themes/ (+ keendocs.lock.json)"
	@echo "  test       Run the test suite"
	@echo "  e2e-install  One-time: npm deps + Playwright chromium for the e2e suite"
	@echo "  e2e        Run the browser e2e suite (needs Postgres; starts the harness if it isn't running)"
	@echo "  e2e-ui     Run the e2e suite in the Playwright UI"
	@echo "  clean      Remove build artifacts"

# Fetch dependencies
deps:
	mix deps.get

# Start the web test harness (http://localhost:4000). Frees the port first so a stale
# harness doesn't cause "address in use".
dev: kill-port
	mix run --no-halt

# Interactive session with the supervision tree running
iex: kill-port
	iex -S mix

# Free the Bandit port. Kills whatever is LISTENING on it, covering IPv4 and IPv6.
# Recipes default to Git Bash (sh); on Windows we call netstat/taskkill directly.
kill-port: ## Free port $(PORT) (stale harness)
	@echo "Freeing port $(PORT)..."
ifeq ($(OS),Windows_NT)
	-@netstat -ano | grep -E ':$(PORT)[^0-9]' | grep LISTENING | awk '!seen[$$5]++ {print $$5}' | while read pid; do MSYS_NO_PATHCONV=1 taskkill /F /PID $$pid; done
else
	-@lsof -ti tcp:$(PORT) | xargs -r kill -9
endif
	@echo "Port $(PORT) is free"

# Regenerate KeenDocs.Database.* from the live DB (needs the DB reachable: VPN to
# db-01.km8.local, or the local podman Postgres via config/dev.local.exs).
#
# The wipe comes FIRST so routines deleted from the SQL don't leave orphaned wrappers behind —
# which means a generator that cannot start would otherwise delete committed code and leave
# nothing in its place. Hence the preflight: prove the generator can run BEFORE removing
# anything. (If a run still fails mid-way, `git checkout -- lib/keen_docs/database` restores it;
# the generated tree is committed precisely so that recovery is free.)
db-gen:
ifneq (,$(DBGEN_NATIVE))
	@$(DBGEN_NATIVE) --help >/dev/null 2>&1 || { echo "db-gen: $(DBGEN_NATIVE) cannot execute here"; exit 1; }
	rm -rf lib/keen_docs/database
	$(DBGEN_NATIVE) generate
else
	@command -v podman >/dev/null || { echo "db-gen: no darwin build of db-gen; podman is required to run the linux one"; exit 1; }
	@podman run --rm --platform linux/amd64 docker.io/library/alpine:3 true >/dev/null 2>&1 \
		|| { echo "db-gen: podman cannot run linux/amd64 images"; exit 1; }
	@# db-gen.json points at localhost, which inside a container is the container. Rewrite the
	@# host to host.containers.internal in a throwaway config (gitignored — it carries the DB
	@# password) rather than putting credentials on the command line.
	@python3 -c "import json;d=json.load(open('db-gen.json'));d['ConnectionString']=d['ConnectionString'].replace('@localhost:','@host.containers.internal:');json.dump(d,open('.local.db-gen.json','w'),indent=2)"
	rm -rf lib/keen_docs/database
	-@podman run --rm --platform linux/amd64 -v "$(PWD)":/work:Z -w /work docker.io/library/alpine:3 \
		sh -c "cp ./db-gen-linux /tmp/dbgen && chmod +x /tmp/dbgen && /tmp/dbgen generate --config /work/.local.db-gen.json"
	@rm -f .local.db-gen.json
	@test -f lib/keen_docs/database/db_context.ex || { echo "db-gen: generation produced nothing — run 'git checkout -- lib/keen_docs/database' to restore"; exit 1; }
endif

# Read-only visualizer over the seeded content
demo:
	mix run tmp/docs_variant_demo.exs

# Standalone markdown POC page
poc:
	mix run -e "KeenDocs.POC.build()"

# keen-docs is a pure-css-ONLY consumer (no pure-admin dependency). The app shell + JS runtime live
# in @keenmate/pure-css since rc05. CSS layers: base/reboot/scrollbars are inlined into the page
# <style> (FOUC-free); pure-css.css is the full bundle (vars + reboot + scrollbars + grid + utilities
# + app shell) linked from the page. JS: the dependency-free runtime that drives the shell.
PURE_CSS_FILES := base reboot scrollbars pure-css
# rc05: position.js (Floating UI anchoring for the fit flyout / More menu) and sidebar-drawer.js (the
# mobile drawer as an overlay layer — replaces keen-docs' old hand-rolled burger toggle). position.js
# needs Floating UI, which pure-css vendors under src/js/vendor/; it is flattened here (PURE_CSS_JS_VENDOR)
# because the /vendor/pure-css/:file route serves one path segment.
PURE_CSS_JS := pure-css position fit navbar-dropdown sidebar-resize sidebar-drawer
PURE_CSS_JS_VENDOR := floating-ui.min
# Local pure-css working copy (sibling repo) — the source while co-developing both.
PURE_CSS_DIR := ../pure-css

# Re-vendor the pure-css foundation CSS+JS from the LOCAL sibling working copy (co-development: pick up
# the latest build immediately, no publish/version bump needed). Assumes ../pure-css is freshly BUILT
# (run its `make`/build first) — vendoring a stale dist once left an old grid behind. For a pinned,
# registry-as-truth build instead, use `make vendor-css-npm`.
vendor-css:
	@echo "Vendoring @keenmate/pure-css from $(PURE_CSS_DIR) (local working copy)..."
	@dest="$$PWD/priv/web/vendor/pure-css"; src="$(PURE_CSS_DIR)"; \
	for f in $(PURE_CSS_FILES); do cp "$$src/dist/css/$$f.css" "$$dest/$$f.css"; done; \
	for j in $(PURE_CSS_JS); do cp "$$src/src/js/$$j.js" "$$dest/$$j.js"; done; \
	for v in $(PURE_CSS_JS_VENDOR); do cp "$$src/src/js/vendor/$$v.js" "$$dest/$$v.js"; done; \
	cp "$$src/src/js/vendor/floating-ui.LICENSE" "$$dest/floating-ui.LICENSE"; \
	echo "Vendored CSS[$(PURE_CSS_FILES)] + JS[$(PURE_CSS_JS) $(PURE_CSS_JS_VENDOR)] -> priv/web/vendor/pure-css (rebuild to re-inline base.css)"

# Re-vendor from the PINNED published npm release (registry as single source of truth). `npm pack`
# needs no package.json; it downloads + extracts the tarball into a temp dir.
vendor-css-npm:
	@echo "Vendoring @keenmate/pure-css@$(PURE_CSS_VERSION) from npm..."
	@dest="$$PWD/priv/web/vendor/pure-css"; tmp=`mktemp -d`; \
	( cd "$$tmp" && npm pack @keenmate/pure-css@$(PURE_CSS_VERSION) >/dev/null && tar -xzf *.tgz ); \
	for f in $(PURE_CSS_FILES); do [ -f "$$tmp/package/dist/css/$$f.css" ] && cp "$$tmp/package/dist/css/$$f.css" "$$dest/$$f.css" || echo "  (skip $$f.css — not in $(PURE_CSS_VERSION))"; done; \
	for j in $(PURE_CSS_JS); do [ -f "$$tmp/package/src/js/$$j.js" ] && cp "$$tmp/package/src/js/$$j.js" "$$dest/$$j.js" || echo "  (skip $$j.js — not in $(PURE_CSS_VERSION))"; done; \
	for v in $(PURE_CSS_JS_VENDOR); do [ -f "$$tmp/package/src/js/vendor/$$v.js" ] && cp "$$tmp/package/src/js/vendor/$$v.js" "$$dest/$$v.js" || echo "  (skip $$v.js — not in $(PURE_CSS_VERSION))"; done; \
	rm -rf "$$tmp"; \
	echo "Vendored -> priv/web/vendor/pure-css (rebuild to re-inline base.css)"

# Snapshot the declared themes (keendocs.json + the gitignored .keendocs.json) into themes/ and write
# keendocs.lock.json — the stand-in for `keendocs themes install`, mirroring pure-admin's
# `make themes-install`. Only themes that resolve to a `path:` are copied; there's no registry yet.
themes-install:
	mix run --no-start -e 'KeenDocs.Themes.install() |> Enum.each(fn {id, l} -> IO.puts("  #{id} #{l["version"]} <- #{l["source"]}") end)'

test:
	mix test

# Browser e2e (Playwright, e2e/). Drives the real harness over the seeded DB, so Postgres must be up.
# Reuses a server already on :4000, else starts `mix run --no-halt`. E2E_CHANNEL=chrome uses the
# system Chrome instead of the downloaded chromium.
e2e-install:
	npm ci || npm install
	npx playwright install chromium

e2e:
	npx playwright test

e2e-ui:
	npx playwright test --ui

clean:
	rm -rf build _build
