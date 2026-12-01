defmodule KeenDocs.Extensions.Controls do
  @moduledoc """
  Declared controls and what reacts to them: `:::controls` and `:::when`.

  A `:::controls` bar is one of two things, decided by its `state` attribute:

    * **A demo's bar** (no `state`) — directly after a `:::demo` (before or after its `:::run`),
      drawn *inside* the demo above its live area; its controls drive the demo's element
      (bindings, or `control(name, fn)` in `:::run`). See `KeenDocs.Extensions.Demo`.
    * **A page state** (`:::controls{state=complaint}`) — stands anywhere, rendered where it is
      written, holds named values for the whole page. A compact copy (the *pin*, a strip docked at the top of the content) sticks under the
      navbar while the bar is scrolled away and content reading the state is on screen.

  `:::when{complaint.channel=phone complaint.vip=true}` shows its content only while every
  condition holds (`state.control=value`, ANDed). Every branch is rendered on the server with a
  caption ("When Channel = Phone · VIP customer"); the runtime only hides the ones that don't
  apply. Without JavaScript — and in print without it — every branch shows, captioned.

  Both the demo pairing and the page states are worked out on the **whole tree** in `document/3`,
  before anything renders: a demo knows its bar, and a `:::when` can read a state declared below
  it. The results wait in this extension's private store as queues popped in render order
  (depth-first, document order — the order `next_demo_id` hands out ids). Deterministic, no globals.
  """

  use KeenMarkdown.Extension

  alias KeenDocs.Extensions.ControlsBar, as: Bar
  alias KeenMarkdown.{Context, HTML, Renderer}

  @impl true
  def directives, do: ~w(controls when)

  @impl true
  def raw_directives, do: ~w(controls)

  @impl true
  def document(_meta, tree, ctx) do
    {demos, paired} = pair(tree)
    bars = state_bars(tree)
    states = for {:ok, name, controls} <- bars, into: %{}, do: {name, controls}

    Context.put_private(ctx, __MODULE__, %{demos: demos, paired: paired, bars: bars, states: states})
  end

  # ── rendering ──────────────────────────────────────────────────────────────

  @impl true
  def render({:directive, "controls", %{"state" => _}, _children}, ctx) do
    case pop(ctx, :bars) do
      {{:ok, name, controls}, ctx} -> {state_bar(name, controls), runtime(ctx)}
      {{:error, message}, ctx} -> {Bar.error(message), ctx}
    end
  end

  def render({:directive, "controls", _attrs, _children}, ctx) do
    # The paired demo already drew the bar; a stray one says why it shows nothing.
    case pop(ctx, :paired) do
      {true, ctx} -> {"", ctx}
      {_, ctx} -> {Bar.error("must directly follow a :::demo (or its :::run) — or name a page state: :::controls{state=…}"), ctx}
    end
  end

  def render({:directive, "when", attrs, children}, ctx) do
    states = get(ctx).states
    {body, ctx} = Renderer.render_nodes(children, ctx)

    case conditions(attrs, states) do
      {:ok, conds} ->
        on? = Enum.all?(conds, fn {_s, c, v} -> Bar.text(c["value"]) == v end)
        caption = Enum.map_join(conds, " · ", fn {_s, c, v} -> Bar.describe(c, v) end)
        data = Enum.map(conds, fn {s, c, v} -> [s, c["name"], v] end)

        {[
           ~s(<div class="kd-when#{if on?, do: "", else: " kd-when--off"}" data-kd-when="#{HTML.esc(Jason.encode!(data))}">),
           ~s(<div class="kd-when__caption">When #{HTML.esc(caption)}</div>),
           body,
           "</div>"
         ], ctx}

      {:error, message} ->
        {[Bar.error("when", message), body], ctx}
    end
  end

  @doc """
  The bar paired with the demo being rendered (`id`), or `""` — called by
  `KeenDocs.Extensions.Demo` for every demo, in order.
  """
  def demo_bar(ctx, id) do
    case pop(ctx, :demos) do
      {nil, ctx} ->
        {"", ctx}

      {body, ctx} ->
        case Bar.parse(body, :demo) do
          {:ok, controls} -> {Bar.render(controls, id), runtime(ctx)}
          {:error, message} -> {Bar.error(message), ctx}
        end
    end
  end

  # The bar where it is written, then its pin: a strip holding a summary button (filled by the
  # runtime) and a second copy of the controls in a popover — both copies are views of one state,
  # kept in sync by the runtime, which also moves the strip to the top of the content's scroll box.
  defp state_bar(name, controls) do
    uid = "kd-state-#{name}"
    data = [{"data-kd-state", name}]

    [
      Bar.render(controls, uid, class: "kd-controls--state", attrs: [{"id", uid} | data]),
      ~s(<div class="kd-state-pin" data-kd-pin="#{HTML.esc(name)}" hidden>),
      ~s(<button type="button" class="kd-state-pin__summary" aria-expanded="false" aria-controls="#{uid}-pin"></button>),
      ~s(<div class="kd-state-pin__panel" id="#{uid}-pin">),
      Bar.render(controls, "#{uid}-pin", class: "kd-controls--state", attrs: data),
      "</div></div>"
    ]
  end

  defp runtime(ctx), do: Context.put_asset(ctx, Bar.runtime_key(), :footer, Bar.runtime())

  # `complaint.channel=phone` → {"complaint", control, "phone"}, checked against the declared states.
  defp conditions(attrs, _states) when map_size(attrs) == 0,
    do: {:error, "needs a condition, e.g. :::when{complaint.channel=phone}"}

  defp conditions(attrs, states) do
    Enum.reduce_while(attrs, {:ok, []}, fn {key, value}, {:ok, acc} ->
      case condition(key, value, states) do
        {:ok, c} -> {:cont, {:ok, [c | acc]}}
        error -> {:halt, error}
      end
    end)
    |> case do
      # Attributes arrive as a map (no author order), so captions follow the bar's control order.
      {:ok, acc} -> {:ok, Enum.sort_by(acc, fn {s, c, _} -> {s, Enum.find_index(states[s], &(&1 == c))} end)}
      error -> error
    end
  end

  defp condition(key, value, states) do
    value = if value == true, do: "true", else: value

    with [state, name] <- String.split(key, ".", parts: 2),
         {:state, {:ok, controls}} <- {:state, Map.fetch(states, state)},
         {:control, c} when c != nil <- {:control, Enum.find(controls, &(&1["name"] == name))},
         {:value, true} <- {:value, Bar.allowed(c) == :any or value in Bar.allowed(c)} do
      {:ok, {state, c, value}}
    else
      [_] ->
        {:error, "`#{key}` should be state.control=value, e.g. complaint.channel=phone"}

      {:state, :error} ->
        state = key |> String.split(".") |> hd()
        {:error, "no page state `#{state}` — declare it with :::controls{state=#{state}}"}

      {:control, nil} ->
        [state, name] = String.split(key, ".", parts: 2)
        {:error, "state `#{state}` has no control `#{name}`"}

      {:value, false} ->
        [state, name] = String.split(key, ".", parts: 2)
        c = Enum.find(states[state], &(&1["name"] == name))
        {:error, "`#{key}` can't be `#{value}` — use one of: #{Enum.join(Bar.allowed(c), ", ")}"}
    end
  end

  # ── the whole-tree pass ────────────────────────────────────────────────────

  # Every page-state bar in render order: `{:ok, name, controls}` or `{:error, message}`. A name
  # declared twice is an error on the second bar (the first one stays the state).
  defp state_bars(tree) do
    tree
    |> collect_states()
    |> Enum.map_reduce(MapSet.new(), fn {name, body}, seen ->
      cond do
        not Regex.match?(~r/^[a-z][a-z0-9_-]*$/, name) ->
          {{:error, "state name `#{name}` — use lowercase letters, digits, - and _"}, seen}

        MapSet.member?(seen, name) ->
          {{:error, "page state `#{name}` is already declared above — one bar per state"}, seen}

        true ->
          case Bar.parse(body, :state) do
            {:ok, controls} -> {{:ok, name, controls}, MapSet.put(seen, name)}
            {:error, message} -> {{:error, message}, seen}
          end
      end
    end)
    |> elem(0)
  end

  defp collect_states(nodes) do
    Enum.flat_map(nodes, fn
      {:directive, "controls", %{"state" => name}, children} -> [{to_string(name), raw_text(children)}]
      {:directive, _, _, children} when is_list(children) -> collect_states(children)
      _ -> []
    end)
  end

  # Pair every demo with the demo bar among the run/controls blocks right after it. `demos` holds
  # one controls body (or nil) per demo; `paired` one boolean per demo-style `:::controls`.
  defp pair(nodes) do
    nodes = Enum.reject(nodes, &blank?/1)

    Enum.with_index(nodes)
    |> Enum.reduce({[], []}, fn
      {{:directive, "demo", _, _}, i}, {demos, paired} ->
        companions = nodes |> Enum.drop(i + 1) |> Enum.take_while(&companion?/1)
        body = Enum.find_value(companions, fn {:directive, "controls", _, ch} -> raw_text(ch); _ -> nil end)
        {demos ++ [body], paired}

      {{:directive, "controls", attrs, _}, i}, {demos, paired} when not is_map_key(attrs, "state") ->
        # Paired when every block between it and the nearest demo above is a run / demo bar.
        above = nodes |> Enum.take(i) |> Enum.reverse()
        ok = match?([{:directive, "demo", _, _} | _], Enum.drop_while(above, &companion?/1))
        # Only the first bar after a demo is used; a second one is stray.
        first = not Enum.any?(Enum.take_while(above, &companion?/1), &match?({:directive, "controls", _, _}, &1))
        {demos, paired ++ [ok and first]}

      {{:directive, _, _, children}, _i}, {demos, paired} when is_list(children) ->
        {d, p} = pair(children)
        {demos ++ d, paired ++ p}

      _, acc ->
        acc
    end)
  end

  defp companion?({:directive, "run", _, _}), do: true
  defp companion?({:directive, "controls", attrs, _}), do: not is_map_key(attrs, "state")
  defp companion?(_), do: false

  defp blank?({:markdown, text}), do: String.trim(text) == ""
  defp blank?(_), do: false

  defp raw_text(children) do
    children
    |> Enum.map_join("\n", fn
      {:raw, text} -> text
      {:markdown, text} -> text
      _ -> ""
    end)
    |> String.trim("\n")
  end

  defp get(ctx), do: Context.get_private(ctx, __MODULE__, %{demos: [], paired: [], bars: [], states: %{}})

  defp pop(ctx, key) do
    state = get(ctx)

    case Map.fetch!(state, key) do
      [head | rest] -> {head, Context.put_private(ctx, __MODULE__, Map.put(state, key, rest))}
      [] -> {nil, ctx}
    end
  end
end
