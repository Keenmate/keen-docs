defmodule KeenDocs.BundleFixture do
  @moduledoc """
  Packs a content bundle the way `keendocs pack` does (the zip contract in
  `docs/content-bundle.md` §2), so tests can feed `KeenDocs.Publish.Bundle` / the upload API
  without the Node CLI. Start from `files/0` (the example repo's docs/ folder as a
  `%{path => binary}` map), change what a test needs, then `zip/2`.
  """

  alias KeenDocs.Publish.Bundle

  @example Path.expand("../../examples/example-component/docs", __DIR__)

  @doc "The example bundle's files, `%{bundle_path => binary}`."
  def files(dir \\ @example) do
    for path <- Path.wildcard(Path.join(dir, "**/*")), File.regular?(path), into: %{} do
      {Path.relative_to(path, dir), File.read!(path)}
    end
  end

  @doc "Re-code the example's doc set (so a test never touches a manually published copy)."
  def with_code(files, code) do
    Map.update!(files, "doc-set.json", fn bin -> bin |> Jason.decode!() |> Map.put("code", code) |> Jason.encode!() end)
  end

  @doc """
  Zip `files` with a generated manifest.json. `opts[:variants]` defaults to doc-set.json's list;
  `opts[:manifest]` is merged over the generated manifest (to forge a bad one).
  """
  def zip(files, opts \\ []) do
    variants = opts[:variants] || (files["doc-set.json"] |> Jason.decode!() |> Map.get("variants"))
    shas = Map.new(files, fn {p, bin} -> {p, Bundle.sha(bin)} end)

    variant_shas =
      for v <- variants ++ ["shared"],
          sub = Map.filter(shas, fn {p, _} -> String.starts_with?(p, v <> "/") end),
          sub != %{},
          into: %{},
          do: {v, Bundle.rollup(sub)}

    manifest =
      Map.merge(
        %{
          "format" => 1,
          "cliVersion" => "0.1.0",
          "docSet" => files["doc-set.json"] |> Jason.decode!() |> Map.get("code"),
          "variants" => variants,
          "files" => shas,
          "contentSha" => Bundle.rollup(shas),
          "variantShas" => variant_shas
        },
        opts[:manifest] || %{}
      )

    entries =
      files
      |> Map.put("manifest.json", Jason.encode!(manifest))
      |> Enum.sort()
      |> Enum.map(fn {p, bin} -> {String.to_charlist(p), bin} end)

    {:ok, {_name, zip}} = :zip.create(~c"bundle.zip", entries, [:memory])
    zip
  end

  @doc "Delete every row of doc set `code` (test cleanup) and the blobs only it used."
  def delete_doc_set!(code) do
    for sql <- [
          "delete from public.doc_asset a using public.doc_set s where a.doc_set_id = s.doc_set_id and s.code = $1",
          "delete from public.document d using public.doc_variant v, public.doc_set s where d.doc_variant_id = v.doc_variant_id and v.doc_set_id = s.doc_set_id and s.code = $1",
          "delete from public.doc_nav n using public.doc_set s where n.doc_set_id = s.doc_set_id and s.code = $1",
          "delete from public.doc_variant v using public.doc_set s where v.doc_set_id = s.doc_set_id and s.code = $1",
          "delete from public.doc_set_package p using public.doc_set s where p.doc_set_id = s.doc_set_id and s.code = $1",
          "delete from public.doc_set where code = $1"
        ],
        do: KeenDocs.Repo.query!(sql, [code])

    KeenDocs.Repo.query!("select * from public.delete_unreferenced_content_blobs('test', 'cleanup')", [])
    :ok
  end
end
