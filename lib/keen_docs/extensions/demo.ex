defmodule KeenDocs.Extensions.Demo do
  @moduledoc """
  The **live** directives a docs site needs: `:::demo` and `:::run`.

  Liveness is an explicit directive, never a flag smuggled onto a code fence — the same
  markup renders live in a `:::demo` or as plain source in a `:::code`. Both are raw-body
  directives, so the markup/script inside is captured verbatim.

    * `:::demo{lang=html}` — mounts the markup for real (into `.kd-demo-live`) and shows
      its highlighted source below. `lang` defaults to `html`.
    * `:::run{lang=js}` — executes against the *preceding* demo, with `el` bound to the
      demo's first element and `out/1` printing into the demo's output pane. Its script is
      contributed to the page **footer**, so the element it drives already exists when it
      runs.

  Plain code display (`:::code`, ```` ```lang ````) is generic and lives in
  `KeenMarkdown.Extensions.Code`; only the live-mounting directives are docs-specific and
  stay here.

    * `:::controls` — a declared control bar for the preceding demo (see
      `KeenDocs.Extensions.DemoControls`), drawn *inside* the demo above its live area. It
      may sit before or after the demo's `:::run`; the pairing happens on the whole tree in
      `document/3`, before anything renders, so the bar needs no client-side moving.

  Demo ids come from a per-document counter, so the same document always renders to the
  same bytes — see `KeenMarkdown.Context`.
  """

  use KeenMarkdown.Extension

  alias KeenDocs.Extensions.DemoControls
  alias KeenMarkdown.{Context, Renderer}

  @impl true
  def directives, do: ~w(demo run controls)

  @impl true
  def raw_directives, do: ~w(demo run controls)

  # Pair every demo with the `:::controls` among the run/controls blocks right after it, in
  # render order (depth-first, document order — the order `next_demo_id` hands out ids).
  # `demos` holds one controls body (or nil) per demo; `paired` one boolean per `:::controls`.
  @impl true
  def document(_meta, tree, ctx) do
    {demos, paired} = pair(tree)
    Context.put_private(ctx, __MODULE__, %{demos: demos, paired: paired})
  end

  @impl true
  def render({:directive, "demo", attrs, children}, ctx) do
    code = raw_text(children)
    lang = attrs["lang"] || "html"
    {id, ctx} = Context.next_demo_id(ctx)
    {controls, ctx} = pop(ctx, :demos)
    {bar, ctx} = bar(controls, id, ctx)

    {[
       ~s(<div class="kd-demo" id="#{id}">),
       bar,
       ~s(<div class="kd-demo-live">),
       code,
       "</div>",
       ~s(<details class="kd-demo-source"><summary>source</summary>),
       Renderer.highlight(code, lang, ctx),
       "</details></div>"
     ], ctx}
  end

  def render({:directive, "controls", _attrs, _children}, ctx) do
    # The paired demo already drew the bar; a stray one says why it shows nothing.
    case pop(ctx, :paired) do
      {true, ctx} -> {"", ctx}
      {_, ctx} -> {DemoControls.error("must directly follow a :::demo (or its :::run)"), ctx}
    end
  end

  def render({:directive, "run", _attrs, children}, ctx) do
    code = raw_text(children)

    case Context.last_demo(ctx) do
      nil ->
        # Surface a stray run rather than silently binding to some earlier demo.
        {~s(<div class="kd-demo-orphan">A <code>:::run</code> block needs a <code>:::demo</code> above it.</div>),
         ctx}

      id ->
        {"", Context.put_footer(ctx, script(id, code))}
    end
  end

  defp bar(nil, _id, ctx), do: {"", ctx}

  defp bar(body, id, ctx) do
    case DemoControls.parse(body) do
      {:ok, controls} ->
        {DemoControls.render(controls, id), Context.put_asset(ctx, "kd-demo-controls", :footer, DemoControls.runtime())}

      {:error, message} ->
        {DemoControls.error(message), ctx}
    end
  end

  defp pop(ctx, key) do
    state = Context.get_private(ctx, __MODULE__, %{demos: [], paired: []})

    case Map.fetch!(state, key) do
      [head | rest] -> {head, Context.put_private(ctx, __MODULE__, Map.put(state, key, rest))}
      [] -> {nil, ctx}
    end
  end

  defp pair(nodes) do
    nodes = Enum.reject(nodes, &blank?/1)

    Enum.with_index(nodes)
    |> Enum.reduce({[], []}, fn
      {{:directive, "demo", _, _}, i}, {demos, paired} ->
        companions = nodes |> Enum.drop(i + 1) |> Enum.take_while(&companion?/1)
        body = Enum.find_value(companions, fn {:directive, "controls", _, ch} -> raw_text(ch); _ -> nil end)
        {demos ++ [body], paired}

      {{:directive, "controls", _, _}, i}, {demos, paired} ->
        # Paired when every block between it and the nearest demo above is a run / controls.
        before = nodes |> Enum.take(i) |> Enum.reverse() |> Enum.drop_while(&companion?/1)
        ok = match?([{:directive, "demo", _, _} | _], before)
        # Only the first controls after a demo is used; a second one is stray.
        first = not Enum.any?(Enum.take(nodes, i) |> Enum.reverse() |> Enum.take_while(&companion?/1), &match?({:directive, "controls", _, _}, &1))
        {demos, paired ++ [ok and first]}

      {{:directive, _, _, children}, _i}, {demos, paired} when is_list(children) ->
        {d, p} = pair(children)
        {demos ++ d, paired ++ p}

      _, acc ->
        acc
    end)
  end

  defp companion?({:directive, name, _, _}) when name in ["run", "controls"], do: true
  defp companion?(_), do: false

  defp blank?({:markdown, text}), do: String.trim(text) == ""
  defp blank?(_), do: false

  # The raw body arrives as a single `{:raw, text}` child; trim only surrounding blank
  # lines so indentation inside the markup/script is preserved.
  defp raw_text(children) do
    children
    |> Enum.map_join("\n", fn
      {:raw, text} -> text
      {:markdown, text} -> text
      _ -> ""
    end)
    |> String.trim("\n")
  end

  defp script(id, code) do
    """
    <script type="module">
    (function () {
      const root = document.getElementById("#{id}");
      if (!root) return;
      const el = root.querySelector(".kd-demo-live > *") || root;
      const control = (name, fn) => { const bar = root.querySelector(".kd-demo-controls"); if (bar && bar.kdControl) bar.kdControl(name, fn); };
      const out = (v) => {
        let o = root.querySelector(".kd-out");
        if (!o) {
          o = document.createElement("pre"); o.className = "kd-out";
          (root.querySelector(".kd-demo-live") || root).appendChild(o);
          // The log's top gap separates it from a visible component; a boxless one (a palette, a
          // dialog host) leaves the log as the first thing in the pane, so it drops the gap.
          const prev = o.previousElementSibling;
          if (!prev || prev.offsetHeight === 0) o.classList.add("kd-out--first");
        }
        o.textContent = typeof v === "string" ? v : JSON.stringify(v, null, 2);
      };
    #{code}
    })();
    </script>
    """
  end
end
