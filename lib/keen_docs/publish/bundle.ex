defmodule KeenDocs.Publish.Bundle do
  @moduledoc """
  Opens and validates a content bundle — the zip `keendocs publish` uploads (format:
  `docs/content-bundle.md`). Pure: no database, no disk. Everything in the zip is treated as
  hostile until it passes here:

    * the zip — entries are listed before anything is extracted; absolute paths, `..`
      segments, backslashes, duplicates, too many entries and oversized entries are rejected,
      then the files are extracted **in memory**;
    * `manifest.json` — the file set must match the zip exactly and every sha256 must verify,
      as must the rolled-up `contentSha` / `variantShas`;
    * `doc-set.json`, `variant.json`, `nav.json` — strict shapes, unknown keys rejected;
      `settings` is whitelisted the way the theme render contract is (bounded data, no code);
    * every URL — `http(s)://` or site-relative only (no `javascript:` / `data:`);
    * pages — valid UTF-8, front matter with a `title`, and they must render.

  `open/1` returns `{:ok, %Bundle{}}` or `{:error, [message]}` with every problem found, so an
  author fixes a bundle in one round.
  """

  alias KeenMarkdown.Frontmatter

  defstruct [:manifest, :doc_set, :nav, :assets, :shared, :variants]

  @type page :: %{slug: String.t(), title: String.t(), content: String.t(), frontmatter: map(), sha: String.t()}
  @type asset :: %{path: String.t(), content: binary(), sha: String.t()}

  # Caps. A docs bundle is markdown plus a few images and data files; these leave a wide margin.
  @max_zip_bytes 100 * 1024 * 1024
  @max_entries 5_000
  @max_entry_bytes 20 * 1024 * 1024
  @max_total_bytes 200 * 1024 * 1024

  @code_re ~r/\A[a-z0-9][a-z0-9-]*\z/
  @variant_re ~r/\A[a-z0-9][a-z0-9._-]*\z/
  @slug_re ~r/\A[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*\z/
  @asset_re ~r/\A[A-Za-z0-9_][A-Za-z0-9._-]*(\/[A-Za-z0-9_][A-Za-z0-9._-]*)*\z/
  @url_re ~r/\A(https?:\/\/[^\s"'<>]+|\/[^\s"'<>]*)\z/i
  @color_re ~r/\A(#[0-9a-fA-F]{3,8}|(rgb|rgba|hsl|hsla|oklch|oklab)\([0-9.,%\s\/a-z-]+\))\z/
  @css_value_re ~r/\A[^;{}<>\\]*\z/
  @ecosystems ~w(npm nuget hex go_module cargo executable)
  @kinds ~w(component guide infrastructure)
  @maturities ~w(stable rc beta alpha nightly)

  @doc "Open a bundle zip (binary). `{:ok, bundle}` or `{:error, [message]}`."
  @spec open(binary()) :: {:ok, %__MODULE__{}} | {:error, [String.t()]}
  def open(zip) when is_binary(zip) do
    with :ok <- check(byte_size(zip) <= @max_zip_bytes, "bundle is larger than #{div(@max_zip_bytes, 1024 * 1024)} MB"),
         {:ok, files} <- extract(zip),
         {:ok, manifest} <- manifest(files),
         files = Map.delete(files, "manifest.json"),
         :ok <- verify_hashes(files, manifest) do
      build(files, manifest)
    end
  end

  # ── zip ────────────────────────────────────────────────────────────────────

  defp extract(zip) do
    case :zip.table(zip) do
      {:ok, table} ->
        entries = for {:zip_file, name, info, _comment, _offset, _comp_size} <- table, do: {to_string(name), info}
        sizes = Enum.map(entries, fn {_n, info} -> elem(info, 1) end)

        errors =
          []
          |> add(length(entries) > @max_entries, "bundle has more than #{@max_entries} files")
          |> add(Enum.sum(sizes) > @max_total_bytes, "bundle unpacks to more than #{div(@max_total_bytes, 1024 * 1024)} MB")
          |> add_all(for {n, info} <- entries, elem(info, 1) > @max_entry_bytes, do: "#{n}: larger than #{div(@max_entry_bytes, 1024 * 1024)} MB")
          |> add_all(for {n, _} <- entries, not String.ends_with?(n, "/"), not safe_path?(n), do: "#{inspect(n)}: unsafe path")
          |> add_all(for {n, c} <- Enum.frequencies(Enum.map(entries, &elem(&1, 0))), c > 1, do: "#{n}: duplicate entry")

        if errors == [] do
          case :zip.unzip(zip, [:memory]) do
            {:ok, list} ->
              {:ok, for({name, bin} <- list, not String.ends_with?(to_string(name), "/"), into: %{}, do: {to_string(name), bin})}

            {:error, reason} ->
              {:error, ["not a readable zip: #{inspect(reason)}"]}
          end
        else
          {:error, Enum.reverse(errors)}
        end

      {:error, reason} ->
        {:error, ["not a readable zip: #{inspect(reason)}"]}
    end
  end

  # A bundle path is relative, forward-slashed, with no empty / `.` / `..` segment.
  defp safe_path?(name) do
    not String.contains?(name, ["\\", "\0", ":"]) and not String.starts_with?(name, "/") and
      Enum.all?(String.split(name, "/"), &(&1 not in ["", ".", ".."]))
  end

  # ── manifest + hashes ──────────────────────────────────────────────────────

  defp manifest(files) do
    with {:ok, bin} <- fetch(files, "manifest.json"),
         {:ok, m} <- json(bin, "manifest.json"),
         :ok <- check(m["format"] == 1, "manifest.json: unsupported format #{inspect(m["format"])} (expected 1)"),
         :ok <- check(is_map(m["files"]), "manifest.json: `files` must be an object"),
         :ok <- check(is_binary(m["contentSha"]), "manifest.json: `contentSha` missing") do
      {:ok, m}
    end
  end

  defp verify_hashes(files, m) do
    listed = Map.keys(m["files"]) |> MapSet.new()
    present = Map.keys(files) |> MapSet.new()

    errors =
      []
      |> add_all(for p <- MapSet.difference(present, listed), do: "#{p}: in the zip but not in manifest.json")
      |> add_all(for p <- MapSet.difference(listed, present), do: "#{p}: in manifest.json but not in the zip")
      |> add_all(
        for {p, bin} <- files, MapSet.member?(listed, p), m["files"][p] != sha(bin), do: "#{p}: sha256 does not match manifest.json"
      )

    errors =
      if errors == [] do
        shas = Map.new(files, fn {p, bin} -> {p, sha(bin)} end)

        errors
        |> add(rollup(shas) != m["contentSha"], "manifest.json: contentSha does not match the files")
        |> add_all(
          for {v, expected} <- m["variantShas"] || %{},
              rollup(Map.filter(shas, fn {p, _} -> String.starts_with?(p, v <> "/") end)) != expected,
              do: "manifest.json: variantShas.#{v} does not match the files"
        )
      else
        errors
      end

    if errors == [], do: :ok, else: {:error, Enum.reverse(errors)}
  end

  @doc "sha256 of `bin` in the bundle's `sha256:<hex>` form."
  def sha(bin), do: "sha256:" <> Base.encode16(:crypto.hash(:sha256, bin), case: :lower)

  @doc """
  The rolled-up hash of a `%{path => sha}` map: sha256 over the `path\\0sha` lines, sorted by
  path and joined with `\\n` — the same rule the CLI uses for `contentSha` / `variantShas`.
  """
  def rollup(shas) do
    shas
    |> Enum.sort_by(&elem(&1, 0))
    |> Enum.map_join("\n", fn {p, s} -> p <> <<0>> <> s end)
    |> sha()
  end

  # ── structure ──────────────────────────────────────────────────────────────

  defp build(files, manifest) do
    with {:ok, ds_bin} <- fetch(files, "doc-set.json"),
         {:ok, ds_json} <- json(ds_bin, "doc-set.json"),
         {:ok, nav_bin} <- fetch(files, "nav.json"),
         {:ok, nav_json} <- json(nav_bin, "nav.json") do
      {doc_set, ds_errors} = doc_set(ds_json)
      bundled = manifest["variants"] || []
      {nav, nav_errors} = nav(nav_json)

      errors =
        ds_errors ++
          nav_errors ++
          check_list(is_list(bundled) and bundled != [] and Enum.all?(bundled, &(&1 in (doc_set[:variants] || []))),
            "manifest.json: `variants` must list doc-set.json variants") ++
          unexpected_files(files, bundled)

      {variants, v_errors} = map_errors(List.wrap(if(is_list(bundled), do: bundled, else: [])), &variant(files, &1))
      {shared_pages, s_errors} = pages(files, "shared/")
      {assets, a_errors} = assets(files, "assets/")

      case errors ++ v_errors ++ s_errors ++ a_errors do
        [] ->
          {:ok,
           %__MODULE__{
             manifest: manifest,
             doc_set: doc_set,
             nav: nav,
             assets: assets,
             shared: %{pages: shared_pages},
             variants: variants
           }}

        all ->
          {:error, all}
      end
    else
      {:error, e} -> {:error, List.wrap(e)}
    end
  end

  # Anything not under a known root (or a bundled variant folder) is a mistake, not a feature.
  defp unexpected_files(files, bundled) do
    roots = ["assets/", "shared/" | Enum.map(List.wrap(bundled), &(to_string(&1) <> "/"))]

    for p <- Map.keys(files),
        p not in ["doc-set.json", "nav.json"],
        not Enum.any?(roots, &String.starts_with?(p, &1)),
        do: "#{p}: unexpected file"
  end

  @ds_keys ~w(code title kind description home packages defaultVariant variants settings)
  defp doc_set(j) when is_map(j) do
    errors =
      unknown_keys(j, @ds_keys, "doc-set.json") ++
        check_list(is_binary(j["code"]) and j["code"] =~ @code_re, "doc-set.json: `code` must match #{Regex.source(@code_re)}") ++
        check_list(nonblank?(j["title"]), "doc-set.json: `title` is required") ++
        check_list(j["kind"] in [nil | @kinds], "doc-set.json: `kind` must be one of #{Enum.join(@kinds, ", ")}") ++
        check_list(opt_string?(j["description"]), "doc-set.json: `description` must be a string") ++
        check_list(j["home"] == nil or (is_binary(j["home"]) and j["home"] =~ @slug_re), "doc-set.json: `home` must be a page slug") ++
        check_list(is_list(j["variants"]) and j["variants"] != [] and Enum.all?(j["variants"], &(is_binary(&1) and &1 =~ @variant_re)),
          "doc-set.json: `variants` must be a non-empty list of variant codes (#{Regex.source(@variant_re)})") ++
        check_list("shared" not in List.wrap(j["variants"]), "doc-set.json: `shared` is reserved for shared/ pages") ++
        check_list(j["defaultVariant"] in List.wrap(j["variants"]), "doc-set.json: `defaultVariant` must be one of `variants`") ++
        packages_errors(j["packages"]) ++
        settings_errors(j["settings"])

    {%{
       code: j["code"],
       title: j["title"],
       kind: j["kind"] || "component",
       description: j["description"],
       home: j["home"],
       packages: j["packages"] || [],
       default_variant: j["defaultVariant"],
       variants: j["variants"],
       settings: j["settings"] || %{}
     }, errors}
  end

  defp doc_set(_), do: {%{}, ["doc-set.json: must be an object"]}

  defp packages_errors(nil), do: []

  defp packages_errors(list) when is_list(list) do
    Enum.flat_map(list, fn
      %{"ecosystem" => e, "name" => n} = p when is_binary(n) ->
        unknown_keys(p, ~w(ecosystem name primary), "doc-set.json packages") ++
          check_list(e in @ecosystems, "doc-set.json: package ecosystem must be one of #{Enum.join(@ecosystems, ", ")}") ++
          check_list(p["primary"] in [nil, true, false], "doc-set.json: package `primary` must be a boolean")

      _ ->
        ["doc-set.json: each package needs `ecosystem` and `name`"]
    end)
  end

  defp packages_errors(_), do: ["doc-set.json: `packages` must be a list"]

  # The settings blob reaches the page shell (links, <head> tags, inline CSS), so only the keys the
  # renderer reads are allowed, each with a bounded shape.
  @settings_keys ~w(author site_url repository theme layout header_links footer social head_assets generator)
  defp settings_errors(nil), do: []

  defp settings_errors(s) when is_map(s) do
    unknown_keys(s, @settings_keys, "settings") ++
      check_list(opt_string?(s["author"]), "settings.author must be a string") ++
      url_errors(s["site_url"], "settings.site_url") ++
      url_errors(s["repository"], "settings.repository") ++
      check_list(s["generator"] in [nil, true, false], "settings.generator must be a boolean") ++
      theme_errors(s["theme"]) ++
      layout_errors(s["layout"]) ++
      link_list_errors(s["header_links"], ~w(label url icon), "settings.header_links") ++
      footer_errors(s["footer"]) ++
      link_list_errors(s["social"], ~w(icon url name), "settings.social") ++
      head_assets_errors(s["head_assets"])
  end

  defp settings_errors(_), do: ["doc-set.json: `settings` must be an object"]

  defp theme_errors(nil), do: []

  defp theme_errors(t) when is_map(t) do
    unknown_keys(t, ~w(id accent logo favicon vars), "settings.theme") ++
      check_list(t["id"] == nil or (is_binary(t["id"]) and t["id"] =~ @code_re), "settings.theme.id must be a theme id") ++
      check_list(t["accent"] == nil or (is_binary(t["accent"]) and t["accent"] =~ @color_re), "settings.theme.accent must be a CSS colour") ++
      asset_ref_errors(t["logo"], "settings.theme.logo") ++
      asset_ref_errors(t["favicon"], "settings.theme.favicon") ++
      case t["vars"] do
        nil ->
          []

        v when is_map(v) ->
          for {k, val} <- v, not (k =~ ~r/\A[a-z0-9-]+\z/ and is_binary(val) and val =~ @css_value_re), do: "settings.theme.vars.#{k}: invalid name or value"

        _ ->
          ["settings.theme.vars must be an object"]
      end
  end

  defp theme_errors(_), do: ["settings.theme must be an object"]

  defp layout_errors(nil), do: []

  defp layout_errors(l) when is_map(l) do
    unknown_keys(l, ~w(container content), "settings.layout") ++
      check_list(KeenDocs.Web.LayoutWidth.valid?("container", l["container"]) or l["container"] == nil, "settings.layout.container is not a known width") ++
      check_list(KeenDocs.Web.LayoutWidth.valid?("content", l["content"]) or l["content"] == nil, "settings.layout.content is not a known width")
  end

  defp layout_errors(_), do: ["settings.layout must be an object"]

  defp footer_errors(nil), do: []

  defp footer_errors(f) when is_map(f) do
    unknown_keys(f, ~w(copyright links), "settings.footer") ++
      check_list(opt_string?(f["copyright"]), "settings.footer.copyright must be a string") ++
      link_list_errors(f["links"], ~w(label url), "settings.footer.links")
  end

  defp footer_errors(_), do: ["settings.footer must be an object"]

  defp link_list_errors(nil, _keys, _where), do: []

  defp link_list_errors(list, keys, where) when is_list(list) do
    Enum.flat_map(list, fn
      l when is_map(l) ->
        unknown_keys(l, keys, where) ++
          url_errors(l["url"], "#{where}.url", required: true) ++
          for(k <- keys -- ["url"], not opt_string?(l[k]), do: "#{where}.#{k} must be a string")

      _ ->
        ["#{where}: each entry must be an object"]
    end)
  end

  defp link_list_errors(_, _keys, where), do: ["#{where} must be a list"]

  defp head_assets_errors(nil), do: []

  defp head_assets_errors(list) when is_list(list) do
    Enum.flat_map(list, fn
      a when is_binary(a) -> url_errors(a, "settings.head_assets")
      %{"src" => src} = a -> unknown_keys(a, ~w(src type), "settings.head_assets") ++ url_errors(src, "settings.head_assets.src")
      %{"href" => href} = a -> unknown_keys(a, ~w(href rel), "settings.head_assets") ++ url_errors(href, "settings.head_assets.href")
      _ -> ["settings.head_assets: each entry is a URL or an object with `src` or `href`"]
    end)
  end

  defp head_assets_errors(_), do: ["settings.head_assets must be a list"]

  # An asset reference in settings: a URL, or `assets/<path>` (served from the set's assets).
  defp asset_ref_errors(nil, _where), do: []
  defp asset_ref_errors("assets/" <> rest, where), do: check_list(rest =~ @asset_re, "#{where}: invalid asset path")
  defp asset_ref_errors(v, where), do: url_errors(v, where, required: true)

  defp url_errors(v, where, opts \\ [])
  defp url_errors(nil, where, opts), do: if(opts[:required], do: ["#{where} is required"], else: [])
  defp url_errors(v, where, _opts) when is_binary(v), do: check_list(v =~ @url_re, "#{where}: #{inspect(v)} must be an http(s):// or site-relative URL")
  defp url_errors(_v, where, _opts), do: ["#{where} must be a string"]

  # ── variants, pages, assets ────────────────────────────────────────────────

  @variant_keys ~w(title maturity appliesTo sortOrder hidden)
  defp variant(files, code) when is_binary(code) do
    prefix = code <> "/"

    case fetch(files, prefix <> "variant.json") do
      {:ok, bin} ->
        case json(bin, prefix <> "variant.json") do
          {:ok, j} when is_map(j) ->
            {applies, a_errors} = applies_to(j["appliesTo"], prefix <> "variant.json")

            errors =
              unknown_keys(j, @variant_keys, prefix <> "variant.json") ++
                check_list(opt_string?(j["title"]), "#{prefix}variant.json: `title` must be a string") ++
                check_list(j["maturity"] in [nil | @maturities], "#{prefix}variant.json: `maturity` must be one of #{Enum.join(@maturities, ", ")}") ++
                check_list(j["sortOrder"] == nil or is_integer(j["sortOrder"]), "#{prefix}variant.json: `sortOrder` must be an integer") ++
                check_list(j["hidden"] in [nil, true, false], "#{prefix}variant.json: `hidden` must be a boolean") ++
                a_errors

            {pages, p_errors} = pages(files, prefix, exclude: prefix <> "assets/")
            {assets, as_errors} = assets(files, prefix <> "assets/")

            {%{
               code: code,
               title: j["title"],
               maturity: j["maturity"],
               applies_to: applies,
               sort_order: j["sortOrder"],
               hidden: j["hidden"] == true,
               sha: files_manifest_sha(files, prefix),
               pages: pages,
               assets: assets
             }, errors ++ p_errors ++ as_errors}

          {:ok, _} ->
            {nil, ["#{prefix}variant.json: must be an object"]}

          {:error, e} ->
            {nil, e}
        end

      {:error, e} ->
        {nil, e}
    end
  end

  defp variant(_files, code), do: {nil, ["manifest.json: variant #{inspect(code)} is not a string"]}

  # The rolled-up sha of a variant's files — stored on doc_variant.content_sha.
  defp files_manifest_sha(files, prefix) do
    files
    |> Map.filter(fn {p, _} -> String.starts_with?(p, prefix) end)
    |> Map.new(fn {p, bin} -> {p, sha(bin)} end)
    |> rollup()
  end

  defp pages(files, prefix, opts \\ []) do
    exclude = opts[:exclude]

    files
    |> Enum.filter(fn {p, _} ->
      String.starts_with?(p, prefix) and String.ends_with?(p, ".md") and !(exclude && String.starts_with?(p, exclude))
    end)
    |> Enum.sort_by(&elem(&1, 0))
    |> map_errors(fn {p, bin} -> page(p, String.replace_prefix(p, prefix, "") |> String.replace_suffix(".md", ""), bin) end)
    |> then(fn {pages, errors} ->
      # Non-.md files directly in a page folder (outside assets/) have nowhere to go.
      stray =
        for {p, _} <- files,
            String.starts_with?(p, prefix),
            not String.ends_with?(p, ".md"),
            p != prefix <> "variant.json",
            !(exclude && String.starts_with?(p, exclude)),
            do: "#{p}: only .md pages (and variant.json) belong here; put other files in assets/"

      {pages, errors ++ stray}
    end)
  end

  defp page(path, slug, bin) do
    cond do
      not (slug =~ @slug_re) ->
        {nil, ["#{path}: slug #{inspect(slug)} must be lowercase (#{Regex.source(@slug_re)})"]}

      not String.valid?(bin) ->
        {nil, ["#{path}: not valid UTF-8"]}

      true ->
        {fm, _body} = Frontmatter.split(bin)
        title = fm["title"]

        render_error =
          try do
            KeenMarkdown.render(bin)
            nil
          rescue
            e -> "#{path}: does not render — #{Exception.message(e)}"
          end

        errors =
          check_list(nonblank?(title), "#{path}: front matter needs a `title`") ++ List.wrap(render_error)

        {%{slug: slug, title: title, content: bin, frontmatter: fm, sha: sha(bin)}, errors}
    end
  end

  defp assets(files, prefix) do
    files
    |> Enum.filter(fn {p, _} -> String.starts_with?(p, prefix) end)
    |> Enum.sort_by(&elem(&1, 0))
    |> map_errors(fn {p, bin} ->
      rel = String.replace_prefix(p, prefix, "")

      cond do
        not (rel =~ @asset_re) -> {nil, ["#{p}: invalid asset path"]}
        KeenDocs.Publish.AssetTypes.content_type(rel) == nil -> {nil, ["#{p}: file type not allowed (see KeenDocs.Publish.AssetTypes)"]}
        true -> {%{path: rel, content: bin, sha: sha(bin)}, []}
      end
    end)
  end

  # ── appliesTo: npm-style ranges → half-open {range, from, to} ──────────────

  @doc """
  Expand npm-style ranges into the `[{range, from, to}]` half-open bounds `doc_variant.applies_to`
  stores (DESIGN §8). Supports `^x.y.z`, `~x.y.z`, `x.y.z`, `x.y.z-pre*`, `x.x` / `x.*`, `x.y.x`.
  """
  def applies_to(nil, _where), do: {nil, []}

  def applies_to(list, where) when is_list(list) do
    {ranges, errors} = map_errors(list, &expand_range(&1, where))
    {ranges, errors}
  end

  def applies_to(_, where), do: {nil, ["#{where}: `appliesTo` must be a list of ranges"]}

  defp expand_range(r, where) when is_binary(r) do
    case parse_range(String.trim(r)) do
      {:ok, from, to} -> {%{"range" => r, "from" => from, "to" => to}, []}
      :error -> {nil, ["#{where}: unsupported range #{inspect(r)}"]}
    end
  end

  defp expand_range(r, where), do: {nil, ["#{where}: range #{inspect(r)} must be a string"]}

  defp parse_range("^" <> v) do
    with {:ok, {ma, mi, pa}} <- semver(v) do
      cond do
        ma > 0 -> {:ok, v3(ma, mi, pa), v3(ma + 1, 0, 0)}
        mi > 0 -> {:ok, v3(0, mi, pa), v3(0, mi + 1, 0)}
        true -> {:ok, v3(0, 0, pa), v3(0, 0, pa + 1)}
      end
    end
  end

  defp parse_range("~" <> v) do
    with {:ok, {ma, mi, pa}} <- semver(v), do: {:ok, v3(ma, mi, pa), v3(ma, mi + 1, 0)}
  end

  defp parse_range(v) do
    cond do
      m = Regex.run(~r/\A(\d+)\.[x*](\.[x*])?\z/, v) ->
        ma = String.to_integer(Enum.at(m, 1))
        {:ok, v3(ma, 0, 0), v3(ma + 1, 0, 0)}

      m = Regex.run(~r/\A(\d+)\.(\d+)\.[x*]\z/, v) ->
        [ma, mi] = m |> Enum.drop(1) |> Enum.map(&String.to_integer/1)
        {:ok, v3(ma, mi, 0), v3(ma, mi + 1, 0)}

      true ->
        with {:ok, {ma, mi, pa}} <- semver(String.replace_suffix(v, "*", "")), do: {:ok, v3(ma, mi, pa), v3(ma, mi, pa + 1)}
    end
  end

  # x.y.z with an optional pre-release suffix (ignored for containment, as resolve_doc_variant does).
  defp semver(v) do
    case Regex.run(~r/\A(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.-]*)?\z/, v) do
      [_, ma, mi, pa | _] -> {:ok, {String.to_integer(ma), String.to_integer(mi), String.to_integer(pa)}}
      _ -> :error
    end
  end

  defp v3(ma, mi, pa), do: "#{ma}.#{mi}.#{pa}"

  # ── nav.json → flat, ordered node list ─────────────────────────────────────

  @doc false
  def nav(list) when is_list(list) do
    {nodes, errors, _} = nav_level(list, "")
    {nodes, errors}
  end

  def nav(_), do: {[], ["nav.json: must be a list"]}

  # Each node gets a node path built from its label (slugified) under its parent; siblings that
  # slugify the same get a numeric suffix. Array order is the sort order.
  defp nav_level(items, parent) do
    items
    |> Enum.with_index()
    |> Enum.reduce({[], [], %{}}, fn {item, i}, {nodes, errors, seen} ->
      {code, seen} = unique_code(node_code(item), seen)
      path = if parent == "", do: code, else: parent <> "/" <> code
      {n, e} = nav_node(item, path, i)
      {child_nodes, child_errors} = if is_map(item) and is_list(item["items"]), do: nav_children(item["items"], path), else: {[], []}
      {nodes ++ List.wrap(n) ++ child_nodes, errors ++ e ++ child_errors, seen}
    end)
  end

  defp nav_children(items, path) do
    {n, e, _} = nav_level(items, path)
    {n, e}
  end

  defp node_code(%{"section" => s}) when is_binary(s), do: slugify(s)
  defp node_code(%{"label" => l}) when is_binary(l), do: slugify(l)
  defp node_code(_), do: "node"

  defp unique_code(code, seen) do
    n = Map.get(seen, code, 0)
    {if(n == 0, do: code, else: "#{code}_#{n + 1}"), Map.put(seen, code, n + 1)}
  end

  defp slugify(s) do
    case s |> String.downcase() |> String.replace(~r/[^a-z0-9]+/u, "_") |> String.trim("_") do
      "" -> "node"
      c -> c
    end
  end

  defp nav_node(%{"section" => label} = n, path, i) when is_binary(label) do
    errors =
      unknown_keys(n, ~w(section items), "nav.json section #{inspect(label)}") ++
        check_list(is_list(n["items"]), "nav.json: section #{inspect(label)} needs an `items` list")

    {%{path: path, label: label, section: true, page: nil, variant: nil, url: nil, sort: i}, errors}
  end

  defp nav_node(%{"label" => label, "page" => page} = n, path, i) when is_binary(label) and is_binary(page) do
    {variant, slug} =
      case page do
        "shared:" <> s -> {"shared", s}
        s -> {nil, s}
      end

    errors =
      unknown_keys(n, ~w(label page), "nav.json #{inspect(label)}") ++
        check_list(slug =~ @slug_re, "nav.json #{inspect(label)}: invalid page #{inspect(page)}")

    {%{path: path, label: label, section: false, page: slug, variant: variant, url: nil, sort: i}, errors}
  end

  defp nav_node(%{"label" => label, "url" => url} = n, path, i) when is_binary(label) do
    errors = unknown_keys(n, ~w(label url), "nav.json #{inspect(label)}") ++ url_errors(url, "nav.json #{inspect(label)}.url", required: true)
    {%{path: path, label: label, section: false, page: nil, variant: nil, url: url, sort: i}, errors}
  end

  defp nav_node(other, _path, _i),
    do: {nil, ["nav.json: #{inspect(other, limit: 5)} is not a section ({section, items}), page ({label, page}) or link ({label, url})"]}

  # ── helpers ────────────────────────────────────────────────────────────────

  defp fetch(files, path) do
    case Map.fetch(files, path) do
      {:ok, bin} -> {:ok, bin}
      :error -> {:error, ["#{path}: missing"]}
    end
  end

  defp json(bin, where) do
    case Jason.decode(bin) do
      {:ok, v} -> {:ok, v}
      {:error, e} -> {:error, ["#{where}: invalid JSON — #{Exception.message(e)}"]}
    end
  end

  defp unknown_keys(map, allowed, where) when is_map(map),
    do: for(k <- Map.keys(map), k not in allowed, do: "#{where}: unknown key #{inspect(k)}")

  defp unknown_keys(_map, _allowed, _where), do: []

  defp map_errors(list, fun) do
    {items, errors} = Enum.reduce(list, {[], []}, fn x, {is, es} -> {i, e} = fun.(x); {[i | is], es ++ e} end)
    {items |> Enum.reverse() |> Enum.reject(&is_nil/1), errors}
  end

  defp check(true, _msg), do: :ok
  defp check(_, msg), do: {:error, [msg]}

  defp check_list(true, _msg), do: []
  defp check_list(_, msg), do: [msg]

  defp add(errors, true, msg), do: [msg | errors]
  defp add(errors, _, _msg), do: errors

  defp add_all(errors, msgs), do: Enum.reverse(msgs) ++ errors

  defp nonblank?(v), do: is_binary(v) and String.trim(v) != ""
  defp opt_string?(v), do: v == nil or is_binary(v)
end
