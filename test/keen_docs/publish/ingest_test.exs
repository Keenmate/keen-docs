defmodule KeenDocs.Publish.IngestTest do
  # Writes to the shared dev/test database under its own doc set code, cleaned up afterwards.
  use ExUnit.Case, async: false

  alias KeenDocs.BundleFixture, as: F
  alias KeenDocs.Content
  alias KeenDocs.Publish.{Bundle, Ingest}

  @code "ingest-test-set"

  setup do
    F.delete_doc_set!(@code)
    on_exit(fn -> F.delete_doc_set!(@code) end)
    :ok
  end

  defp publish(files, opts \\ []) do
    {:ok, bundle} = Bundle.open(F.zip(files, Keyword.take(opts, [:variants])))
    Ingest.run(bundle, Keyword.drop(opts, [:variants]))
  end

  defp files, do: F.with_code(F.files(), @code)
  defp slugs(variant), do: Content.rows(Content.list_documents(@code, variant)) |> Enum.map(& &1.slug)

  test "first publish writes everything; re-publishing the same bundle writes nothing" do
    {:ok, r} = publish(files())

    assert r.verdict == "updated"
    assert r.variants["2.x"].pages == %{stored: 3, unchanged: 0, removed: 0}
    assert r.variants["1.x"].pages == %{stored: 2, unchanged: 0, removed: 0}
    assert r.shared.pages.stored == 1
    assert r.assets.stored == 1
    assert r.nav == %{nodes: 7, changed: true}

    assert slugs("2.x") == ["features/basic", "features/data", "index"]
    assert Content.one(Content.get_default_variant(@code)).code == "2.x"
    assert Content.one(Content.get_doc_asset(@code, "2.x", "data/items.json")).content =~ "Alpha (v2)"
    assert Enum.any?(Content.rows(Content.get_doc_nav(@code)), &(&1.url == "https://github.com/keenmate/keen-docs"))

    {:ok, again} = publish(files())
    assert again.verdict == "unchanged"
    assert again.variants["2.x"].pages == %{stored: 0, unchanged: 3, removed: 0}
    assert again.nav.changed == false
  end

  test "a bundle without shared/ re-publishes as unchanged" do
    no_shared =
      files()
      |> Map.reject(fn {p, _} -> String.starts_with?(p, "shared/") end)
      |> Map.update!("nav.json", fn bin ->
        bin
        |> Jason.decode!()
        |> Enum.map(fn s -> Map.update!(s, "items", &Enum.reject(&1, fn i -> i["page"] == "shared:changelog" end)) end)
        |> Jason.encode!()
      end)

    {:ok, first} = publish(no_shared)
    assert first.verdict == "updated"
    assert first.shared == nil

    {:ok, again} = publish(no_shared)
    assert again.verdict == "unchanged"
  end

  test "a page the bundle no longer has is pruned; a changed page is re-stored" do
    {:ok, _} = publish(files())

    changed =
      files()
      |> Map.delete("2.x/features/basic.md")
      |> Map.update!("nav.json", fn bin ->
        bin |> Jason.decode!() |> Enum.map(fn
          %{"section" => "Features"} = s -> Map.update!(s, "items", &Enum.reject(&1, fn i -> i["page"] == "features/basic" end))
          n -> n
        end) |> Jason.encode!()
      end)
      |> Map.update!("2.x/index.md", &(&1 <> "\nOne more line.\n"))

    {:ok, r} = publish(changed)
    assert r.variants["2.x"].pages == %{stored: 1, unchanged: 1, removed: 1}
    # 1.x still has its own copy of features/basic, so the nav leaf stays valid there
    assert r.variants["1.x"].verdict == "unchanged"
    assert slugs("2.x") == ["features/data", "index"]
  end

  test "a dry run reports the changes and writes nothing" do
    {:ok, r} = publish(files(), dry_run: true)
    assert r.dry_run
    assert r.variants["2.x"].pages.stored == 3
    assert Content.rows(Content.list_doc_variants(@code)) == []
  end

  test "publishing one line leaves the others alone and keeps the default" do
    {:ok, _} = publish(files())
    only_v1 = files() |> Map.reject(fn {p, _} -> String.starts_with?(p, "2.x/") end)

    {:ok, r} = publish(only_v1, variants: ["1.x"])
    assert Map.keys(r.variants) == ["1.x"]
    assert slugs("2.x") == ["features/basic", "features/data", "index"]
    assert Content.one(Content.get_default_variant(@code)).code == "2.x"
  end

  test "a nav page that no variant has fails the whole publish" do
    bad = Map.update!(files(), "nav.json", fn bin -> bin |> Jason.decode!() |> Kernel.++([%{"label" => "Ghost", "page" => "ghost"}]) |> Jason.encode!() end)

    assert {:error, [msg]} = publish(bad)
    assert msg =~ ~s(page "ghost" does not exist)
    assert Content.rows(Content.list_doc_variants(@code)) == []
  end
end
