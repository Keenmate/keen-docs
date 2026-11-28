defmodule KeenDocs.Web.PublishApiTest do
  use ExUnit.Case, async: false
  import Plug.Test
  import Plug.Conn

  alias KeenDocs.BundleFixture, as: F

  @code "api-test-set"

  setup do
    on_exit(fn -> F.delete_doc_set!(@code) end)
    :ok
  end

  defp upload(zip, headers, query \\ "") do
    path = Path.join(System.tmp_dir!(), "kd-api-test-#{System.unique_integer([:positive])}.zip")
    File.write!(path, zip)
    on_exit(fn -> File.rm(path) end)

    conn =
      conn(:post, "/api/doc-sets/upload" <> query, %{"bundle" => %Plug.Upload{path: path, filename: "b.zip", content_type: "application/zip"}})

    conn = Enum.reduce(headers, conn, fn {k, v}, c -> put_req_header(c, k, v) end)
    conn = KeenDocs.Web.Router.call(conn, KeenDocs.Web.Router.init([]))
    {conn.status, Jason.decode!(conn.resp_body)}
  end

  defp good_headers, do: [{"authorization", "Bearer test-publish-key"}, {"x-keendocs-cli-version", "0.1.0"}]
  defp zip, do: F.files() |> F.with_code(@code) |> F.zip()

  test "no key → 401" do
    assert {401, %{"error" => _}} = upload(zip(), [{"x-keendocs-cli-version", "0.1.0"}])
  end

  test "wrong key → 401" do
    assert {401, _} = upload(zip(), [{"authorization", "Bearer nope"}, {"x-keendocs-cli-version", "0.1.0"}])
  end

  test "outdated CLI → 426 with the minimum version" do
    assert {426, %{"minVersion" => "0.1.0"}} =
             upload(zip(), [{"authorization", "Bearer test-publish-key"}, {"x-keendocs-cli-version", "0.0.9"}])
  end

  test "an invalid bundle → 422 with every error" do
    bad = F.files() |> F.with_code(@code) |> Map.put("2.x/untitled.md", "no title") |> Map.put("README.md", "x") |> F.zip()
    assert {422, %{"errors" => errors}} = upload(bad, good_headers())
    assert length(errors) == 2
  end

  test "dry run → 200 and nothing written; real publish → 200 and the pages exist" do
    assert {200, %{"dry_run" => true, "verdict" => "updated"}} = upload(zip(), good_headers(), "?dryRun=1")
    assert KeenDocs.Content.rows(KeenDocs.Content.list_doc_variants(@code)) == []

    assert {200, %{"dry_run" => false, "variants" => %{"2.x" => %{"pages" => %{"stored" => 3}}}}} = upload(zip(), good_headers())
    assert KeenDocs.Content.one(KeenDocs.Content.get_document(@code, "2.x", "features/basic"))
  end
end
