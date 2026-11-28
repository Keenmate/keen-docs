defmodule KeenDocs.Web.PublishApi do
  @moduledoc """
  `POST /api/doc-sets/upload` — the endpoint `keendocs publish` talks to (contract:
  `docs/content-bundle.md` §2–3, mirroring pure-admin-cli's theme upload).

    * `Authorization: Bearer <key>` — one of `config :keen_docs, KeenDocs.Publish, api_keys:`
      (compared in constant time) → else **401**;
    * `X-Keendocs-Cli-Version` — at least `min_cli_version` → else **426**;
    * multipart field `bundle` — the zip → `KeenDocs.Publish.Bundle.open/1`, then
      `KeenDocs.Publish.Ingest.run/2` → **422** `{errors}` when either rejects it, nothing written;
    * `?dryRun=1` — the full ingest, rolled back.

  Per-doc-set keys, the `auth.*` permission check and the journal audit arrive with auth.
  """

  import Plug.Conn
  alias KeenDocs.Publish.{Bundle, Ingest}

  @doc "Handle the upload request."
  def upload(conn) do
    conn = fetch_query_params(conn)

    with :ok <- authorize(conn),
         :ok <- check_cli_version(conn),
         {:ok, zip} <- read_bundle(conn),
         {:ok, bundle} <- open(zip),
         {:ok, report} <- ingest(bundle, dry_run?(conn)) do
      json(conn, 200, report)
    else
      {:halt, status, body} -> json(conn, status, body)
    end
  end

  defp authorize(conn) do
    keys = config()[:api_keys] |> List.wrap() |> Enum.reject(&(&1 in [nil, "", "FILL_ME_UP"]))

    with ["Bearer " <> given] <- get_req_header(conn, "authorization"),
         true <- Enum.any?(keys, &Plug.Crypto.secure_compare(&1, String.trim(given))) do
      :ok
    else
      _ -> {:halt, 401, %{error: "missing or invalid API key"}}
    end
  end

  defp check_cli_version(conn) do
    min = config()[:min_cli_version] || "0.1.0"

    with [given] <- get_req_header(conn, "x-keendocs-cli-version"),
         {:ok, v} <- Version.parse(given),
         true <- Version.compare(v, Version.parse!(min)) != :lt do
      :ok
    else
      _ -> {:halt, 426, %{error: "this keendocs CLI is too old for the server", minVersion: min}}
    end
  end

  defp read_bundle(conn) do
    case conn.body_params do
      %{"bundle" => %Plug.Upload{path: path}} -> {:ok, File.read!(path)}
      _ -> {:halt, 400, %{error: "expected a multipart upload with the zip in the `bundle` field"}}
    end
  end

  defp open(zip) do
    case Bundle.open(zip) do
      {:ok, bundle} -> {:ok, bundle}
      {:error, errors} -> {:halt, 422, %{errors: errors}}
    end
  end

  defp ingest(bundle, dry_run) do
    case Ingest.run(bundle, dry_run: dry_run, created_by: "keendocs-cli") do
      {:ok, report} -> {:ok, report}
      {:error, errors} -> {:halt, 422, %{errors: errors}}
    end
  end

  defp dry_run?(conn), do: conn.query_params["dryRun"] in ["1", "true"]

  defp config, do: Application.get_env(:keen_docs, KeenDocs.Publish, [])

  defp json(conn, status, body) do
    conn |> put_resp_content_type("application/json") |> send_resp(status, Jason.encode!(body))
  end
end
