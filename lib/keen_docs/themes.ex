defmodule KeenDocs.Themes do
  @moduledoc """
  The installed **themes** — keen-docs' copy of pure-admin's theme mechanism (`demo/server.js`).

  A theme is a package from `../keen-docs-themes`: a `theme.json` carrying BOTH halves —
  the colour half (`dist/<id>.css`, a `--base-*`/`--pc-*` token file layered over the vendored
  pure-css bundle) and the shape half (the `keendocs` block: the declarative render contract below).
  Either half may be absent: a theme with no CSS is layout-only, one with no `keendocs` block renders
  the baseline layout.

  Declaration mirrors `pureadmin.json` / `.pureadmin.json`:

    * `keendocs.json` (checked in) — `themesDir` + the declared `themes`, each `{}` (→ the snapshot
      at `themesDir/<id>`) or `{"path": "…"}`.
    * `.keendocs.json` (gitignored) — per-machine overrides merged on top, typically
      `{"themes": {"cobalt2": {"path": "../keen-docs-themes/cobalt2"}}}` to serve a sibling
      checkout live while co-developing.

  `install/0` (`make themes-install`) snapshots every theme that resolves to a `path` into
  `themesDir/<id>` and writes `keendocs.lock.json` — the stand-in for `keendocs themes install`.

  A doc_set selects a theme via `settings["theme"]["id"]` (global default: `config :keen_docs,
  :theme`). Only DECLARED themes resolve (the id is a whitelist key, never a path). Reads happen at
  request time from disk — no global mutable state, deterministic. See `docs/themes.md`.
  """

  @manifest "keendocs.json"
  @local_manifest ".keendocs.json"
  @lock "keendocs.lock.json"
  @default_themes_dir "themes"

  # The declarative render contract (v1.0). These defaults reproduce keen-docs' baseline assembly
  # exactly, so a doc_set WITHOUT a `keendocs` block renders as it does today. A contract opts into
  # changes by overriding individual keys — the View interprets this bounded vocabulary.
  @render_defaults %{
    "contract" => "1.0",
    # named layout variant → a `kd-layout--<name>` hook class on `.pc-layout` ("default" = none)
    "layout" => "default",
    # the in-content page head: the hero band, breadcrumbs and badges toggles
    "pageHead" => %{"hero" => true, "crumbs" => true, "badges" => true, "subtitleFrom" => "description"},
    # table of contents from the document headings: off | inline | right-rail
    "toc" => %{"show" => false, "placement" => "off"},
    # page widths (KeenDocs.Web.LayoutWidth): `container` = the app shell, pure-admin's model —
    # "fluid" | "sm" | "md" | "lg" | "xl" | "2xl" (a pc-container-* body class); `content` = the
    # reading measure of the main column — "readable" | "full". A doc set's settings.layout and the
    # reader's settings-panel choice override these.
    "width" => %{"container" => "fluid", "content" => "readable"},
    # region toggles: the sidebar, the footer, and the header search box position (center | off)
    "regions" => %{"sidebar" => true, "footer" => true, "search" => "center"},
    # optional web fonts: {href, body, heading, mono} — a <link> + --base-font-family* overrides
    "fonts" => nil,
    # optional navbar brand slot: {logo, label} — a logo image (theme asset URL) + a label,
    # replacing the plain "keen-docs" wordmark. The doc_set title still renders as the suffix.
    "brand" => nil,
    # optional version control widget: nil → the native <select>. A map
    # {type:"web-multiselect", module, style, label} renders the version switcher as a live
    # <web-multiselect> (dogfooding), loading the component module/style and showing `label` as the
    # package pill. `module`/`style` should match the doc set's component version to dedupe with demos.
    "versionControl" => nil,
    # navbar composition — chooses what appears in the fixed 3-slot navbar (start/end are
    # flex-shrink:0, so too many items crush the centred search):
    #   nav        the hub top-nav          "hub" | "off"
    #   links      per-doc_set header_links "show" | "off"
    #   resolve    the "Resolve package.json →" utility link   true | false
    #   modeToggle the dark-mode button     true | false
    #   profile    the profile button       true | false
    #   cta        an optional primary button pinned at the end: {label, url, icon, style}
    #              (style → a kd-btn--<style> variant; default "primary")
    "header" => %{
      "nav" => "hub",
      # How the top nav yields when the header narrows (fit.js's nav modes):
      #   "menu"    — fold into a generated "More ▾" dropdown that stays in the bar (default)
      #   "sidebar" — fold into the sidebar as real .pc-sidebar__* items under a "Browse" section
      #   "off"     — never fold (items just overflow)
      # "menu" keeps the nav reachable in one click at every width and works on sidebar-less pages;
      # "sidebar" suits a theme whose sidebar is always present and is the better home for deep trees.
      "navCollapse" => "menu",
      "links" => "show",
      "resolve" => true,
      "modeToggle" => true,
      "profile" => true,
      "cta" => nil
    }
  }

  @doc "The baseline render contract defaults (no theme, or a theme with no `keendocs` block)."
  def render_defaults, do: @render_defaults

  # ── declaration ─────────────────────────────────────────────────────────────

  @doc """
  The merged manifest: `keendocs.json` with `.keendocs.json` deep-merged on top (the local file
  wins per key, like pure-admin's `{...standard.themes, ...local.themes}`). Empty map when neither
  exists.
  """
  def manifest(root \\ File.cwd!()) do
    deep_merge(read_json(Path.join(root, @manifest)) || %{}, read_json(Path.join(root, @local_manifest)) || %{})
  end

  @doc "Absolute path of the snapshot dir (`themesDir` in the manifest, default `themes`)."
  def dir(root \\ File.cwd!()), do: Path.expand(manifest(root)["themesDir"] || @default_themes_dir, root)

  @doc "The declared theme ids, sorted."
  def declared(root \\ File.cwd!()) do
    case manifest(root)["themes"] do
      m when is_map(m) -> m |> Map.keys() |> Enum.filter(&valid_id?/1) |> Enum.sort()
      _ -> []
    end
  end

  @doc """
  The absolute package directory of a declared theme, or `nil` when the id is undeclared or its
  package has no `theme.json`. Resolution per pure-admin: a string entry or `{"path": …}` is a
  path relative to the repo root; `{}` means the snapshot at `themesDir/<id>`.
  """
  def root(id, root \\ File.cwd!()) do
    with true <- valid_id?(id),
         {:ok, entry} <- Map.fetch(manifest(root)["themes"] || %{}, id),
         dir = entry_dir(entry, id, root),
         true <- File.regular?(Path.join(dir, "theme.json")) do
      dir
    else
      _ -> nil
    end
  end

  defp entry_dir(path, _id, root) when is_binary(path), do: Path.expand(path, root)
  defp entry_dir(%{"path" => path}, _id, root) when is_binary(path), do: Path.expand(path, root)
  defp entry_dir(_entry, id, root), do: Path.join(dir(root), id)

  @doc "True when `id` is a declared theme whose package resolves."
  def installed?(id, root \\ File.cwd!()), do: root(id, root) != nil

  @doc """
  The effective theme for a request: the READER's choice (the settings panel's `kd-theme` cookie)
  beats the SITE's (doc_set `settings.theme.id`, else `config :keen_docs, :theme`).

    * reader `"none"` → `nil`, the pure-css baseline, even on a themed doc set;
    * reader `<id>` → that theme when it is declared and resolves, otherwise ignored (a stale or
      forged cookie falls through to the site's choice);
    * reader `nil` → the site's id when it resolves, else `nil`. The site's `"none"` is the baseline.
  """
  def resolve(reader, site, root \\ File.cwd!())
  def resolve("none", _site, _root), do: nil

  def resolve(reader, site, root) when is_binary(reader) do
    if installed?(reader, root), do: reader, else: resolve(nil, site, root)
  end

  def resolve(_reader, site, root) do
    if is_binary(site) and site != "none" and installed?(site, root), do: site
  end

  @doc "True when the reader's choice actually overrides the site (`\"none\"` or a resolvable id)."
  def reader_override?(reader, root \\ File.cwd!())
  def reader_override?("none", _root), do: true
  def reader_override?(reader, root) when is_binary(reader), do: installed?(reader, root)
  def reader_override?(_reader, _root), do: false

  @doc "The reader-selectable themes: `[{id, display name}]` for every resolvable declared theme."
  def choices(root \\ File.cwd!()) do
    for id <- declared(root), theme = read(id, root), do: {id, theme["name"] || id}
  end

  @doc "Decoded `theme.json` of a resolved theme, or `nil`."
  def read(id, root \\ File.cwd!()) do
    case root(id, root) do
      nil -> nil
      dir -> read_json(Path.join(dir, "theme.json"))
    end
  end

  # ── the colour half ─────────────────────────────────────────────────────────

  @doc """
  The URL of a theme's stylesheet (`/themes/<id>/dist/<id>.css`), or `nil` when the theme is
  unresolved or ships no CSS (a layout-only theme). Served by the router from the package's `dist/`,
  so a relative `../assets/…` inside the CSS lands on `/themes/<id>/assets/…`.
  """
  def css_href(id, root \\ File.cwd!()) do
    if file(id, ["dist", "#{id}.css"], root), do: "/themes/#{id}/dist/#{id}.css"
  end

  @doc """
  Absolute path of a file inside a resolved theme package, or `nil` when the theme is unresolved,
  the file is missing, or `segments` would escape the package (traversal guard for the router).
  """
  def file(id, segments, root \\ File.cwd!()) when is_list(segments) do
    with dir when is_binary(dir) <- root(id, root),
         true <- Enum.all?(segments, &safe_segment?/1),
         path = Path.join([dir | segments]),
         true <- File.regular?(path) do
      path
    else
      _ -> nil
    end
  end

  @doc """
  The colour modes a theme supports — the mode ids of its default colour variant in `theme.json`
  (`colorVariants[].modes[].id`, pure-admin's manifest shape). `[]` when unresolved or undeclared,
  which means "no constraint".
  """
  def modes(id, root \\ File.cwd!()) do
    case read(id, root) do
      %{"colorVariants" => [_ | _] = variants} ->
        variant = Enum.find(variants, & &1["default"]) || hd(variants)
        for %{"id" => m} <- variant["modes"] || [], is_binary(m), do: m

      _ ->
        []
    end
  end

  @doc """
  `"dark"` / `"light"` when the theme supports exactly that one mode (cobalt2 is dark-only), else
  `nil`. A locked theme has no reader choice to make: the View stamps the mode server-side and drops
  the mode controls.
  """
  def mode_lock(id, root \\ File.cwd!()) do
    case modes(id, root) do
      [m] when m in ["dark", "light"] -> m
      _ -> nil
    end
  end

  defp safe_segment?(s), do: is_binary(s) and s not in ["", ".", ".."] and not String.contains?(s, ["/", "\\", <<0>>])

  # ── the shape half ──────────────────────────────────────────────────────────

  @doc """
  The merged render contract for a theme: the baseline defaults overlaid with the `keendocs` block
  of its `theme.json`. `nil` or an unresolved id → the defaults verbatim. Nested keys deep-merge, so
  a block that sets only `{"toc": {"placement": "right-rail"}}` keeps every other default. Always a
  fully-populated map.
  """
  def render_block(id, root \\ File.cwd!())
  def render_block(nil, _root), do: @render_defaults

  def render_block(id, root) when is_binary(id) do
    block = (read(id, root) || %{})["keendocs"]
    deep_merge(@render_defaults, if(is_map(block), do: block, else: %{}))
  end

  # ── install (stand-in for `keendocs themes install`) ────────────────────────

  @doc """
  Snapshot every declared theme that resolves to a `path` (typically set in `.keendocs.json`) into
  `themesDir/<id>` — `theme.json` + `dist/` + `assets/` — and write `keendocs.lock.json`
  (`{id: {source, version}}`). Themes already served from `themesDir` are recorded as-is. Returns
  the lock map. Mirrors `pureadmin themes install`; there is no registry to download from yet.
  """
  def install(root \\ File.cwd!()) do
    target_root = dir(root)
    entries = manifest(root)["themes"] || %{}

    lock =
      for id <- declared(root), src = root(id, root), into: %{} do
        target = Path.join(target_root, id)

        if Path.expand(src) != Path.expand(target) do
          File.rm_rf!(target)
          File.mkdir_p!(target)
          File.cp!(Path.join(src, "theme.json"), Path.join(target, "theme.json"))

          for sub <- ["dist", "assets"], File.dir?(Path.join(src, sub)) do
            File.cp_r!(Path.join(src, sub), Path.join(target, sub))
          end
        end

        source = if is_map(entries[id]), do: entries[id]["path"], else: entries[id]
        {id, %{"source" => source || Path.relative_to(target, root), "version" => read_json(Path.join(src, "theme.json"))["version"]}}
      end

    File.write!(Path.join(root, @lock), Jason.encode_to_iodata!(%{"themesDir" => Path.relative_to(target_root, root), "themes" => lock}, pretty: true))
    lock
  end

  defp read_json(path) do
    with {:ok, json} <- File.read(path), {:ok, map} when is_map(map) <- Jason.decode(json) do
      map
    else
      _ -> nil
    end
  end

  # A theme id is a lowercase slug — it names the snapshot dir and the CSS file, so it can never
  # escape themesDir.
  defp valid_id?(id), do: is_binary(id) and id =~ ~r/^[a-z][a-z0-9-]*$/

  # Recursive map merge: nested maps merge key-by-key (so partial overrides keep sibling defaults);
  # any non-map value (or a map replacing a nil like `fonts`) is taken from the override.
  defp deep_merge(a, b) when is_map(a) and is_map(b),
    do: Map.merge(a, b, fn _k, av, bv -> deep_merge(av, bv) end)

  defp deep_merge(_a, b), do: b
end
