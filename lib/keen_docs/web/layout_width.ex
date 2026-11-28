defmodule KeenDocs.Web.LayoutWidth do
  @moduledoc """
  The two page-width knobs, resolved per request.

    * **container** — the width of the whole app shell, pure-admin's fluid / container model:
      `"fluid"` (full viewport, no class) or a `pc-container-<size>` body class from pure-css
      (`sm` 768 · `md` 1024 · `lg` 1280 · `xl` 1600 · `2xl` 1920 — centred, framed).
    * **content** — keen-docs' own reading measure inside the main column: `"readable"` caps the
      text column (`.pc-layout__main__inner` max-width) so lines stay a comfortable length; `"full"`
      lets it use the whole main area. A body class `kd-content--<value>`.

  Precedence, highest first: the reader's choice (`kd-layout` / `kd-content` cookies, written by the
  settings panel) → the doc set's `settings.layout` → the theme's render block `width` → the
  defaults (`fluid` + `readable`). Every value is whitelisted, so a cookie can never inject a class.
  Both are server-rendered on `<body>` — no flash; the settings panel also flips the class live.
  """

  @containers [
    {"fluid", "Fluid (full width)"},
    {"sm", "Small (768px)"},
    {"md", "Medium (1024px)"},
    {"lg", "Large (1280px)"},
    {"xl", "Extra large (1600px)"},
    {"2xl", "2× large (1920px)"}
  ]
  @contents [{"readable", "Readable"}, {"full", "Full width"}]

  @defaults %{"container" => "fluid", "content" => "readable"}

  @doc "The default widths (also the render contract's `width` default)."
  def defaults, do: @defaults

  @doc "`[{value, label}]` for the settings panel's container select."
  def container_choices, do: @containers

  @doc "`[{value, label}]` for the settings panel's content select."
  def content_choices, do: @contents

  @doc "True when `value` is a known value for `key` (`\"container\"` / `\"content\"`)."
  def valid?("container", v), do: List.keymember?(@containers, v, 0)
  def valid?("content", v), do: List.keymember?(@contents, v, 0)
  def valid?(_key, _v), do: false

  @doc """
  The SITE's widths: the theme render block's `width` overlaid by the doc set's `settings.layout`.
  Unknown values are skipped key by key, falling through to the layer below.
  """
  def site(render_width, docset_layout) do
    @defaults
    |> overlay(render_width)
    |> overlay(docset_layout)
  end

  @doc "The effective widths: the reader's choice (valid keys only) over the site's."
  def resolve(reader, site), do: overlay(site, reader)

  @doc "The reader's choice, keeping only the valid keys (an absent or invalid cookie = follow the site)."
  def reader_choice(reader) when is_map(reader) do
    for {k, v} <- reader, valid?(k, v), into: %{}, do: {k, v}
  end

  def reader_choice(_), do: %{}

  @doc "Body classes for the effective widths, each with a leading space (`\"\"` for fluid + readable)."
  def body_classes(%{"container" => c, "content" => w}) do
    container = if c == "fluid", do: "", else: " pc-container-#{c}"
    container <> " kd-content--#{w}"
  end

  defp overlay(base, layer) when is_map(layer) do
    Enum.reduce(["container", "content"], base, fn k, acc ->
      v = layer[k]
      if valid?(k, v), do: Map.put(acc, k, v), else: acc
    end)
  end

  defp overlay(base, _), do: base
end
