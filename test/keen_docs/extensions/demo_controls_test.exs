defmodule KeenDocs.Extensions.DemoControlsTest do
  use ExUnit.Case, async: true

  alias KeenMarkdown.Output

  @extensions [KeenDocs.Extensions.Demo]

  defp render(source), do: KeenMarkdown.render_body(source, extensions: @extensions)
  defp body(source), do: source |> render() |> Output.body_html()

  @controls """
  :::controls
  - type: button
    label: Open
    call: controller.openWith
    args: [":n 1"]
    variant: primary
  - type: radio
    label: open-key
    attribute: open-key
    options: [k, p, { label: "(off)", value: "" }]
  - type: select
    label: labels
    name: lang
    options: [{ label: English, value: en }, { label: Čeština, value: cs }]
    value: cs
  :::
  """

  defp spec(html) do
    [_, json] = Regex.run(~r/data-kd-controls="([^"]*)"/, html)
    json |> String.replace("&quot;", ~s(")) |> String.replace("&amp;", "&") |> Jason.decode!()
  end

  test "the bar renders inside its demo, above the live area, and out of the source" do
    html = body(":::demo\n<x-el></x-el>\n:::\n" <> @controls)

    assert [_, inside] = String.split(html, ~s(<div class="kd-demo" id="kd-demo-1">), parts: 2)
    assert inside =~ ~r/^<div class="kd-demo-controls"/
    assert String.split(inside, "kd-demo-controls") |> length() > 1
    {bar, live} = String.split(inside, ~s(<div class="kd-demo-live">), parts: 2) |> List.to_tuple()
    assert bar =~ "Open"
    refute live =~ "open-key"
  end

  test "controls before the run, or after it, pair with the same demo" do
    before_run = body(":::demo\n<x-el></x-el>\n:::\n" <> @controls <> ":::run\nel.x = 1\n:::\n")
    after_run = body(":::demo\n<x-el></x-el>\n:::\n:::run\nel.x = 1\n:::\n" <> @controls)

    assert before_run == after_run
    assert before_run =~ "kd-demo-controls"
    refute before_run =~ "kd-demo-orphan"
  end

  test "each demo gets only its own bar" do
    html = body(":::demo\n<a-el></a-el>\n:::\n\nText.\n\n:::demo\n<b-el></b-el>\n:::\n" <> @controls)
    [first, second] = html |> String.split(~s(<div class="kd-demo" id=)) |> tl()

    refute first =~ "kd-demo-controls"
    assert second =~ "kd-demo-controls"
  end

  test "the bindings travel as JSON; option values keep their YAML types" do
    [button, radio, select] = spec(body(":::demo\n<x-el></x-el>\n:::\n" <> @controls))

    assert button == %{"type" => "button", "name" => "open", "call" => "controller.openWith", "args" => [":n 1"], "value" => "", "values" => []}
    assert radio["attribute"] == "open-key"
    assert radio["values"] == ["k", "p", ""]
    assert select["name"] == "lang"
    assert select["value"] == "cs"
  end

  test "the initial value is selected server-side" do
    html = body(":::demo\n<x-el></x-el>\n:::\n" <> @controls)

    assert html =~ ~s(<option value="1" selected>Čeština</option>)
    assert html =~ ~r/<input type="radio" name="kd-demo-1-c1" value="0" checked/
  end

  test "the runtime module loads once in the footer, however many bars" do
    out = render(":::demo\n<a-el></a-el>\n:::\n" <> @controls <> "\n:::demo\n<b-el></b-el>\n:::\n" <> @controls)
    footer = Output.footer_html(out)

    assert footer |> String.split("/keendocs/demo-controls.js") |> length() == 2
  end

  test "a page without controls loads no runtime" do
    refute render(":::demo\n<x-el></x-el>\n:::\n") |> Output.footer_html() =~ "demo-controls"
  end

  test "labels and option text are escaped" do
    html = body(":::demo\n<x-el></x-el>\n:::\n:::controls\n- type: select\n  label: \"<img src=x onerror=alert(1)>\"\n  options: [\"<b>\"]\n:::\n")

    refute html =~ "<img src=x"
    refute html =~ "<b></option>"
    assert html =~ "&lt;img"
  end

  describe "mistakes are shown, not swallowed" do
    test "a stray controls block" do
      assert body("Text.\n\n" <> @controls) =~ ~r/kd-demo-orphan.*must directly follow/s
    end

    test "controls separated from the demo by prose" do
      assert body(":::demo\n<x-el></x-el>\n:::\n\nSome prose.\n\n" <> @controls) =~ "must directly follow"
    end

    test "an unknown type, a missing label, two bindings, options missing" do
      bad = fn yaml -> body(":::demo\n<x-el></x-el>\n:::\n:::controls\n#{yaml}\n:::\n") end

      assert bad.("- type: slider\n  label: x") =~ "control 1: `type` must be one of"
      assert bad.("- type: button") =~ "`label` is required"
      assert bad.("- type: text\n  label: x\n  attribute: a\n  property: p") =~ "at most one of"
      assert bad.("- type: select\n  label: x") =~ "a select needs `options`"
      assert bad.("not: a list") =~ "must be a YAML list"
    end
  end

  test "rendering is deterministic" do
    src = ":::demo\n<x-el></x-el>\n:::\n" <> @controls
    assert body(src) == body(src)
  end
end
