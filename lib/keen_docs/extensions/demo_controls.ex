defmodule KeenDocs.Extensions.DemoControls do
  @moduledoc """
  The `:::controls` bar of a live demo: declared controls, rendered by keen-docs in one
  theme-styled bar above the demo, so a page never hand-writes `<select>`s and buttons into
  its demo markup (where they would also leak into the demo's "source").

  The body is a YAML list. Each control has a `type`, a `label`, and at most one binding:

      :::controls
      - type: button
        label: Open the Numbers context
        call: controller.openWith        # a method path on the element
        args: [":n 1"]
      - type: radio
        label: open-key
        attribute: open-key              # setAttribute; a null value removes it
        options: [k, p, { label: "(off)", value: "" }]
      - type: select
        label: labels
        name: lang                       # no binding: the :::run handles it with control("lang", fn)
        options: [{ label: English, value: en }, { label: Čeština, value: cs }]
      :::

  * `type` — `button`, `select`, `radio` (a segmented group), `checkbox`, `text`, `number`.
  * Bindings — `attribute:` (string values; `true` → present, `false` / `null` → removed),
    `property:` (the YAML value as is: numbers, booleans, maps), `call:` + `args:` (buttons).
    A control without one is handled in `:::run` by `control(name, fn)`: `fn` gets the current
    value at once and on every change (a button calls it on each click with its `value`).
  * `name` — defaults to the label, slugified. `value` — the initial value (default: the first
    option, `false`, `""`). `variant: primary` — a button's accent style.

  `KeenDocs.Extensions.Demo` pairs each `:::demo` with the `:::controls` that follows it (before
  or after its `:::run`) and calls `render/3` to draw the bar inside the demo. The bar carries
  its bindings as JSON; one shared module (`priv/web/keendocs/demo-controls.js`) wires every bar on the page.
  """

  alias KeenMarkdown.HTML

  @types ~w(button select radio checkbox text number)
  @bindings ~w(attribute property call)

  @doc "Parse a controls body into `{:ok, controls}` or `{:error, message}`."
  def parse(body) do
    case YamlElixir.read_from_string(body) do
      {:ok, list} when is_list(list) and list != [] ->
        list
        |> Enum.with_index()
        |> Enum.reduce_while({:ok, []}, fn {item, i}, {:ok, acc} ->
          case control(item, i) do
            {:ok, c} -> {:cont, {:ok, [c | acc]}}
            {:error, msg} -> {:halt, {:error, "control #{i + 1}: #{msg}"}}
          end
        end)
        |> case do
          {:ok, acc} -> {:ok, Enum.reverse(acc)}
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

  defp control(%{} = item, _i) do
    type = item["type"]
    label = item["label"]
    bindings = Enum.filter(@bindings, &Map.has_key?(item, &1))

    cond do
      type not in @types -> {:error, "`type` must be one of #{Enum.join(@types, ", ")}"}
      not is_binary(label) or label == "" -> {:error, "`label` is required"}
      length(bindings) > 1 -> {:error, "use at most one of #{Enum.join(@bindings, ", ")}"}
      Map.has_key?(item, "call") and type != "button" -> {:error, "`call` only works on a button"}
      type in ~w(select radio) and options(item["options"]) in [nil, []] -> {:error, "a #{type} needs `options`"}
      true -> {:ok, build(item, type, label)}
    end
  end

  defp control(_item, _i), do: {:error, "each control must be a map"}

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

  # ── HTML ───────────────────────────────────────────────────────────────────

  @doc "The bar for demo `id` — server-rendered controls plus their bindings as JSON."
  def render(controls, id) do
    spec =
      Enum.map(controls, fn c ->
        c
        |> Map.take(~w(type name attribute property call args value))
        |> Map.put("values", Enum.map(c["options"], & &1["value"]))
        |> Map.reject(fn {_, v} -> v == nil end)
      end)

    [
      ~s(<div class="kd-demo-controls" data-kd-controls="#{HTML.esc(Jason.encode!(spec))}">),
      controls |> Enum.with_index() |> Enum.map(fn {c, i} -> control_html(c, "#{id}-c#{i}", i) end),
      "</div>"
    ]
  end

  @doc "A bar whose body didn't parse: the author sees why, the reader sees a plain notice."
  def error(message),
    do: ~s(<div class="kd-demo-orphan"><code>:::controls</code> — #{HTML.esc(message)}</div>)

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

    field(c, uid, [~s(<select id="#{uid}" class="kd-demo-control__input" data-kd-control="#{i}">), opts, "</select>"])
  end

  defp control_html(%{"type" => "radio"} = c, uid, i) do
    segs =
      c["options"]
      |> Enum.with_index()
      |> Enum.map(fn {o, j} ->
        checked = if o["value"] == c["value"], do: " checked", else: ""

        ~s(<label class="kd-demo-control__segment"><input type="radio" name="#{uid}" value="#{j}"#{checked} data-kd-control="#{i}"><span>#{HTML.esc(o["label"])}</span></label>)
      end)

    [
      ~s(<div class="kd-demo-control" role="radiogroup" aria-labelledby="#{uid}">),
      ~s(<span class="kd-demo-control__label" id="#{uid}">#{HTML.esc(c["label"])}</span>),
      ~s(<span class="kd-demo-control__segments">),
      segs,
      "</span></div>"
    ]
  end

  defp control_html(%{"type" => "checkbox"} = c, uid, i) do
    checked = if c["value"] in [true, "true"], do: " checked", else: ""

    ~s(<label class="kd-demo-control kd-demo-control--check" for="#{uid}"><input type="checkbox" id="#{uid}"#{checked} data-kd-control="#{i}"><span class="kd-demo-control__label">#{HTML.esc(c["label"])}</span></label>)
  end

  defp control_html(%{"type" => type} = c, uid, i) when type in ~w(text number) do
    field(c, uid, ~s(<input type="#{type}" id="#{uid}" class="kd-demo-control__input" value="#{HTML.esc(to_string(c["value"]))}" data-kd-control="#{i}">))
  end

  defp field(c, uid, input),
    do: [~s(<label class="kd-demo-control" for="#{uid}"><span class="kd-demo-control__label">#{HTML.esc(c["label"])}</span>), input, "</label>"]

  # ── runtime ────────────────────────────────────────────────────────────────

  @doc """
  The asset that wires every bar: `priv/web/keendocs/demo-controls.js`, as a module, so it runs
  after the component's module (head) and before the demos' `:::run` modules (footer assets lead
  the footer) — bindings apply to an upgraded element and `control()` finds the bar ready.
  """
  def runtime, do: ~s(<script type="module" src="/keendocs/demo-controls.js"></script>\n)
end
