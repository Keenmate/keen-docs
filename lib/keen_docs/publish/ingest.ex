defmodule KeenDocs.Publish.Ingest do
  @moduledoc """
  Writes a validated `KeenDocs.Publish.Bundle` into the content database — the server half of
  `keendocs publish` (`docs/content-bundle.md` §3).

  Everything happens in **one transaction**, so a publish lands whole or not at all:

    1. the doc set (identity + settings) and its packages;
    2. the set-wide `assets/`, the `shared/` pages, then every bundled variant — each diffed
       against what is stored: an unchanged sha writes nothing, a new or changed file is
       ensured, and a page or asset the bundle no longer has is **deleted** (a published
       variant is authoritative). Variants not in the bundle are left alone;
    3. the nav — checked against the pages that now exist, then replaced as a whole when it
       differs.

  A dry run does all of it and rolls back, so its report is exactly what a real publish would
  do. Blobs are never deleted here (other variants may share them); that is
  `delete_unreferenced_content_blobs`, a separate maintenance job.
  """

  alias KeenDocs.{Content, Repo}
  alias KeenDocs.Publish.Bundle

  @tenant 1

  @doc """
  Ingest `bundle`. Options: `:dry_run` (roll back), `:created_by` (audit name, default
  `"keendocs"`). `{:ok, report}` or `{:error, [message]}` for problems only visible against
  the database (e.g. a nav page that no variant has).
  """
  @spec run(%Bundle{}, keyword()) :: {:ok, map()} | {:error, [String.t()]}
  def run(%Bundle{} = b, opts \\ []) do
    ctx = %{by: opts[:created_by] || "keendocs", cid: b.manifest["contentSha"], set: b.doc_set.code}
    dry = opts[:dry_run] == true

    result =
      Repo.transaction(fn ->
        report = write(b, ctx)
        if dry, do: Repo.rollback({:dry_run, report}), else: report
      end)

    case result do
      {:ok, report} -> {:ok, Map.put(report, :dry_run, false)}
      {:error, {:dry_run, report}} -> {:ok, Map.put(report, :dry_run, true)}
      {:error, {:invalid, errors}} -> {:error, errors}
    end
  end

  defp write(b, ctx) do
    ds = b.doc_set
    before = Content.one(Content.get_doc_set(ds.code))

    Content.rows(Content.ensure_doc_set(ctx.by, ctx.cid, ds.code, ds.title, ds.kind, ds.description, ds.home, ds.settings, @tenant))

    for p <- ds.packages,
        do: Content.rows(Content.ensure_doc_set_package(ctx.by, ctx.cid, ds.code, p["ecosystem"], p["name"], p["primary"] == true, @tenant))

    set_changed? =
      before == nil or
        {before.title, before.kind_code, before.description, before.home_slug, before.settings} !=
          {ds.title, ds.kind, ds.description, ds.home, ds.settings}

    set_assets = sync_assets(ctx, nil, b.assets)
    shared = sync_shared(ctx, b.shared.pages)
    variants = Map.new(b.variants, fn v -> {v.code, sync_variant(ctx, v, v.code == ds.default_variant)} end)
    ensure_default(ctx, ds.default_variant, Map.has_key?(variants, ds.default_variant))
    nav = sync_nav(ctx, b.nav)

    changed? =
      set_changed? or changed?(set_assets) or (shared != nil and shared.verdict == "updated") or nav.changed or
        Enum.any?(variants, fn {_, v} -> v.verdict == "updated" end)

    %{
      verdict: if(changed?, do: "updated", else: "unchanged"),
      doc_set: ds.code,
      assets: set_assets,
      shared: shared,
      variants: variants,
      nav: nav
    }
  end

  # ── variants ───────────────────────────────────────────────────────────────

  defp sync_variant(ctx, v, default?) do
    before = Enum.find(Content.rows(Content.list_doc_variants(ctx.set)), &(&1.code == v.code))

    Content.rows(
      Content.ensure_doc_variant(ctx.by, ctx.cid, ctx.set, v.code, v.title, default?, not v.hidden, v.sort_order || 0, v.maturity, v.applies_to, v.sha, @tenant)
    )

    meta_changed? =
      before == nil or
        {before.title, before.is_default, before.show_in_path, before.maturity_code, before.applies_to} !=
          {v.title, default?, not v.hidden, v.maturity, v.applies_to}

    pages = sync_pages(ctx, v.code, v.pages)
    assets = sync_assets(ctx, v.code, v.assets)

    %{verdict: if(meta_changed? or changed?(pages) or changed?(assets), do: "updated", else: "unchanged"), pages: pages, assets: assets}
  end

  # shared/ is the set's doc-set-wide pages. It is authoritative like a variant, but only exists
  # once there is something in it.
  defp sync_shared(ctx, pages) do
    exists? = Enum.any?(Content.rows(Content.list_doc_variants(ctx.set)), &(&1.code == "shared"))

    if pages == [] and not exists? do
      nil
    else
      Content.rows(Content.ensure_doc_variant(ctx.by, ctx.cid, ctx.set, "shared", "shared", false, false, 0, nil, nil, nil, @tenant))
      p = sync_pages(ctx, "shared", pages)
      %{verdict: if(changed?(p), do: "updated", else: "unchanged"), pages: p}
    end
  end

  # Re-publishing only another line must not lose the default: when the default variant isn't in
  # this bundle it has to exist already, and it keeps (or regains) the flag.
  defp ensure_default(_ctx, _code, true), do: :ok

  defp ensure_default(ctx, code, false) do
    if Enum.any?(Content.rows(Content.list_doc_variants(ctx.set)), &(&1.code == code)) do
      Content.rows(Content.ensure_doc_variant(ctx.by, ctx.cid, ctx.set, code, nil, true, nil, nil, nil, nil, nil, @tenant))
      :ok
    else
      Repo.rollback({:invalid, ["doc-set.json: defaultVariant #{inspect(code)} is neither in this bundle nor already published"]})
    end
  end

  # ── pages + assets: diff by sha, write the difference, prune the rest ──────

  defp sync_pages(ctx, variant, pages) do
    existing = Map.new(Content.rows(Content.list_documents(ctx.set, variant)), &{&1.slug, &1})
    wanted = MapSet.new(pages, & &1.slug)

    {stored, unchanged} =
      Enum.reduce(pages, {0, 0}, fn p, {s, u} ->
        case existing[p.slug] do
          %{content_sha: sha, title: title} when sha == p.sha and title == p.title ->
            {s, u + 1}

          _ ->
            Content.rows(Content.ensure_document(ctx.by, ctx.cid, ctx.set, variant, p.slug, p.title, p.content, p.frontmatter, nil, nil, @tenant))
            {s + 1, u}
        end
      end)

    removed =
      for slug <- Map.keys(existing), not MapSet.member?(wanted, slug) do
        Content.rows(Content.delete_document(ctx.by, ctx.cid, ctx.set, variant, slug, @tenant))
        slug
      end

    %{stored: stored, unchanged: unchanged, removed: length(removed)}
  end

  defp sync_assets(ctx, variant, assets) do
    existing = Map.new(Content.rows(Content.list_doc_assets(ctx.set, variant)), &{&1.path, &1.content_sha})
    wanted = MapSet.new(assets, & &1.path)

    {stored, unchanged} =
      Enum.reduce(assets, {0, 0}, fn a, {s, u} ->
        if existing[a.path] == a.sha do
          {s, u + 1}
        else
          Content.rows(Content.ensure_doc_asset(ctx.by, ctx.cid, ctx.set, variant, a.path, a.content, @tenant))
          {s + 1, u}
        end
      end)

    removed =
      for path <- Map.keys(existing), not MapSet.member?(wanted, path) do
        Content.rows(Content.delete_doc_asset(ctx.by, ctx.cid, ctx.set, variant, path, @tenant))
        path
      end

    %{stored: stored, unchanged: unchanged, removed: length(removed)}
  end

  defp changed?(%{stored: s, removed: r}), do: s > 0 or r > 0

  # ── nav ────────────────────────────────────────────────────────────────────

  defp sync_nav(ctx, nodes) do
    check_nav_targets(ctx, nodes)

    current =
      Enum.map(Content.rows(Content.get_doc_nav(ctx.set)), &{&1.level, &1.label, &1.slug, &1.variant_code, &1.url, &1.is_section})

    wanted =
      Enum.map(nodes, &{length(String.split(&1.path, "/")), &1.label, &1.page, &1.variant, &1.url, &1.section})

    if current == wanted do
      %{nodes: length(nodes), changed: false}
    else
      Content.rows(Content.delete_doc_nav(ctx.by, ctx.cid, ctx.set, @tenant))

      for n <- nodes do
        Content.rows(Content.ensure_doc_nav(ctx.by, ctx.cid, ctx.set, n.path, n.label, n.page, n.sort, n.section, n.variant, n.url, @tenant))
      end

      %{nodes: length(nodes), changed: true}
    end
  end

  # A nav page must exist once the bundle is written: a `shared:` leaf in shared/, any other leaf
  # in at least one variant (published now or earlier — a --variant publish carries only one line).
  defp check_nav_targets(ctx, nodes) do
    variants = Content.rows(Content.list_doc_variants(ctx.set))

    slugs = fn code -> Content.rows(Content.list_documents(ctx.set, code)) |> MapSet.new(& &1.slug) end

    shared = if Enum.any?(variants, &(&1.code == "shared")), do: slugs.("shared"), else: MapSet.new()

    versioned =
      variants
      |> Enum.reject(&(&1.code == "shared"))
      |> Enum.reduce(MapSet.new(), &MapSet.union(&2, slugs.(&1.code)))

    errors =
      for n <- nodes, n.page do
        pool = if n.variant == "shared", do: shared, else: versioned
        if MapSet.member?(pool, n.page), do: nil, else: "nav.json #{inspect(n.label)}: page #{inspect(n.page)} does not exist#{if n.variant, do: " in shared/", else: " in any variant"}"
      end
      |> Enum.reject(&is_nil/1)

    if errors != [], do: Repo.rollback({:invalid, errors})
  end
end
