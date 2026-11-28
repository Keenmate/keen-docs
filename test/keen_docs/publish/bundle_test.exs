defmodule KeenDocs.Publish.BundleTest do
  use ExUnit.Case, async: true

  alias KeenDocs.BundleFixture, as: F
  alias KeenDocs.Publish.Bundle

  defp open(files, opts \\ []), do: Bundle.open(F.zip(files, opts))

  defp errors(files, opts \\ []) do
    {:error, errors} = open(files, opts)
    Enum.join(errors, "\n")
  end

  defp put_json(files, path, fun), do: Map.update!(files, path, &(&1 |> Jason.decode!() |> fun.() |> Jason.encode!()))

  test "the example bundle opens: variants, nested slugs, shared pages, assets, nav" do
    {:ok, b} = open(F.files())

    assert b.doc_set.code == "example-component"
    assert b.doc_set.default_variant == "2.x"
    assert Enum.map(b.variants, & &1.code) == ["2.x", "1.x"]

    v2 = Enum.find(b.variants, &(&1.code == "2.x"))
    assert Enum.map(v2.pages, & &1.slug) == ["features/basic", "features/data", "index"]
    assert Enum.find(v2.pages, &(&1.slug == "index")).title == "Overview"
    assert Enum.map(v2.assets, & &1.path) == ["data/items.json"]
    assert v2.applies_to == [%{"range" => "^2.0.0", "from" => "2.0.0", "to" => "3.0.0"}]

    assert Enum.map(b.shared.pages, & &1.slug) == ["changelog"]
    assert Enum.map(b.assets, & &1.path) == ["logo.svg"]

    assert [
             %{path: "project", section: true},
             %{path: "project/overview", page: "index", variant: nil},
             %{path: "project/changelog", page: "changelog", variant: "shared"},
             %{path: "project/source", url: "https://github.com/keenmate/keen-docs"},
             %{path: "features", section: true},
             %{path: "features/basic_usage", page: "features/basic"},
             %{path: "features/data_loading", page: "features/data"}
           ] = b.nav
  end

  test "a file whose bytes don't match the manifest is rejected" do
    files = F.files()
    zip = F.zip(files)
    {:ok, entries} = :zip.unzip(zip, [:memory])

    tampered =
      Enum.map(entries, fn
        {~c"2.x/index.md", _} -> {~c"2.x/index.md", "---\ntitle: Evil\n---\n"}
        e -> e
      end)

    {:ok, {_, bad}} = :zip.create(~c"b.zip", tampered, [:memory])
    {:error, errors} = Bundle.open(bad)
    assert Enum.any?(errors, &(&1 =~ "2.x/index.md: sha256 does not match"))
  end

  test "zip-slip paths are rejected before anything is extracted" do
    {:ok, {_, zip}} = :zip.create(~c"b.zip", [{~c"../evil.md", "x"}, {~c"manifest.json", "{}"}], [:memory])
    {:error, errors} = Bundle.open(zip)
    assert Enum.any?(errors, &(&1 =~ "unsafe path"))
  end

  test "not a zip" do
    assert {:error, ["not a readable zip" <> _]} = Bundle.open("plain text")
  end

  test "nav links must be http(s) or site-relative" do
    files = put_json(F.files(), "nav.json", &(&1 ++ [%{"label" => "XSS", "url" => "javascript:alert(1)"}]))
    assert errors(files) =~ "must be an http(s):// or site-relative URL"
  end

  test "settings are whitelisted and bounded" do
    files =
      put_json(F.files(), "doc-set.json", fn ds ->
        ds
        |> put_in(["settings", "analytics"], "<script>")
        |> put_in(["settings", "theme", "accent"], "red;}</style><script>alert(1)</script>")
        |> put_in(["settings", "head_assets"], ["javascript:alert(1)"])
      end)

    e = errors(files)
    assert e =~ ~s(settings: unknown key "analytics")
    assert e =~ "settings.theme.accent must be a CSS colour"
    assert e =~ "settings.head_assets"
  end

  test "every page needs a title in its front matter" do
    files = Map.put(F.files(), "2.x/untitled.md", "# no front matter\n")
    assert errors(files) =~ "2.x/untitled.md: front matter needs a `title`"
  end

  test "slugs are lowercase and assets have an allowed type" do
    files =
      F.files()
      |> Map.put("2.x/Features/Upper.md", "---\ntitle: X\n---\n")
      |> Map.put("2.x/assets/run.exe", "MZ")

    e = errors(files)
    assert e =~ "must be lowercase"
    assert e =~ "2.x/assets/run.exe: file type not allowed"
  end

  test "a file outside the known layout is an error, an unlisted variant folder is not bundled" do
    assert errors(Map.put(F.files(), "README.md", "hi")) =~ "README.md: unexpected file"
    assert errors(Map.put(F.files(), "3.x/index.md", "---\ntitle: Draft\n---\n")) =~ "3.x/index.md: unexpected file"
  end

  test "a --variant bundle carries one line" do
    files = F.files() |> Map.reject(fn {p, _} -> String.starts_with?(p, "1.x/") end)
    {:ok, b} = open(files, variants: ["2.x"])
    assert Enum.map(b.variants, & &1.code) == ["2.x"]
  end

  test "appliesTo ranges expand to half-open bounds" do
    expand = fn r -> r |> List.wrap() |> Bundle.applies_to("t") |> elem(0) |> hd() |> Map.take(["from", "to"]) end

    assert expand.("^2.1.3") == %{"from" => "2.1.3", "to" => "3.0.0"}
    assert expand.("^0.4.1") == %{"from" => "0.4.1", "to" => "0.5.0"}
    assert expand.("~2.1.0") == %{"from" => "2.1.0", "to" => "2.2.0"}
    assert expand.("2.x") == %{"from" => "2.0.0", "to" => "3.0.0"}
    assert expand.("2.3.x") == %{"from" => "2.3.0", "to" => "2.4.0"}
    assert expand.("3.0.0-rc*") == %{"from" => "3.0.0", "to" => "3.0.1"}
    assert {_, ["t: unsupported range \">=1 <2\""]} = Bundle.applies_to([">=1 <2"], "t")
  end
end
