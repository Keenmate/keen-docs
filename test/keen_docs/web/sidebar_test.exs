defmodule KeenDocs.Web.SidebarTest do
  use ExUnit.Case, async: true

  alias KeenDocs.Web.View

  defp row(level, label, opts) do
    %{level: level, label: label, slug: opts[:slug], variant_code: opts[:variant], url: opts[:url], is_section: opts[:section] == true}
  end

  @variants [
    %{code: "2.x", title: "v2", show_in_path: true, is_default: true},
    %{code: "1.x", title: "v1", show_in_path: true, is_default: false},
    %{code: "shared", title: "shared", show_in_path: false, is_default: false}
  ]

  defp nav, do: [
    row(1, "Project", section: true),
    row(2, "Overview", slug: "index"),
    row(2, "Changelog", slug: "changelog", variant: "shared"),
    row(2, "Source", url: "https://github.com/keenmate/keen-docs"),
    row(1, "Data", section: true),
    row(2, "Data loading", slug: "features/data")
  ]

  @pages MapSet.new([{"2.x", "index"}, {"2.x", "features/data"}, {"1.x", "index"}, {"shared", "changelog"}])

  test "a leaf the active version doesn't have is dropped, and so is a section left empty" do
    v1 = View.sidebar_html("ex", nav(), "1.x", "index", @variants, nil, nil, @pages)
    refute v1 =~ "Data loading"
    refute v1 =~ ">Data<"
    assert v1 =~ ~s(href="/ex/1.x/index")
    assert v1 =~ ~s(href="/ex/changelog")
    assert v1 =~ ~s(href="https://github.com/keenmate/keen-docs")

    v2 = View.sidebar_html("ex", nav(), "2.x", "index", @variants, nil, nil, @pages)
    assert v2 =~ ~s(href="/ex/2.x/features/data")
  end

  test "without the page set nothing is filtered (the old behaviour)" do
    assert View.sidebar_html("ex", nav(), "1.x", "index", @variants) =~ "Data loading"
  end
end
