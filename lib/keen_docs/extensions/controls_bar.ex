defmodule KeenDocs.Extensions.ControlsBar do
  @moduledoc """
  One `:::controls` bar: the YAML body parsed into controls, rendered by keen-docs as one
  theme-styled bar, so a page never hand-writes `<select>`s and buttons into its content (where,
  in a demo, they would also leak into the demo's "source"). `KeenDocs.Extensions.Controls`
  decides where a bar goes and what it drives; this module only parses and draws it.

  The body is a YAML list. Each control has a `type` and a `label`:

      :::controls
      - type: button
        label: Open the Numbers context
        call: controller.openWith        # a method path on the element
        args: [":n 1"]
      - type: segmented
        label: open-key
        attribute: open-key              # setAttribute; a null value removes it
        options: [k, p, { label: "(off)", value: "" }]
      - type: select
        label: labels
        name: lang                       # no binding: the :::run handles it with control("lang", fn)
        options: [{ label: English, value: en }, { label: Čeština, value: cs }]
      :::

  * `type` — `button`, `select`, `segmented` (a row of joined buttons, one chosen), `radio` (a
    plain radio group), `checkbox`, `text`, `number`.
  * Bindings (demo bars only, at most one) — `attribute:` (string values; `true` → present,
    `false` / `null` → removed), `property:` (the YAML value as is), `call:` + `args:` (buttons).
    A control without one is handled in `:::run` by `control(name, fn)`.
  * `name` — defaults to the label, slugified. `value` — the initial value (default: the first
    option, `false`, `0`, `""`). `variant: primary` — a button's accent style.

  A **page-state** bar (`:::controls{state=…}`) has no element to drive: no bindings and no
  buttons — its values are read by `:::when` blocks.

  The bar carries its spec as JSON; one module (`priv/web/keendocs/controls.js`) wires every bar.
  """

  alias KeenMarkdown.HTML

  @types ~w(button select segmented radio checkbox text number)
  @choices ~w(select segmented radio)
  @bindings ~w(attribute property call)

  @doc """
  Parse a controls body into `{:ok, controls}` or `{:error, message}`. `kind` is `:demo` (a bar
  driving a demo's element) or `:state` (a named page state read by `:::when`).
  """
  def parse(body, kind \\ :demo) do
    case YamlElixir.read_from_string(body) do
      {:ok, list} when is_list(list) and list != [] ->
        list
        |> Enum.with_index()
        |> Enum.reduce_while({:ok, []}, fn {item, i}, {:ok, acc} ->
          case control(item, kind) do
            {:ok, c} -> {:cont, {:ok, [c | acc]}}
            {:error, msg} -> {:halt, {:error, "control #{i + 1}: #{msg}"}}
          end
        end)
        |> case do
          {:ok, acc} -> unique_names(Enum.reverse(acc))
          error -> error
        end

      {:ok, _} ->
        {:error, "the body must be a YAML list of controls"}

      {:error, %{message: msg}} ->
        {:error, "invalid YAML: #{msg}"}

      {:error, _} ->
        {:error, "invalid YAML"}
    end
  end

  defp control(%{} = item, kind) do
    type = item["type"]
    label = item["label"]
    bindings = Enum.filter(@bindings, &Map.has_key?(item, &1))

    cond do
      type not in @types -> {:error, "`type` must be one of #{Enum.join(@types, ", ")}"}
      not is_binary(label) or label == "" -> {:error, "`label` is required"}
      kind == :state and type == "button" -> {:error, "a page-state bar has no buttons — it only holds values"}
      kind == :state and bindings != [] -> {:error, "a page-state bar drives no element — drop `#{hd(bindings)}`"}
      length(bindings) > 1 -> {:error, "use at most one of #{Enum.join(@bindings, ", ")}"}
      Map.has_key?(item, "call") and type != "button" -> {:error, "`call` only works on a button"}
      type in @choices and options(item["options"]) in [nil, []] -> {:error, "a #{type} needs `options`"}
      true -> {:ok, build(item, type, label)}
    end
  end

  defp control(_item, _kind), do: {:error, "each control must be a map"}

  defp unique_names(controls) do
    case controls |> Enum.map(& &1["name"]) |> Enum.frequencies() |> Enum.find(fn {_, n} -> n > 1 end) do
      nil -> {:ok, controls}
      {name, _} -> {:error, "two controls are named `#{name}` — give one a `name:`"}
    end
  end

  defp build(item, type, label) do
    opts = options(item["options"]) || []

    value =
      cond do
        Map.has_key?(item, "value") -> item["value"]
        opts != [] -> hd(opts)["value"]
        type == "checkbox" -> false
        type == "number" -> 0
        true -> ""
      end

    %{
      "type" => type,
      "label" => label,
      "name" => to_string(item["name"] || slug(label)),
      "attribute" => item["attribute"],
      "property" => item["property"],
      "call" => item["call"],
      "args" => List.wrap(item["args"]),
      "options" => opts,
      "value" => value,
      "variant" => item["variant"]
    }
  end

  defp options(nil), do: nil

  defp options(list) when is_list(list) do
    Enum.map(list, fn
      %{"value" => v} = o -> %{"label" => to_string(o["label"] || v), "value" => v}
      v -> %{"label" => to_string(v), "value" => v}
    end)
  end

  defp options(_), do: nil

  defp slug(label), do: label |> String.downcase() |> String.replace(~r/[^a-z0-9]+/u, "-") |> String.trim("-")

  # ── values as text ─────────────────────────────────────────────────────────

  @doc """
  A value as it travels in a `:::when` condition and the URL: always a string (`true`, `3`, `en`).
  The runtime compares with the same `String(v)`, so YAML types never cause a mismatch.
  """
  def text(nil), do: ""
  def text(v) when is_binary(v), do: v
  def text(v), do: to_string(v)

  @doc """
  The values a condition may test for this control (`:any` for free text / numbers), as text.
  """
  def allowed(%{"type" => "checkbox"}), do: ["true", "false"]
  def allowed(%{"type" => t, "options" => opts}) when t in @choices, do: Enum.map(opts, &text(&1["value"]))
  def allowed(_), do: :any

  @doc "How a condition reads to a person: `Channel = Phone`, `VIP customer`, `not VIP customer`."
  def describe(%{"type" => "checkbox", "label" => label}, "true"), do: label
  def describe(%{"type" => "checkbox", "label" => label}, "false"), do: "not #{label}"

  def describe(%{"label" => label, "options" => opts}, value) do
    shown = Enum.find_value(opts, value, fn o -> text(o["value"]) == value && o["label"] end)
    "#{label} = #{shown}"
  end

  # ── HTML ───────────────────────────────────────────────────────────────────

  @doc """
  The bar — server-rendered controls plus their spec as JSON. `uid` prefixes the inputs' ids;
  `attrs` are extra `{name, value}` attributes on the bar (`data-kd-state`), `class` extra classes.
  """
  def render(controls, uid, opts \\ []) do
    spec =
      Enum.map(controls, fn c ->
        c
        |> Map.take(~w(type label name attribute property call args value))
        |> Map.put("values", Enum.map(c["options"], & &1["value"]))
        |> Map.put("labels", Enum.map(c["options"], & &1["label"]))
        |> Map.reject(fn {_, v} -> v == nil end)
      end)

    class = Enum.join(["kd-controls" | List.wrap(opts[:class])], " ")
    extra = Enum.map(opts[:attrs] || [], fn {k, v} -> ~s( #{k}="#{HTML.esc(v)}") end)

    [
      ~s(<div class="#{class}"#{extra} data-kd-controls="#{HTML.esc(Jason.encode!(spec))}">),
      controls |> Enum.with_index() |> Enum.map(fn {c, i} -> control_html(c, "#{uid}-c#{i}", i) end),
      "</div>"
    ]
  end

  @doc "A bar (or a `:::when`) that didn't check out: the author sees why, the reader a plain notice."
  def error(directive \\ "controls", message),
    do: ~s(<div class="kd-demo-orphan"><code>:::#{directive}</code> — #{HTML.esc(message)}</div>)

  defp control_html(%{"type" => "button"} = c, _uid, i) do
    variant = if c["variant"] == "primary", do: "kd-btn--primary", else: "kd-btn--secondary"
    ~s(<button type="button" class="kd-btn kd-btn--sm #{variant}" data-kd-control="#{i}">#{HTML.esc(c["label"])}</button>)
  end

  defp control_html(%{"type" => "select"} = c, uid, i) do
    opts =
      c["options"]
      |> Enum.with_index()
      |> Enum.map(fn {o, j} ->
        sel = if o["value"] == c["value"], do: " selected", else: ""
        ~s(<option value="#{j}"#{sel}>#{HTML.esc(o["label"])}</option>)
      end)

    field(c, uid, [~s(<select id="#{uid}" class="kd-control__input" data-kd-control="#{i}">), opts, "</select>"])
  end

  # Both are a native radio group (keyboard, screen readers, `:checked` styling for free); they
  # differ only in looks — joined buttons with the radio hidden, or plain radios with their labels.
  defp control_html(%{"type" => "segmented"} = c, uid, i), do: radio_group(c, uid, i, "segments", "segment")
  defp control_html(%{"type" => "radio"} = c, uid, i), do: radio_group(c, uid, i, "options", "option")

  defp control_html(%{"type" => "checkbox"} = c, uid, i) do
    checked = if c["value"] in [true, "true"], do: " checked", else: ""

    ~s(<label class="kd-control kd-control--check" for="#{uid}"><input type="checkbox" id="#{uid}"#{checked} data-kd-control="#{i}"><span class="kd-control__label">#{HTML.esc(c["label"])}</span></label>)
  end

  defp control_html(%{"type" => type} = c, uid, i) when type in ~w(text number) do
    field(c, uid, ~s(<input type="#{type}" id="#{uid}" class="kd-control__input" value="#{HTML.esc(to_string(c["value"]))}" data-kd-control="#{i}">))
  end

  defp radio_group(c, uid, i, group, item) do
    items =
      c["options"]
      |> Enum.with_index()
      |> Enum.map(fn {o, j} ->
        checked = if o["value"] == c["value"], do: " checked", else: ""

        ~s(<label class="kd-control__#{item}"><input type="radio" name="#{uid}" value="#{j}"#{checked} data-kd-control="#{i}"><span>#{HTML.esc(o["label"])}</span></label>)
      end)

    [
      ~s(<div class="kd-control" role="radiogroup" aria-labelledby="#{uid}">),
      ~s(<span class="kd-control__label" id="#{uid}">#{HTML.esc(c["label"])}</span>),
      ~s(<span class="kd-control__#{group}">),
      items,
      "</span></div>"
    ]
  end

  defp field(c, uid, input),
    do: [~s(<label class="kd-control" for="#{uid}"><span class="kd-control__label">#{HTML.esc(c["label"])}</span>), input, "</label>"]

  # ── runtime ────────────────────────────────────────────────────────────────

  @doc """
  The asset that wires every bar: `priv/web/keendocs/controls.js`, as a module, so it runs after
  the component's module (head) and before the demos' `:::run` modules (footer assets lead the
  footer) — bindings apply to an upgraded element and `control()` finds the bar ready.
  """
  def runtime, do: ~s(<script type="module" src="/keendocs/controls.js"></script>\n)

  @doc "The keyed-asset key of `runtime/0` — one tag per page, however many bars."
  def runtime_key, do: "kd-controls"
end
