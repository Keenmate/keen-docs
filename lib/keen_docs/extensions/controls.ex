defmodule KeenDocs.Extensions.Controls do
  @moduledoc """
  Declared controls and what reacts to them: `:::controls` and `:::when`.

  A `:::controls` bar is one of two things, decided by its `state` attribute:

    * **A demo's bar** (no `state`) — directly after a `:::demo` (before or after its `:::run`),
      drawn *inside* the demo above its live area; its controls drive the demo's element
      (bindings, or `control(name, fn)` in `:::run`). See `KeenDocs.Extensions.Demo`.
    * **A named state** (`:::controls{state=complaint}`) — stands anywhere, rendered where it is
      written; `:::when` blocks read it. Its *scope* says what it is:
      * **page** (the default) — the reader's situation for the whole page: its values travel in
        the URL, and a compact copy (the *pin*, a strip docked at the top of the content) shows
        while the bar is scrolled away and content reading the state is on screen.
      * **local** (`:::controls{state=ex1 local}`) — one example's knobs: not in the URL, framed
        together with the `:::when` blocks it drives (when they are its siblings), and only one
        local pin shows at a time — the example being read.
      A page sets the default with front matter `controls: local`; `page` on a bar overrides it.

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

  alias KeenDocs.Extensions.Condition
  alias KeenDocs.Extensions.ControlsBar, as: Bar
  alias KeenMarkdown.{Context, HTML, Renderer}

  @impl true
  def directives, do: ~w(controls when)

  @impl true
  def raw_directives, do: ~w(controls)

  @impl true
  def document(meta, tree, ctx) do
    {demos, paired} = pair(tree)
    bars = state_bars(tree, default_scope(meta))
    states = for {:ok, name, controls, _scope, _layout} <- bars, into: %{}, do: {name, controls}
    locals = for {:ok, name, _controls, "local", _layout} <- bars, do: name
    {bar_marks, when_marks} = frames(tree, locals)

    Context.put_private(ctx, __MODULE__, %{
      demos: demos,
      paired: paired,
      bars: bars,
      states: states,
      bar_marks: bar_marks,
      when_marks: when_marks
    })
  end

  # ── rendering ──────────────────────────────────────────────────────────────

  @impl true
  def render({:directive, "controls", %{"state" => _}, _children}, ctx) do
    {mark, ctx} = pop(ctx, :bar_marks)

    case pop(ctx, :bars) do
      {{:ok, name, controls, scope, layout}, ctx} -> {framed(mark, state_bar(name, controls, scope, layout)), runtime(ctx)}
      {{:error, message}, ctx} -> {framed(mark, Bar.error(message)), ctx}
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
    # Popped before the children render: a nested :::when comes later in the (pre-order) queue.
    {mark, ctx} = pop(ctx, :when_marks)
    {html, ctx} = render_when(attrs, children, ctx)
    {framed(mark, html), ctx}
  end

  defp render_when(attrs, children, ctx) do
    states = get(ctx).states
    {body, ctx} = Renderer.render_nodes(children, ctx)

    case conditions(attrs, states) do
      {:ok, tree} ->
        # Initial values, an inactive control (its own `when:` off) read as empty — as the runtime does.
        values = Map.new(states, fn {s, controls} -> {s, Bar.effective(controls)} end)
        on? = Condition.eval(tree, fn [s, n] -> values[s][n] end)
        caption = Condition.describe(tree, fn [s, n] -> Enum.find(states[s], &(&1["name"] == n)) end)
        data = tree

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

      {{attrs, body}, ctx} ->
        with {:ok, layout} <- Bar.layout(attrs), {:ok, controls} <- Bar.parse(body, :demo) do
          {Bar.render(controls, id, layout), runtime(ctx)}
        else
          {:error, message} -> {Bar.error(message), ctx}
        end
    end
  end

  # The bar where it is written, then its pin: a strip holding a summary button (filled by the
  # runtime) and a second copy of the controls in a popover — both copies are views of one state,
  # kept in sync by the runtime, which also moves the strip to the top of the content's scroll box.
  defp state_bar(name, controls, scope, layout) do
    uid = "kd-state-#{name}"
    data = [{"data-kd-state", name}, {"data-kd-scope", scope}]

    [
      Bar.render(controls, uid, [class: "kd-controls--state", attrs: [{"id", uid} | data]] ++ layout),
      ~s(<div class="kd-state-pin" data-kd-pin="#{HTML.esc(name)}" data-kd-scope="#{scope}" hidden>),
      ~s(<button type="button" class="kd-state-pin__summary" aria-expanded="false" aria-controls="#{uid}-pin"></button>),
      ~s(<div class="kd-state-pin__panel" id="#{uid}-pin">),
      Bar.render(controls, "#{uid}-pin", [class: "kd-controls--state", attrs: data] ++ layout),
      "</div></div>"
    ]
  end

  # A local state's frame opens on its first block and closes after its last (see frames/2).
  defp framed(nil, html), do: html

  defp framed(%{open: open, close: close?}, html) do
    [
      if(open, do: ~s(<div class="kd-scope" data-kd-scope="#{HTML.esc(open)}">), else: ""),
      html,
      if(close?, do: "</div>", else: "")
    ]
  end

  defp runtime(ctx), do: Context.put_asset(ctx, Bar.runtime_key(), :footer, Bar.runtime())

  # `complaint.channel=phone` → {"complaint", control, "phone"}, checked against the declared states.
  defp conditions(attrs, _states) when map_size(attrs) == 0,
    do: {:error, ~s(needs a condition, e.g. :::when{complaint.channel=phone} or :::when{if="complaint.vip or complaint.severity = major"})}

  # The full language: :::when{if="…"} (KeenDocs.Extensions.Condition), references as state.control.
  defp conditions(%{"if" => source} = attrs, states) do
    lookup = fn raw ->
      with {:ok, {state, c, _}} <- condition(raw, :any, states), do: {:ok, [state, c["name"]], c}
    end

    cond do
      map_size(attrs) > 1 -> {:error, "use either if=\"…\" or the short form (state.control=value …), not both"}
      not is_binary(source) -> {:error, ~s(if="…" needs a condition)}
      true -> with {:ok, tree} <- Condition.parse(source), do: Condition.resolve(tree, lookup)
    end
  end

  # The short form — state.control=value pairs, all of them true — is the same tree, ANDed equalities.
  defp conditions(attrs, states) do
    Enum.reduce_while(attrs, {:ok, []}, fn {key, value}, {:ok, acc} ->
      case condition(key, value, states) do
        {:ok, c} -> {:cont, {:ok, [c | acc]}}
        error -> {:halt, error}
      end
    end)
    |> case do
      # Attributes arrive as a map (no author order), so captions follow the bar's control order.
      {:ok, acc} ->
        tree =
          acc
          |> Enum.sort_by(fn {s, c, _} -> {s, Enum.find_index(states[s], &(&1 == c))} end)
          |> Enum.map(fn {s, c, v} -> ["=", [s, c["name"]], v] end)

        {:ok, if(length(tree) == 1, do: hd(tree), else: ["and" | tree])}

      error ->
        error
    end
  end

  defp condition(key, value, states) do
    value = if value == true, do: "true", else: value

    with [state, name] <- String.split(key, ".", parts: 2),
         {:state, {:ok, controls}} <- {:state, Map.fetch(states, state)},
         {:control, c} when c != nil <- {:control, Enum.find(controls, &(&1["name"] == name))},
         {:value, true} <- {:value, value == :any or Bar.allowed(c) == :any or value in Bar.allowed(c)} do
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

  # The page's default scope, from front matter `controls: local | page` (absent = page).
  defp default_scope(meta) do
    case meta["controls"] do
      nil -> {:ok, "page"}
      v when v in ["page", "local"] -> {:ok, v}
      v -> {:error, "front matter `controls: #{v}` — use local or page"}
    end
  end

  defp scope(attrs, default) do
    case {attrs["local"], attrs["page"]} do
      {true, true} -> {:error, "`local` or `page`, not both"}
      {true, _} -> {:ok, "local"}
      {_, true} -> {:ok, "page"}
      _ -> default
    end
  end

  # Every state bar in render order: `{:ok, name, controls, scope, layout}` or `{:error, message}`. A name
  # declared twice is an error on the second bar (the first one stays the state).
  defp state_bars(tree, default) do
    tree
    |> collect_states()
    |> Enum.map_reduce(MapSet.new(), fn {name, attrs, body}, seen ->
      cond do
        not Regex.match?(~r/^[a-z][a-z0-9_-]*$/, name) ->
          {{:error, "state name `#{name}` — use lowercase letters, digits, - and _"}, seen}

        MapSet.member?(seen, name) ->
          {{:error, "page state `#{name}` is already declared above — one bar per state"}, seen}

        true ->
          with {:ok, scope} <- scope(attrs, default),
               {:ok, layout} <- Bar.layout(attrs),
               {:ok, controls} <- Bar.parse(body, :state) do
            {{:ok, name, controls, scope, layout}, MapSet.put(seen, name)}
          else
            {:error, message} -> {{:error, message}, seen}
          end
      end
    end)
    |> elem(0)
  end

  defp collect_states(nodes) do
    Enum.flat_map(nodes, fn
      {:directive, "controls", %{"state" => name} = attrs, children} -> [{to_string(name), attrs, raw_text(children)}]
      {:directive, _, _, children} when is_list(children) -> collect_states(children)
      _ -> []
    end)
  end

  # Frames for local states. A local state's bar and the :::when blocks reading it are framed together
  # when they share one list of siblings (directly, or via the blocks containing them) and both ends
  # of that run are the state's own blocks — those two blocks emit the frame's tags. A run that
  # overlaps another frame in the same list, or a state with no readers, gets no frame.
  # Returns one mark (`nil` or `%{open: name | nil, close: bool}`) per state bar and per :::when, in
  # render (pre-)order — the order their render clauses pop them.
  defp frames(tree, locals) do
    items = walk(tree, [])

    {marks, _ranges} =
      Enum.reduce(locals, {%{}, []}, fn name, {marks, ranges} ->
        bar = Enum.find_value(items, fn {path, {:bar, ^name}} -> path; _ -> nil end)
        readers = for {path, {:when, read}} <- items, name in read, do: path

        with true <- readers != [],
             {prefix, lo, hi} = range <- frame(bar, readers),
             false <- Enum.any?(ranges, fn {p, l, h} -> p == prefix and not (hi < l or lo > h) end) do
          marks =
            marks
            |> Map.update(prefix ++ [lo], %{open: name, close: false}, &%{&1 | open: name})
            |> Map.update(prefix ++ [hi], %{open: nil, close: true}, &%{&1 | close: true})

          {marks, [range | ranges]}
        else
          _ -> {marks, ranges}
        end
      end)

    {for({path, {:bar, _}} <- items, do: marks[path]), for({path, {:when, _}} <- items, do: marks[path])}
  end

  defp frame(nil, _readers), do: nil

  defp frame(bar, readers) do
    paths = [bar | readers]
    prefix = Enum.reduce(paths, &common_prefix/2)
    depth = length(prefix)

    if Enum.any?(paths, &(length(&1) == depth)) do
      nil
    else
      {lo, hi} = paths |> Enum.map(&Enum.at(&1, depth)) |> Enum.min_max()
      if (prefix ++ [lo]) in paths and (prefix ++ [hi]) in paths, do: {prefix, lo, hi}
    end
  end

  defp common_prefix([x | a], [x | b]), do: [x | common_prefix(a, b)]
  defp common_prefix(_, _), do: []

  # State bars and :::when blocks with their tree paths, in pre-order (the render order).
  defp walk(nodes, path) do
    nodes
    |> Enum.with_index()
    |> Enum.flat_map(fn
      {{:directive, "controls", %{"state" => name}, _}, i} ->
        [{path ++ [i], {:bar, to_string(name)}}]

      {{:directive, "when", attrs, children}, i} ->
        [{path ++ [i], {:when, read_states(attrs)}} | walk(children, path ++ [i])]

      {{:directive, _, _, children}, i} when is_list(children) ->
        walk(children, path ++ [i])

      _ ->
        []
    end)
  end

  # The states a :::when reads — from its expression, or the keys of the short form.
  defp read_states(%{"if" => source}) when is_binary(source) do
    case Condition.parse(source) do
      {:ok, tree} -> tree |> Condition.refs() |> Enum.map(&(&1 |> String.split(".") |> hd())) |> Enum.uniq()
      _ -> []
    end
  end

  defp read_states(attrs), do: attrs |> Map.keys() |> Enum.map(&(&1 |> String.split(".") |> hd())) |> Enum.uniq()

  # Pair every demo with the demo bar among the run/controls blocks right after it. `demos` holds
  # one controls body (or nil) per demo; `paired` one boolean per demo-style `:::controls`.
  defp pair(nodes) do
    nodes = Enum.reject(nodes, &blank?/1)

    Enum.with_index(nodes)
    |> Enum.reduce({[], []}, fn
      {{:directive, "demo", _, _}, i}, {demos, paired} ->
        companions = nodes |> Enum.drop(i + 1) |> Enum.take_while(&companion?/1)
        body = Enum.find_value(companions, fn {:directive, "controls", a, ch} -> {a, raw_text(ch)}; _ -> nil end)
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

  defp get(ctx),
    do: Context.get_private(ctx, __MODULE__, %{demos: [], paired: [], bars: [], states: %{}, bar_marks: [], when_marks: []})

  defp pop(ctx, key) do
    state = get(ctx)

    case Map.fetch!(state, key) do
      [head | rest] -> {head, Context.put_private(ctx, __MODULE__, Map.put(state, key, rest))}
      [] -> {nil, ctx}
    end
  end
end
