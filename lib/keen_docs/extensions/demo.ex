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

  A demo's `:::controls` bar is owned by `KeenDocs.Extensions.Controls`, which pairs bars with
  demos on the whole tree before rendering; a demo asks it for its bar (`Controls.demo_bar/2`)
  and draws it above the live area, so the bar needs no client-side moving.

  Demo ids come from a per-document counter, so the same document always renders to the
  same bytes — see `KeenMarkdown.Context`.
  """

  use KeenMarkdown.Extension

  alias KeenDocs.Extensions.Controls
  alias KeenMarkdown.{Context, Renderer}

  @impl true
  def directives, do: ~w(demo run)

  @impl true
  def raw_directives, do: ~w(demo run)

  @impl true
  def render({:directive, "demo", attrs, children}, ctx) do
    code = raw_text(children)
    lang = attrs["lang"] || "html"
    {id, ctx} = Context.next_demo_id(ctx)
    {bar, ctx} = Controls.demo_bar(ctx, id)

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
      const control = (name, fn) => { const bar = root.querySelector(":scope > .kd-controls"); if (bar && bar.kdControl) bar.kdControl(name, fn); };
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
