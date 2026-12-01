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
  - type: segmented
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
    [button, segmented, select] = spec(body(":::demo\n<x-el></x-el>\n:::\n" <> @controls))

    assert button == %{"type" => "button", "label" => "Open", "name" => "open", "call" => "controller.openWith", "args" => [":n 1"], "value" => "", "values" => [], "labels" => []}
    assert segmented["type"] == "segmented"
    assert segmented["attribute"] == "open-key"
    assert segmented["values"] == ["k", "p", ""]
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
    - type: segmented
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
      assert html =~ ~s(<div class="kd-state-pin" data-kd-pin="complaint" data-kd-scope="page" hidden>)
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

      assert html =~ ~s(<div class="kd-when" data-kd-when="[&quot;=&quot;,[&quot;complaint&quot;,&quot;channel&quot;],&quot;email&quot;]">)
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
               ~s(kd-when kd-when--off" data-kd-when="[&quot;=&quot;,[&quot;complaint&quot;,&quot;vip&quot;],&quot;true&quot;]")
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

  test "segmented is joined buttons, radio a plain radio group — the same native radios underneath" do
    bar = fn type -> body(":::controls{state=s}
- type: #{type}
  label: Size
  options: [small, large]
:::
") end

    assert bar.("segmented") =~ ~s(<span class="kd-control__segments"><label class="kd-control__segment"><input type="radio" name="kd-state-s-c0" value="0" checked)
    assert bar.("radio") =~ ~s(<span class="kd-control__options"><label class="kd-control__option"><input type="radio" name="kd-state-s-c0" value="0" checked)
    assert bar.("radio") =~ ~s(role="radiogroup")
    assert body(":::controls{state=s}
- type: radio
  label: Size
:::
") =~ "a radio needs `options`"
    assert body(@state <> ":::when{complaint.channel=fax}
x
:::
") =~ "use one of: email, phone"
  end

  describe "local states" do
    defp role_bar(name, flags \\ "") do
      ":::controls{state=#{name}#{flags}}\n- type: segmented\n  label: Role\n  options: [user, admin]\n:::\n"
    end

    defp example(name, flags \\ "") do
      role_bar(name, flags) <>
        "\n:::when{#{name}.role=user}\nDenied.\n:::\n\n:::when{#{name}.role=admin}\nAllowed.\n:::\n"
    end

    test "a state is page-scoped unless marked local" do
      assert body(role_bar("ex")) =~ ~s(data-kd-state="ex" data-kd-scope="page")
      assert body(role_bar("ex", " local")) =~ ~s(data-kd-state="ex" data-kd-scope="local")
      assert body(role_bar("ex", " local page")) =~ "`local` or `page`, not both"
    end

    test "front matter `controls: local` makes every state local; `page` overrides it" do
      html = "---\ncontrols: local\n---\n" <> role_bar("a") <> role_bar("b", " page") |> KeenMarkdown.render(extensions: @extensions) |> Output.body_html()

      assert html =~ ~s(data-kd-state="a" data-kd-scope="local")
      assert html =~ ~s(data-kd-state="b" data-kd-scope="page")

      bad = "---\ncontrols: nope\n---\n" <> role_bar("a") |> KeenMarkdown.render(extensions: @extensions) |> Output.body_html()
      assert bad =~ "front matter `controls: nope` — use local or page"
    end

    test "a local bar and the :::when blocks it drives are framed together" do
      html = body("Intro.\n\n" <> example("ex1", " local") <> "\nBetween.\n\n" <> example("ex2", " local"))

      assert [_, one, two] = String.split(html, ~r/<div class="kd-scope" data-kd-scope="ex\d">/)
      assert one =~ ~s(data-kd-state="ex1") and one =~ "Allowed."
      refute one =~ ~s(data-kd-state="ex2")
      # the frame closes after its last :::when, before the prose between the examples
      assert [framed, after_] = String.split(one, "Allowed.</p></div></div>", parts: 2)
      assert after_ =~ "Between." and not (framed =~ "Between.")
      assert two =~ ~s(data-kd-state="ex2")
      assert html =~ ~r/^<p>Intro.<\/p>\n?<div class="kd-scope"/
    end

    test "a page state, a local one with no readers, and readers in another container get no frame" do
      refute body(example("ex")) =~ ~s(class="kd-scope")
      refute body(role_bar("ex", " local")) =~ ~s(class="kd-scope")

      nested = role_bar("ex", " local") <> "\n:::card\n:::when{ex.role=user}\nx\n:::\n:::\n\nAfter.\n"
      refute body(nested) =~ ~s(class="kd-scope")
    end

    test "a nested :::when stays inside its frame; tags balance" do
      nested = role_bar("ex", " local") <> "\n:::when{ex.role=user}\nOuter.\n\n:::when{ex.role=admin}\nInner.\n:::\n:::\n\nAfter.\n"
      html = body(nested)
      assert html =~ ~s(<div class="kd-scope" data-kd-scope="ex">)
      assert html |> String.split("<div") |> length() == html |> String.split("</div>") |> length()
      assert [_, tail] = String.split(html, "Inner.", parts: 2)
      assert tail =~ ~r/^<\/p><\/div><\/div><\/div><p>After/
    end
  end

  describe "groups" do
    @grouped """
    :::demo
    <x-el></x-el>
    :::
    :::controls{cols=2}
    - group: Data
      controls:
        - type: select
          label: Rows
          options: [10, 100]
        - type: text
          label: Filter
          wide: true
    - group: Look
      collapsed: true
      controls:
        - type: segmented
          label: Density
          options: [compact, normal]
    - actions:
        - type: button
          label: Refresh
    :::
    """

    test "groups hold their controls; names and indices stay flat" do
      html = body(@grouped)

      assert html =~ ~s(class="kd-controls kd-controls--grouped" style="--kd-cols: 2")
      assert html =~ ~s(<fieldset class="kd-controls__group"><legend class="kd-controls__legend">Data</legend><div class="kd-controls__fields"><label class="kd-control")
      assert html =~ ~s(<details class="kd-controls__group"><summary class="kd-controls__legend">Look</summary>)
      assert html =~ ~s(<label class="kd-control kd-control--wide" for=)
      assert html =~ ~r/<\/details><div class="kd-controls__actions"><button[^>]*data-kd-control="3"[^>]*>Refresh<\/button><\/div><\/div>/

      assert Enum.map(spec(html), &{&1["name"], &1["group"]}) ==
               [{"rows", "Data"}, {"filter", "Data"}, {"density", "Look"}, {"refresh", nil}]
    end

    test "no groups, no group markup" do
      refute body(":::demo\n<x-el></x-el>\n:::\n" <> @controls) =~ "kd-controls__group"
    end

    test "the actions row in a panel without groups" do
      flat = body(":::demo\n<x-el></x-el>\n:::\n:::controls\n- type: text\n  label: Q\n- actions:\n    - type: button\n      label: Run\n:::\n")
      assert flat =~ ~r/<label class="kd-control" for="[^"]*">.*<\/label><div class="kd-controls__actions"><button[^>]*>Run<\/button><\/div><\/div>/s
      refute flat =~ "kd-controls--grouped"
    end

    test "a grouped state bar draws the groups in both copies" do
      html = body(":::controls{state=st cols=3}\n- group: A\n  controls:\n    - type: checkbox\n      label: On\n:::\n\n:::when{st.on}\nx\n:::\n")
      assert html |> String.split(~s(<legend class="kd-controls__legend">A</legend>)) |> length() == 3
      assert html |> String.split(~s(style="--kd-cols: 3")) |> length() == 3
    end

    test "mistakes" do
      bad = fn attrs, yaml -> body(":::demo\n<x-el></x-el>\n:::\n:::controls#{attrs}\n#{yaml}\n:::\n") end
      ok = "- type: checkbox\n  label: x"
      group = fn title -> "- group: #{title}\n  controls:\n    - type: checkbox\n      label: #{title}" end
      actions = "- actions:\n    - type: button\n      label: go"

      assert bad.("", "- group: A\n- group: B\n  controls: []") =~ "group `A` needs `controls:`"
      assert bad.("", "- group: A\n  label: y\n  controls: [x]") =~ "`label` belongs to a control"
      assert bad.("", "- group: \"\"\n  controls: [x]") =~ "`group` needs a title"
      assert bad.("", group.("A") <> "\n" <> ok) =~ "control 2: outside every group"
      assert bad.("", "- group: A\n  controls:\n    - type: slider\n      label: s") =~ "group `A`, control 1: `type` must be one of"
      assert bad.("", "- actions:\n" <> ok) =~ "`actions:` needs a list of controls"
      assert bad.("", actions <> "\n" <> group.("A")) =~ "`actions:` comes last"
      assert bad.("", ok <> "\n" <> actions <> "\n" <> actions) =~ "one `actions:` row per panel"
      assert bad.("{cols=9}", ok) =~ "`cols=9` — a number from 1 to 6"
    end
  end

  describe "conditions" do
    test ":::when{if=…}: the full language, checked, captioned, evaluated at the initial values" do
      html = body(@state <> ~s(\n:::when{if="complaint.channel = phone or not complaint.vip"}\nx\n:::\n))
      assert html =~ ~s(<div class="kd-when" data-kd-when="[&quot;or&quot;,)
      assert html =~ "When Channel = Phone or not VIP customer</div>"

      bad = fn src -> body(@state <> ~s(\n:::when{if="#{src}"}\nx\n:::\n)) end
      assert bad.("complaint.channel = fax") =~ "`complaint.channel` can't be `fax`"
      assert bad.("complaint.nope") =~ "state `complaint` has no control `nope`"
      assert bad.("(complaint.vip") =~ "a `(` isn't closed"
      assert bad.("complaint.vip > 1") =~ "a checkbox is true or false"
    end

    @panel """
    :::demo
    <x-el></x-el>
    :::
    :::controls
    - type: checkbox
      label: Paging
    - type: select
      label: Page size
      options: [10, 25]
      when: paging
    - type: number
      label: Jump to page
      when: page-size = 25
      inactive: hide
    - actions:
        - type: button
          label: Next page
          when: paging and page-size in (10, 25)
    :::
    """

    test "a panel's when: wraps the control, off at the declared values: disabled, or hidden" do
      html = body(@panel)
      assert html =~ ~s(<fieldset class="kd-control-if" data-kd-if="1" title="Only when Paging" disabled><label class="kd-control")
      # a chain: page size is inactive, so it reads as empty and jump-to is off too
      assert html =~ ~s(<fieldset class="kd-control-if" data-kd-if="2" title="Only when Page size = 25" hidden>)
      assert html =~ ~s(data-kd-if="3" title="Only when Paging · Page size is one of 10, 25" disabled><button)
      refute html =~ ~s(data-kd-if="0")

      spec = spec(html)
      assert Enum.at(spec, 1)["when"] == ["is", ["paging"]]
      assert Enum.at(spec, 2)["hide"] == true
    end

    test "on at the declared values: no disabled, no hidden" do
      html = body(String.replace(@panel, "label: Paging\n", "label: Paging\n  value: true\n"))
      assert html =~ ~s(data-kd-if="1" title="Only when Paging">)
    end

    test "a group's when: applies to each of its controls; a group whose controls are all hidden hides" do
      html =
        body("""
        :::demo
        <x-el></x-el>
        :::
        :::controls
        - group: Rows
          controls:
            - type: select
              label: Rows
              options: [10, 100000]
        - group: Virtual
          when: rows = 100000
          inactive: hide
          controls:
            - type: number
              label: Row height
            - type: checkbox
              label: Smooth
              when: row-height > 20
        :::
        """)

      assert html =~ ~s(<fieldset class="kd-controls__group" hidden><legend class="kd-controls__legend">Virtual</legend>)
      assert html =~ ~s(title="Only when Rows = 100000 · Row height &gt; 20" hidden>)
    end

    test "panel when: mistakes" do
      bad = fn yaml -> body(":::demo\n<x-el></x-el>\n:::\n:::controls\n#{yaml}\n:::\n") end
      a = "- type: checkbox\n  label: A\n"

      assert bad.(a <> "- type: checkbox\n  label: B\n  when: c") =~ "`b`: `when` — no control `c` in this panel"
      assert bad.(a <> "- type: button\n  label: Go\n- type: checkbox\n  label: B\n  when: go") =~ "`go` is a button"
      assert bad.("- type: checkbox\n  label: A\n  when: b\n- type: checkbox\n  label: B\n  when: a") =~ "`when` goes in a circle: a → b → a"
      assert bad.(a <> "- type: checkbox\n  label: B\n  when: a\n  inactive: fade") =~ "`inactive` is hide or disable"
      assert bad.("- group: G\n  when: x\n  controls:\n    - type: checkbox\n      label: A") =~ "group `G`: `when` — no control `x`"
    end
  end
end
