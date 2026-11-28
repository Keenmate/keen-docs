defmodule KeenDocs.Publish.AssetTypes do
  @moduledoc """
  The fixed whitelist of file types a content bundle may ship in `assets/`, and the content
  type each is served with. A bundle can't add a type the server doesn't know: anything not
  listed here fails validation, and the `/_assets/` routes only ever send these types (with
  `X-Content-Type-Options: nosniff`, so the browser never second-guesses them).

  SVG is an image but can carry script, so it is served under a `sandbox` CSP: opened
  directly it renders inert, and as an `<img>` the browser never runs script anyway.
  """

  @types %{
    ".svg" => "image/svg+xml",
    ".png" => "image/png",
    ".jpg" => "image/jpeg",
    ".jpeg" => "image/jpeg",
    ".gif" => "image/gif",
    ".webp" => "image/webp",
    ".avif" => "image/avif",
    ".ico" => "image/x-icon",
    ".json" => "application/json",
    ".csv" => "text/csv; charset=utf-8",
    ".txt" => "text/plain; charset=utf-8",
    ".js" => "text/javascript; charset=utf-8",
    ".mjs" => "text/javascript; charset=utf-8",
    ".css" => "text/css; charset=utf-8",
    ".woff" => "font/woff",
    ".woff2" => "font/woff2",
    ".pdf" => "application/pdf"
  }

  @doc "The content type for `path`, or nil when its extension is not allowed."
  @spec content_type(String.t()) :: String.t() | nil
  def content_type(path), do: Map.get(@types, path |> Path.extname() |> String.downcase())

  @doc "Extra response headers for `path` (the SVG sandbox)."
  @spec headers(String.t()) :: [{String.t(), String.t()}]
  def headers(path) do
    base = [{"x-content-type-options", "nosniff"}]

    if String.downcase(Path.extname(path)) == ".svg",
      do: [{"content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox"} | base],
      else: base
  end
end
