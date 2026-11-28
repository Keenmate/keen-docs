defmodule KeenDocs.Web.LayoutWidthTest do
  use ExUnit.Case, async: true

  alias KeenDocs.Web.LayoutWidth

  test "defaults to a fluid shell with a readable content column" do
    site = LayoutWidth.site(nil, nil)
    assert site == %{"container" => "fluid", "content" => "readable"}
    assert LayoutWidth.body_classes(site) == " kd-content--readable"
  end

  test "the theme's render block sets the site default, the doc set overrides it key by key" do
    site = LayoutWidth.site(%{"container" => "xl", "content" => "full"}, %{"container" => "lg"})
    assert site == %{"container" => "lg", "content" => "full"}
  end

  test "the reader's choice beats the site, per key" do
    site = LayoutWidth.site(%{"container" => "xl"}, nil)
    reader = LayoutWidth.reader_choice(%{"container" => nil, "content" => "full"})
    assert LayoutWidth.resolve(reader, site) == %{"container" => "xl", "content" => "full"}
  end

  test "a container size becomes pure-css's pc-container-* body class" do
    assert LayoutWidth.body_classes(%{"container" => "2xl", "content" => "full"}) ==
             " pc-container-2xl kd-content--full"
  end

  test "unknown values never reach the markup — they fall through to the layer below" do
    reader = LayoutWidth.reader_choice(%{"container" => "x\" onload=\"alert(1)", "content" => "huge"})
    assert reader == %{}

    site = LayoutWidth.site(%{"container" => "giant"}, %{"content" => 42})
    assert site == LayoutWidth.defaults()
  end
end
