defmodule KeenDocs.Repo do
  @moduledoc """
  The database connection — a thin wrapper over Postgrex, **not** Ecto.

  This mirrors keen-auth-permissions' repo pattern: the db-gen-generated
  `KeenDocs.Database` context does `use KeenDocs.Database, repo: KeenDocs.Repo` and
  `import repo, only: [query: 2]`, so all a "repo" must provide is `query/2` returning
  `{:ok, %Postgrex.Result{}} | {:error, %Postgrex.Error{}}`. Keeping the whole DB layer
  on stored functions + Postgrex (no Ecto schemas/queries) is a deliberate KeenMate
  convention — the SQL lives in the database (managed by debee), and db-gen generates
  the typed Elixir wrappers around it.

  Connection settings come from `config :keen_docs, KeenDocs.Repo, ...`. `start_link/1`
  starts a named connection (`__MODULE__`); it is not started in a supervision tree yet
  — start it where a live DB is actually needed (the eventual Phoenix app's supervisor,
  or a test helper), so plain `mix`/POC builds stay free of a DB dependency.
  """

  @doc "Child spec so the connection can be dropped straight into a supervision tree."
  def child_spec(opts) do
    %{id: __MODULE__, start: {__MODULE__, :start_link, [opts]}, type: :worker}
  end

  @doc "Start the named Postgrex connection from config (overridable via `opts`)."
  def start_link(opts \\ []) do
    config = Application.get_env(:keen_docs, __MODULE__, [])

    merged =
      Keyword.merge(
        [
          hostname: config[:hostname] || "localhost",
          port: config[:port] || 5432,
          username: config[:username] || "keen_docs",
          password: config[:password] || "keen_docs",
          database: config[:database] || "keen_docs",
          name: __MODULE__,
          types: KeenDocs.PostgrexTypes,
          # several requests at once, plus a publish holding one connection for its transaction
          pool_size: config[:pool_size] || 10,
          after_connect: fn conn ->
            Postgrex.query!(
              conn,
              "SET search_path TO public, const, ext, stage, helpers, internal, unsecure, auth, triggers",
              []
            )
          end
        ],
        opts
      )

    Postgrex.start_link(merged)
  end

  # The connection of the transaction this process is running, if any. Set only for the
  # duration of `transaction/1` and only for the calling process (the way Ecto scopes a
  # transaction), so every generated `KeenDocs.Database` wrapper called inside the function
  # joins the transaction without taking a connection argument. Not shared state: no other
  # process (no other request) can see it.
  @tx_key {__MODULE__, :transaction_conn}

  @doc "Run a query. Returns `{:ok, %Postgrex.Result{}} | {:error, %Postgrex.Error{}}`."
  def query(sql, params \\ []), do: Postgrex.query(conn(), sql, params)

  @doc "Run a query, raising on error."
  def query!(sql, params \\ []), do: Postgrex.query!(conn(), sql, params)

  @doc """
  Run `fun` inside one database transaction: every query it makes through this repo (including
  the generated wrappers) uses the same connection. Returns `{:ok, value}` on commit, or
  `{:error, reason}` when `fun` calls `rollback/1`; a raise rolls back and is re-raised.
  A nested call joins the outer transaction.
  """
  def transaction(fun, opts \\ []) when is_function(fun, 0) do
    case Process.get(@tx_key) do
      nil ->
        Postgrex.transaction(
          __MODULE__,
          fn conn ->
            Process.put(@tx_key, conn)

            try do
              fun.()
            after
              Process.delete(@tx_key)
            end
          end,
          Keyword.merge([timeout: 120_000], opts)
        )

      _conn ->
        {:ok, fun.()}
    end
  end

  @doc "Abort the current `transaction/1`, which then returns `{:error, reason}`."
  def rollback(reason) do
    case Process.get(@tx_key) do
      nil -> raise "KeenDocs.Repo.rollback/1 called outside a transaction"
      conn -> Postgrex.rollback(conn, reason)
    end
  end

  defp conn, do: Process.get(@tx_key) || __MODULE__
end
