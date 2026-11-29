defmodule KeenDocs.Extensions.CdnPackageTest do
  use ExUnit.Case, async: true

  alias KeenMarkdown.{DirectiveParser, Output, Renderer}

  @extensions [KeenDocs.Extensions.CdnPackage]

  defp render(source, opts),
    do: source |> DirectiveParser.parse() |> Renderer.render(Keyword.put_new(opts, :extensions, @extensions))

  @meta %{
    "uses" => "@keenmate/web-multiselect",
    "version" => "2.0.0",
    "cdn" => %{"script" => "dist/multiselect.js", "style" => "dist/style.css"}
  }

  test "pins the package to the declared version" do
    out = render("text\n", meta: @meta)
    head = Output.head_html(out)

    assert head =~ "https://cdn.jsdelivr.net/npm/@keenmate/web-multiselect@2.0.0/dist/multiselect.js"
    assert head =~ "https://cdn.jsdelivr.net/npm/@keenmate/web-multiselect@2.0.0/dist/style.css"
  end

  test "emits only what front matter declares" do
    meta = %{"uses" => "@keenmate/web-multiselect", "cdn" => %{"script" => "dist/m.js"}}
    out = render("text\n", meta: meta)

    assert Output.head_html(out) =~ ~s(<script type="module")
    refute Output.head_html(out) =~ "stylesheet"
  end

  test "a path starting with / is a same-origin URL, used as given" do
    meta = %{"uses" => "@keenmate/web-x", "version" => "1.0.0", "cdn" => %{"script" => "/web-x/1.x/_assets/web-x.js"}}
    head = render("text\n", meta: meta) |> Output.head_html()

    assert head =~ ~s(src="/web-x/1.x/_assets/web-x.js")
    refute head =~ "jsdelivr"
  end

  test "a protocol-relative path stays inside the package" do
    meta = %{"uses" => "@keenmate/web-x", "cdn" => %{"script" => "//evil.example/x.js"}}
    head = render("text\n", meta: meta) |> Output.head_html()

    assert head =~ ~s(src="https://cdn.jsdelivr.net/npm/@keenmate/web-x//evil.example/x.js")
  end

  test "does nothing when the page documents no package" do
    out = render("text\n", meta: %{})

    assert Output.head_html(out) == ""
  end
end
