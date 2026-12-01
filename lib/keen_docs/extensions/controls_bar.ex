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

  **Groups**, for a big panel — each holds its controls indented under `controls:`:

      - group: Paging
        collapsed: true                  # optional: a closed <details>
        controls:
          - type: checkbox
            label: Paging

  Groups sit side by side as columns (`:::controls{cols=N}` caps how many), each control a
  label/input row inside its group; `wide: true` gives a control the group's full width. A panel
  either has groups or loose controls, not both; without groups the bar is one row.

  **Actions** — `- actions:` with its controls indented under it, last in the list: a fixed row at
  the panel's bottom, its controls at the end, so Refresh / Run buttons don't move when the knobs
  above wrap. Works with groups and without.

  A **page-state** bar (`:::controls{state=…}`) has no element to drive: no bindings and no
  buttons — its values are read by `:::when` blocks.

  The bar carries its spec as JSON; one module (`priv/web/keendocs/controls.js`) wires every bar.
  """

  alias KeenDocs.Extensions.Condition
  alias KeenMarkdown.HTML

  @types ~w(button select segmented radio checkbox text number)
  @choices ~w(select segmented radio)
  @bindings ~w(attribute property call)
  @inactive ~w(hide disable)

  @doc """
  Parse a controls body into `{:ok, controls}` or `{:error, message}`. `kind` is `:demo` (a bar
  driving a demo's element) or `:state` (a named page state read by `:::when`).
  """
  def parse(body, kind \\ :demo) do
    case YamlElixir.read_from_string(body) do
      {:ok, list} when is_list(list) and list != [] ->
        with {:ok, sections} <- sections(list),
             {:ok, controls} <- flatten(sections, kind),
             {:ok, controls} <- unique_names(controls) do
          conditions(controls)
        end

      {:ok, _} ->
        {:error, "the body must be a YAML list of controls"}

      {:error, %{message: msg}} ->
        {:error, "invalid YAML: #{msg}"}

      {:error, _} ->
        {:error, "invalid YAML"}
    end
  end

  # The top-level items: loose controls, `group:` sections (their controls indented under
  # `controls:`), and one `actions:` section, last. Groups and loose controls don't mix — a control
  # outside every group would have no column to go to.
  defp sections(list) do
    with {:ok, sections} <- list |> Enum.with_index(1) |> map_ok(&section/1) do
      kinds = Enum.map(sections, &elem(&1, 0))
      last = List.last(kinds)

      cond do
        Enum.count(kinds, &(&1 == :actions)) > 1 -> {:error, "one `actions:` row per panel"}
        :actions in kinds and last != :actions -> {:error, "`actions:` comes last — after every group and control"}
        :group in kinds and :control in kinds -> {:error, "control #{loose(sections)}: outside every group — put it in a group's `controls:`, or use no groups"}
        true -> {:ok, sections}
      end
    end
  end

  defp loose(sections), do: Enum.find_value(sections, fn {:control, _, i} -> i; _ -> nil end)

  defp section({%{"group" => title} = item, i}) when not is_map_key(item, "type") do
    extra = Map.keys(item) -- ~w(group collapsed controls when inactive)

    cond do
      not is_binary(title) or title == "" -> {:error, "item #{i}: `group` needs a title"}
      extra != [] -> {:error, "group `#{title}`: a group takes `group`, `collapsed`, `when`, `inactive` and `controls` — `#{hd(extra)}` belongs to a control"}
      item["collapsed"] not in [nil, true, false] -> {:error, "group `#{title}`: `collapsed` is true or false"}
      item["inactive"] not in [nil | @inactive] -> {:error, "group `#{title}`: `inactive` is hide or disable"}
      not list?(item["controls"]) -> {:error, "group `#{title}` needs `controls:` — a list of controls, indented under it"}
      true -> {:ok, {:group, %{"title" => title, "collapsed" => item["collapsed"] == true, "when" => item["when"], "inactive" => item["inactive"], "at" => i}, item["controls"]}}
    end
  end

  defp section({%{"actions" => items} = item, i}) when not is_map_key(item, "type") do
    cond do
      map_size(item) > 1 -> {:error, "item #{i}: `actions:` takes only its list of controls, indented under it"}
      not list?(items) -> {:error, "`actions:` needs a list of controls, indented under it"}
      true -> {:ok, {:actions, %{"actions" => true, "at" => i}, items}}
    end
  end

  defp section({item, i}), do: {:ok, {:control, item, i}}

  defp list?(v), do: is_list(v) and v != []

  # Every control in order, each carrying its section (`nil` for a loose one) — the layout reads it.
  defp flatten(sections, kind) do
    sections
    |> map_ok(fn
      {:control, item, i} ->
        with {:error, msg} <- control(item, kind), do: {:error, "control #{i}: #{msg}"}

      {_, section, items} ->
        where = if section["actions"], do: "actions", else: "group `#{section["title"]}`"

        items
        |> Enum.with_index(1)
        |> map_ok(fn {item, j} ->
          case control(item, kind) do
            {:ok, c} -> {:ok, Map.put(c, "group", section)}
            {:error, msg} -> {:error, "#{where}, control #{j}: #{msg}"}
          end
        end)
    end)
    |> case do
      {:ok, nested} -> {:ok, nested |> Enum.map(&(if is_list(&1), do: &1, else: [&1])) |> Enum.concat() |> Enum.map(&Map.put_new(&1, "group", nil))}
      error -> error
    end
  end

  defp map_ok(list, fun) do
    Enum.reduce_while(list, {:ok, []}, fn x, {:ok, acc} ->
      case fun.(x) do
        {:ok, v} -> {:cont, {:ok, [v | acc]}}
        error -> {:halt, error}
      end
    end)
    |> case do
      {:ok, acc} -> {:ok, Enum.reverse(acc)}
      error -> error
    end
  end

  # Each control's condition — its group's `when:` AND its own — parsed and checked against this
  # panel's controls, stored as a tree under "when" (nil: always active). `inactive: hide` (the
  # control's, else its group's) hides an inactive control instead of disabling it.
  defp conditions(controls) do
    by = Map.new(controls, &{&1["name"], &1})

    lookup = fn raw ->
      case by[raw] do
        nil -> {:error, "no control `#{raw}` in this panel"}
        %{"type" => "button"} -> {:error, "`#{raw}` is a button — it has no value to test"}
        c -> {:ok, [raw], c}
      end
    end

    compile = fn
      nil, _where -> {:ok, nil}
      src, where ->
        with {:error, msg} <- (with {:ok, tree} <- Condition.parse(src), do: Condition.resolve(tree, lookup)),
             do: {:error, "#{where}: `when` — #{msg}"}
    end

    with {:ok, controls} <-
           map_ok(controls, fn c ->
             g = c["group"] || %{}
             where = if g["title"], do: "group `#{g["title"]}`", else: "`#{c["name"]}`"

             with {:ok, gw} <- compile.(g["when"], where),
                  {:ok, cw} <- compile.(c["if"], "`#{c["name"]}`") do
               tree = Condition.both(gw, cw)
               hide = (c["inactive"] || g["inactive"]) == "hide"
               {:ok, c |> Map.delete("if") |> Map.put("when", tree) |> Map.put("hide", hide)}
             end
           end),
         :ok <- acyclic(controls) do
      {:ok, controls}
    end
  end

  # A control can't depend on itself, directly or through others.
  defp acyclic(controls) do
    deps = Map.new(controls, fn c -> {c["name"], if(c["when"], do: Enum.map(Condition.refs(c["when"]), &hd/1), else: [])} end)

    Enum.reduce_while(controls, :ok, fn c, :ok ->
      case cycle(c["name"], deps, []) do
        nil -> {:cont, :ok}
        path -> {:halt, {:error, "`when` goes in a circle: #{Enum.join(path, " → ")}"}}
      end
    end)
  end

  defp cycle(name, deps, path) do
    if name in path do
      Enum.reverse([name | path]) |> Enum.drop_while(&(&1 != name))
    else
      Enum.find_value(deps[name] || [], &cycle(&1, deps, [name | path]))
    end
  end

  @doc """
  Which controls are active at `values` (name → value; default: the declared values) — a control
  is active when its condition holds, reading every inactive control as empty. Returns name → bool.
  """
  def activity(controls, values \\ nil) do
    values = values || Map.new(controls, &{&1["name"], &1["value"]})
    by = Map.new(controls, &{&1["name"], &1})
    Map.new(controls, &{&1["name"], active?(&1, by, values)})
  end

  @doc "Each control's value as text, empty for an inactive one — what `:::when` reads."
  def effective(controls, values \\ nil) do
    values = values || Map.new(controls, &{&1["name"], &1["value"]})
    by = Map.new(controls, &{&1["name"], &1})
    Map.new(controls, &{&1["name"], effective(&1, by, values)})
  end

  defp active?(%{"when" => nil}, _by, _values), do: true
  defp active?(%{"when" => tree}, by, values), do: Condition.eval(tree, fn [n] -> effective(by[n], by, values) end)
  defp effective(c, by, values), do: if(active?(c, by, values), do: text(values[c["name"]]), else: "")

  @doc """
  A bar's layout from its directive attributes: `cols=N` (1–6) caps how many groups sit side by
  side; without it the groups fill the width.
  """
  def layout(attrs) do
    case attrs["cols"] do
      nil ->
        {:ok, []}

      v ->
        case Integer.parse(to_string(v)) do
          {n, ""} when n in 1..6 -> {:ok, [cols: n]}
          _ -> {:error, "`cols=#{v}` — a number from 1 to 6"}
        end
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
      item["inactive"] not in [nil | @inactive] -> {:error, "`inactive` is hide or disable"}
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
      "variant" => item["variant"],
      "wide" => item["wide"] == true,
      "if" => item["when"],
      "inactive" => item["inactive"]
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
        |> Map.take(~w(type label name attribute property call args value when))
        |> Map.put("hide", c["hide"] || nil)
        |> Map.put("values", Enum.map(c["options"], & &1["value"]))
        |> Map.put("labels", Enum.map(c["options"], & &1["label"]))
        |> Map.put("group", c["group"] && c["group"]["title"])
        |> Map.reject(fn {_, v} -> v == nil end)
      end)

    act = activity(controls)
    by = Map.new(controls, &{&1["name"], &1})
    html = controls |> Enum.with_index() |> Enum.map(fn {c, i} -> {c, conditional(c, i, act, by, control_html(c, "#{uid}-c#{i}", i))} end)
    {actions, html} = Enum.split_with(html, fn {c, _} -> c["group"]["actions"] end)
    grouped? = Enum.any?(html, fn {c, _} -> c["group"] end)
    class = Enum.join(["kd-controls" | List.wrap(opts[:class])] ++ if(grouped?, do: ["kd-controls--grouped"], else: []), " ")
    extra = Enum.map(opts[:attrs] || [], fn {k, v} -> ~s( #{k}="#{HTML.esc(v)}") end)
    style = if opts[:cols], do: ~s( style="--kd-cols: #{opts[:cols]}"), else: ""

    body =
      if grouped?,
        do: html |> Enum.chunk_by(fn {c, _} -> c["group"] end) |> Enum.map(&group_html(&1, act)),
        else: Enum.map(html, &elem(&1, 1))

    # The actions row: the panel's last row, its controls at the end — a Refresh button stays put
    # however the knobs above it wrap (pure-admin's card footer actions).
    row = if actions == [], do: [], else: [~s(<div class="kd-controls__actions">), Enum.map(actions, &elem(&1, 1)), "</div>"]

    [~s(<div class="#{class}"#{extra}#{style} data-kd-controls="#{HTML.esc(Jason.encode!(spec))}">), body, row, "</div>"]
  end

  # A group: a fieldset with its title as the legend, or — `collapsed: true` — a closed <details>.
  # The controls above the first heading form a group without a title.
  # A group whose every control is hidden hides too (the runtime keeps that up to date).
  defp group_html([{%{"group" => g}, _} | _] = items, act) do
    fields = [~s(<div class="kd-controls__fields">), Enum.map(items, &elem(&1, 1)), "</div>"]
    hidden = if Enum.all?(items, fn {c, _} -> c["hide"] and not act[c["name"]] end), do: " hidden", else: ""

    cond do
      g == nil ->
        [~s(<div class="kd-controls__group"#{hidden}>), fields, "</div>"]

      g["collapsed"] ->
        [~s(<details class="kd-controls__group"#{hidden}><summary class="kd-controls__legend">#{HTML.esc(g["title"])}</summary>), fields, "</details>"]

      true ->
        [~s(<fieldset class="kd-controls__group"#{hidden}><legend class="kd-controls__legend">#{HTML.esc(g["title"])}</legend>), fields, "</fieldset>"]
    end
  end

  # A control with a condition sits in a `display: contents` fieldset — still its grid / row's item
  # — that is disabled (every input inside, natively) or hidden while the condition is off. Its
  # tooltip says what it waits for. Server-set for the declared values, so nothing flashes.
  defp conditional(%{"when" => nil}, _i, _act, _by, html), do: html

  defp conditional(c, i, act, by, html) do
    why = Condition.describe(c["when"], fn [n] -> by[n] end)
    off = cond do
      act[c["name"]] -> ""
      c["hide"] -> " hidden"
      true -> " disabled"
    end

    [~s(<fieldset class="kd-control-if" data-kd-if="#{i}" title="Only when #{HTML.esc(why)}"#{off}>), html, "</fieldset>"]
  end

  @doc "A bar (or a `:::when`) that didn't check out: the author sees why, the reader a plain notice."
  def error(directive \\ "controls", message),
    do: ~s(<div class="kd-demo-orphan"><code>:::#{directive}</code> — #{HTML.esc(message)}</div>)

  defp control_html(%{"type" => "button"} = c, _uid, i) do
    variant = if c["variant"] == "primary", do: "kd-btn--primary", else: "kd-btn--secondary"
    ~s(<button type="button" class="kd-btn kd-btn--sm #{variant}#{wide(c)}" data-kd-control="#{i}">#{HTML.esc(c["label"])}</button>)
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

    ~s(<label class="kd-control kd-control--check#{wide(c)}" for="#{uid}"><input type="checkbox" id="#{uid}"#{checked} data-kd-control="#{i}"><span class="kd-control__label">#{HTML.esc(c["label"])}</span></label>)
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
      ~s(<div class="kd-control#{wide(c)}" role="radiogroup" aria-labelledby="#{uid}">),
      ~s(<span class="kd-control__label" id="#{uid}">#{HTML.esc(c["label"])}</span>),
      ~s(<span class="kd-control__#{group}">),
      items,
      "</span></div>"
    ]
  end

  defp wide(c), do: if(c["wide"], do: " kd-control--wide", else: "")

  defp field(c, uid, input),
    do: [~s(<label class="kd-control#{wide(c)}" for="#{uid}"><span class="kd-control__label">#{HTML.esc(c["label"])}</span>), input, "</label>"]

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
