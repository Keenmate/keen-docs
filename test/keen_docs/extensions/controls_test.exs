defmodule KeenDocs.Extensions.ControlsTest do
  use ExUnit.Case, async: true

  alias KeenMarkdown.Output

  @extensions [KeenDocs.Extensions.Demo, KeenDocs.Extensions.Controls]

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
    assert inside =~ ~r/^<div class="kd-controls" data-kd-controls=/
    assert String.split(inside, "kd-controls") |> length() > 1
    {bar, live} = String.split(inside, ~s(<div class="kd-demo-live">), parts: 2) |> List.to_tuple()
    assert bar =~ "Open"
    refute live =~ "open-key"
  end

  test "controls before the run, or after it, pair with the same demo" do
    before_run = body(":::demo\n<x-el></x-el>\n:::\n" <> @controls <> ":::run\nel.x = 1\n:::\n")
    after_run = body(":::demo\n<x-el></x-el>\n:::\n:::run\nel.x = 1\n:::\n" <> @controls)

    assert before_run == after_run
    assert before_run =~ "kd-controls"
    refute before_run =~ "kd-demo-orphan"
  end

  test "each demo gets only its own bar" do
    html = body(":::demo\n<a-el></a-el>\n:::\n\nText.\n\n:::demo\n<b-el></b-el>\n:::\n" <> @controls)
    [first, second] = html |> String.split(~s(<div class="kd-demo" id=)) |> tl()

    refute first =~ "kd-controls"
    assert second =~ "kd-controls"
  end

  test "the bindings travel as JSON; option values keep their YAML types" do
    [button, radio, select] = spec(body(":::demo\n<x-el></x-el>\n:::\n" <> @controls))

    assert button == %{"type" => "button", "label" => "Open", "name" => "open", "call" => "controller.openWith", "args" => [":n 1"], "value" => "", "values" => [], "labels" => []}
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

    assert footer |> String.split("/keendocs/controls.js") |> length() == 2
  end

  test "a page without controls loads no runtime" do
    refute render(":::demo\n<x-el></x-el>\n:::\n") |> Output.footer_html() =~ "controls.js"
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

  describe "page state and :::when" do
    @state """
    :::controls{state=complaint}
    - type: radio
      label: Channel
      options: [{ label: E-mail, value: email }, { label: Phone, value: phone }]
    - type: checkbox
      label: VIP customer
      name: vip
    :::
    """

    test "a state bar renders where it is written, with its pin, and loads the runtime once" do
      out = render(@state <> "\nText.\n")
      html = Output.body_html(out)

      assert html =~ ~s(<div class="kd-controls kd-controls--state" id="kd-state-complaint" data-kd-state="complaint")
      assert html =~ ~s(<div class="kd-state-pin" data-kd-pin="complaint" hidden>)
      # the pin carries a second copy of the controls, a view of the same state
      assert html |> String.split(~s(data-kd-state="complaint")) |> length() == 3
      refute html =~ "kd-demo-orphan"
      assert out |> Output.footer_html() |> String.split("/keendocs/controls.js") |> length() == 2
    end

    test "a state bar right after a demo is not that demo's bar" do
      html = body(":::demo\n<x-el></x-el>\n:::\n" <> @state)
      [demo, _] = String.split(html, ~s(<div class="kd-controls kd-controls--state"), parts: 2)

      refute demo =~ "kd-controls"
      refute html =~ "kd-demo-orphan"
    end

    test "every branch renders, captioned; the ones off at the initial values are marked" do
      html =
        body(@state <> """

        :::when{complaint.channel=email}
        Reply within **24h**.
        :::

        :::when{complaint.vip=true complaint.channel=phone}
        Call back within 1h.
        :::
        """)

      assert html =~ ~s(<div class="kd-when" data-kd-when="[[&quot;complaint&quot;,&quot;channel&quot;,&quot;email&quot;]]">)
      assert html =~ ~s(<div class="kd-when__caption">When Channel = E-mail</div>)
      assert html =~ "<strong>24h</strong>"
      assert html =~ ~s(<div class="kd-when kd-when--off")
      # captions follow the bar's control order, not the attribute order
      assert html =~ "When Channel = Phone · VIP customer</div>"
    end

    test "a :::when may read a state declared below it" do
      html = body(":::when{complaint.vip=false}\nRegular queue.\n:::\n\n" <> @state)

      assert html =~ "When not VIP customer"
      refute html =~ "kd-demo-orphan"
    end

    test "a bare checkbox condition means true" do
      assert body(@state <> ":::when{complaint.vip}\nx\n:::\n") =~
               ~s(kd-when kd-when--off" data-kd-when="[[&quot;complaint&quot;,&quot;vip&quot;,&quot;true&quot;]]")
    end

    test "mistakes are shown, and the branch's content is kept" do
      when_ = fn attrs -> body(@state <> ":::when{#{attrs}}\nKept.\n:::\n") end

      assert when_.("channel=phone") =~ "should be state.control=value"
      assert when_.("order.channel=phone") =~ "no page state `order`"
      assert when_.("complaint.size=big") =~ "state `complaint` has no control `size`"
      assert when_.("complaint.channel=fax") =~ "be `fax` — use one of: email, phone"
      assert when_.("complaint.channel=fax") =~ "Kept."
      assert body(":::when\nx\n:::\n") =~ "needs a condition"
    end

    test "a state bar holds values only, and each state is declared once" do
      bad = fn yaml -> body(":::controls{state=s}\n#{yaml}\n:::\n") end

      assert bad.("- type: button\n  label: Go") =~ "has no buttons"
      assert bad.("- type: text\n  label: x\n  attribute: a") =~ "drives no element — drop `attribute`"
      assert body(@state <> @state) =~ "page state `complaint` is already declared above"
      assert body(":::controls{state=Bad.Name}\n- type: text\n  label: x\n:::\n") =~ "state name `Bad.Name`"
    end

    test "rendering is deterministic" do
      src = @state <> ":::when{complaint.channel=phone complaint.vip=true}\nx\n:::\n"
      assert body(src) == body(src)
    end
  end
end
