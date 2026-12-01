defmodule KeenDocs.Extensions.Condition do
  @moduledoc """
  The condition language of `:::when{if="…"}` and of a control's `when:` — parsed and checked
  here, on the server, into a small tree that travels as JSON; the runtime
  (`priv/web/keendocs/controls.js`) only evaluates the tree, so the two sides can't disagree about
  the grammar.

      channel = phone and (severity in (major, critical) or vip)
      not vip
      prefix startswith 'VIP' and reminders >= 2
      customer like 'Nov%'

  * `and`, `or`, `not`, parentheses (also `&&`, `||`, `!`). Keywords in any case.
  * Comparisons: `=` (`==`), `!=` (`<>`), `<` `<=` `>` `>=`, `in (a, b)`, `like` (`%` any run,
    `_` one character), `startswith`, `endswith`, `contains`. `not` before `in` / `like` /
    `startswith` / `endswith` / `contains` negates it.
  * A bare reference is a truth test: a checked checkbox, any other value that isn't empty, `0`
    or `false`.
  * Values: words (`phone`, `2`, `in-person`) or quoted strings (`'In person'`, `"x"`).

  Semantics (the runtime mirrors them exactly): values compare as text; `<`-style comparisons are
  numeric when both sides are numbers; `like` / `startswith` / `endswith` / `contains` ignore case.

  The tree: `["or", a, b…]`, `["and", a, b…]`, `["not", a]`, `["is", ref]`,
  `[op, ref, value]`, `["in", ref, [values]]` — `ref` is `[state, control]` in a `:::when`,
  `[control]` in a panel's `when:`.
  """

  alias KeenDocs.Extensions.ControlsBar, as: Bar

  @ops ~w(= != < <= > >= in like startswith endswith contains)
  @words ~w(in like startswith endswith contains)

  # ── parsing ────────────────────────────────────────────────────────────────

  @doc "Parse an expression into a tree with raw (string) references, or `{:error, message}`."
  def parse(source) when is_binary(source) do
    with {:ok, tokens} <- tokenize(source, []),
         {:ok, tree, []} <- or_expr(tokens) do
      {:ok, tree}
    else
      {:ok, _tree, [token | _]} -> {:error, "unexpected #{show(token)} — `#{source}`"}
      {:error, message} -> {:error, "#{message} — `#{source}`"}
    end
  end

  def parse(other), do: {:error, "a condition is text, e.g. `channel = phone` — got `#{inspect(other)}`"}

  defp tokenize("", acc), do: {:ok, Enum.reverse(acc)}

  defp tokenize(<<c, rest::binary>>, acc) when c in [?\s, ?\t, ?\n, ?\r], do: tokenize(rest, acc)
  defp tokenize("(" <> rest, acc), do: tokenize(rest, [:lparen | acc])
  defp tokenize(")" <> rest, acc), do: tokenize(rest, [:rparen | acc])
  defp tokenize("," <> rest, acc), do: tokenize(rest, [:comma | acc])
  defp tokenize("&&" <> rest, acc), do: tokenize(rest, [{:kw, "and"} | acc])
  defp tokenize("||" <> rest, acc), do: tokenize(rest, [{:kw, "or"} | acc])
  defp tokenize("==" <> rest, acc), do: tokenize(rest, [{:op, "="} | acc])
  defp tokenize("!=" <> rest, acc), do: tokenize(rest, [{:op, "!="} | acc])
  defp tokenize("<>" <> rest, acc), do: tokenize(rest, [{:op, "!="} | acc])
  defp tokenize("<=" <> rest, acc), do: tokenize(rest, [{:op, "<="} | acc])
  defp tokenize(">=" <> rest, acc), do: tokenize(rest, [{:op, ">="} | acc])
  defp tokenize("=" <> rest, acc), do: tokenize(rest, [{:op, "="} | acc])
  defp tokenize("<" <> rest, acc), do: tokenize(rest, [{:op, "<"} | acc])
  defp tokenize(">" <> rest, acc), do: tokenize(rest, [{:op, ">"} | acc])
  defp tokenize("!" <> rest, acc), do: tokenize(rest, [{:kw, "not"} | acc])

  defp tokenize(<<q, rest::binary>>, acc) when q in [?', ?"] do
    case String.split(rest, <<q>>, parts: 2) do
      [str, rest] -> tokenize(rest, [{:str, str} | acc])
      [_] -> {:error, "a string opened with #{<<q>>} isn't closed"}
    end
  end

  defp tokenize(source, acc) do
    case Regex.run(~r/^[\p{L}\p{N}_.%\-]+/u, source) do
      [word] ->
        rest = binary_part(source, byte_size(word), byte_size(source) - byte_size(word))
        lower = String.downcase(word)

        token =
          cond do
            lower in ~w(and or not) -> {:kw, lower}
            lower in @words -> {:op, lower}
            true -> {:word, word}
          end

        tokenize(rest, [token | acc])

      nil ->
        {:error, "unexpected `#{String.first(source)}`"}
    end
  end

  defp or_expr(tokens) do
    with {:ok, left, rest} <- and_expr(tokens), do: chain("or", [left], rest, &and_expr/1)
  end

  defp and_expr(tokens) do
    with {:ok, left, rest} <- unary(tokens), do: chain("and", [left], rest, &unary/1)
  end

  defp chain(kw, acc, [{:kw, kw} | rest], next) do
    with {:ok, right, rest} <- next.(rest), do: chain(kw, [right | acc], rest, next)
  end

  defp chain(_kw, [one], rest, _next), do: {:ok, one, rest}
  defp chain(kw, acc, rest, _next), do: {:ok, [kw | Enum.reverse(acc)], rest}

  defp unary([{:kw, "not"} | rest]) do
    with {:ok, inner, rest} <- unary(rest), do: {:ok, ["not", inner], rest}
  end

  defp unary([:lparen | rest]) do
    case or_expr(rest) do
      {:ok, inner, [:rparen | rest]} -> {:ok, inner, rest}
      {:ok, _, [t | _]} -> {:error, "expected `)`, found #{show(t)}"}
      {:ok, _, []} -> {:error, "a `(` isn't closed"}
      error -> error
    end
  end

  defp unary([{:word, ref} | rest]), do: comparison(ref, rest)
  defp unary([t | _]), do: {:error, "expected a control name, found #{show(t)}"}
  defp unary([]), do: {:error, "the condition ends too early"}

  defp comparison(ref, [{:kw, "not"}, {:op, op} | rest]) when op in @words do
    with {:ok, tree, rest} <- comparison(ref, [{:op, op} | rest]), do: {:ok, ["not", tree], rest}
  end

  defp comparison(ref, [{:op, "in"}, :lparen | rest]) do
    with {:ok, values, rest} <- list(rest, []), do: {:ok, ["in", ref, values], rest}
  end

  defp comparison(_ref, [{:op, "in"} | _]), do: {:error, "`in` takes a list: in (a, b)"}

  defp comparison(ref, [{:op, "!="} | rest]) do
    with {:ok, ["=", ref, v], rest} <- comparison(ref, [{:op, "="} | rest]), do: {:ok, ["not", ["=", ref, v]], rest}
  end

  defp comparison(ref, [{:op, op}, {kind, value} | rest]) when kind in [:word, :str], do: {:ok, [op, ref, value], rest}
  defp comparison(_ref, [{:op, op} | _]), do: {:error, "`#{op}` needs a value after it"}
  defp comparison(ref, rest), do: {:ok, ["is", ref], rest}

  defp list([{kind, v}, :comma | rest], acc) when kind in [:word, :str], do: list(rest, [v | acc])
  defp list([{kind, v}, :rparen | rest], acc) when kind in [:word, :str], do: {:ok, Enum.reverse([v | acc]), rest}
  defp list(_tokens, _acc), do: {:error, "`in (…)` is a list of values separated by commas"}

  defp show(:lparen), do: "`(`"
  defp show(:rparen), do: "`)`"
  defp show(:comma), do: "`,`"
  defp show({_, v}), do: "`#{v}`"

  # ── checking against the controls ─────────────────────────────────────────

  @doc """
  Resolve a parsed tree's references with `lookup.(raw_ref)` → `{:ok, ref, control}` or
  `{:error, message}`, and check every value against the control: an option it doesn't have,
  `true`/`false` on a checkbox, an order comparison on a checkbox.
  """
  def resolve([kw | parts], lookup) when kw in ["and", "or"] do
    with {:ok, parts} <- map_ok(parts, &resolve(&1, lookup)), do: {:ok, [kw | parts]}
  end

  def resolve(["not", inner], lookup) do
    with {:ok, inner} <- resolve(inner, lookup), do: {:ok, ["not", inner]}
  end

  def resolve(["is", raw], lookup) do
    with {:ok, ref, _c} <- lookup.(raw), do: {:ok, ["is", ref]}
  end

  def resolve([op, raw, value], lookup) when op in @ops do
    with {:ok, ref, c} <- lookup.(raw),
         :ok <- check(op, raw, c, value) do
      {:ok, [op, ref, value]}
    end
  end

  defp check(op, raw, c, values) when op in ["=", "in"] do
    allowed = Bar.allowed(c)

    case Enum.reject(List.wrap(values), &(allowed == :any or &1 in allowed)) do
      [] -> :ok
      [v | _] -> {:error, "`#{raw}` can't be `#{v}` — use one of: #{Enum.join(allowed, ", ")}"}
    end
  end

  defp check(op, raw, %{"type" => "checkbox"}, _v) when op in ~w(< <= > >=),
    do: {:error, "`#{raw} #{op} …` — a checkbox is true or false; test it with `#{raw}` or `not #{raw}`"}

  defp check(_op, _raw, _c, _v), do: :ok

  @doc "Every reference in a tree."
  def refs([kw | parts]) when kw in ["and", "or"], do: Enum.flat_map(parts, &refs/1)
  def refs(["not", inner]), do: refs(inner)
  def refs(["is", ref]), do: [ref]
  def refs([_op, ref, _v]), do: [ref]

  @doc "AND of two trees, either of which may be nil."
  def both(nil, b), do: b
  def both(a, nil), do: a
  def both(a, b), do: ["and", a, b]

  # ── evaluating ─────────────────────────────────────────────────────────────

  @doc "Evaluate a tree; `value.(ref)` gives a reference's value as text (`\"\"` when inactive)."
  def eval(["and" | parts], value), do: Enum.all?(parts, &eval(&1, value))
  def eval(["or" | parts], value), do: Enum.any?(parts, &eval(&1, value))
  def eval(["not", inner], value), do: not eval(inner, value)
  def eval(["is", ref], value), do: value.(ref) not in ["", "false", "0"]
  def eval(["=", ref, v], value), do: value.(ref) == v
  def eval(["in", ref, vs], value), do: value.(ref) in vs
  def eval(["like", ref, p], value), do: like?(String.downcase(value.(ref)), String.downcase(p))
  def eval(["startswith", ref, p], value), do: String.starts_with?(String.downcase(value.(ref)), String.downcase(p))
  def eval(["endswith", ref, p], value), do: String.ends_with?(String.downcase(value.(ref)), String.downcase(p))
  def eval(["contains", ref, p], value), do: String.contains?(String.downcase(value.(ref)), String.downcase(p))

  def eval([op, ref, v], value) when op in ~w(< <= > >=) do
    a = value.(ref)

    case {number(a), number(v)} do
      {x, y} when is_number(x) and is_number(y) -> order(op, x, y)
      _ -> order(op, a, v)
    end
  end

  defp order("<", a, b), do: a < b
  defp order("<=", a, b), do: a <= b
  defp order(">", a, b), do: a > b
  defp order(">=", a, b), do: a >= b

  # The runtime uses the same pattern, so "numeric" means the same on both sides.
  defp number(s) do
    if Regex.match?(~r/^-?\d+(\.\d+)?$/, s) do
      {n, ""} = Float.parse(s)
      n
    end
  end

  # SQL LIKE: % any run (also none), _ exactly one character.
  defp like?(s, p), do: like(String.graphemes(s), String.graphemes(p))
  defp like(s, ["%" | p]), do: like(s, p) or (s != [] and like(tl(s), ["%" | p]))
  defp like([_ | s], ["_" | p]), do: like(s, p)
  defp like([c | s], [c | p]), do: like(s, p)
  defp like([], []), do: true
  defp like(_, _), do: false

  # ── reading ────────────────────────────────────────────────────────────────

  @doc """
  How a condition reads to a person — the `:::when` caption, a disabled control's tooltip.
  `control.(ref)` gives the control a reference points at.
  """
  def describe(tree, control), do: phrase(tree, control, :top)

  # "·" joins a plain AND, as the short form's captions always did; next to an OR it says "and".
  defp phrase(["and" | parts], control, ctx) do
    sep = if Enum.any?(parts, &match?(["or" | _], &1)), do: " and ", else: " · "
    wrap(Enum.map_join(parts, sep, &phrase(&1, control, :and)), ctx == :not)
  end
  defp phrase(["or" | parts], control, ctx), do: wrap(Enum.map_join(parts, " or ", &phrase(&1, control, :or)), ctx in [:and, :not])

  defp phrase(["=", ref, v], control, _) when v in ["true", "false"] do
    case control.(ref) do
      %{"type" => "checkbox"} = c -> if v == "true", do: truth(c), else: negated_truth(c)
      c -> "#{label(c)} = #{shown(c, v)}"
    end
  end

  defp phrase(["not", ["=", ref, v]], control, _) when v in ["true", "false"] do
    case control.(ref) do
      %{"type" => "checkbox"} = c -> if v == "true", do: negated_truth(c), else: truth(c)
      c -> "#{label(c)} ≠ #{shown(c, v)}"
    end
  end

  defp phrase(["not", ["is", ref]], control, _), do: negated_truth(control.(ref))
  defp phrase(["not", ["=", ref, v]], control, _), do: "#{label(control.(ref))} ≠ #{shown(control.(ref), v)}"
  defp phrase(["not", ["in", ref, vs]], control, _), do: "#{label(control.(ref))} is none of #{shown_list(control.(ref), vs)}"
  defp phrase(["not", [op, ref, v]], control, _) when op in @words, do: "#{label(control.(ref))} #{verb(op, true)} ‘#{v}’"
  defp phrase(["not", inner], control, _), do: "not " <> phrase(inner, control, :not)

  defp phrase(["is", ref], control, _), do: truth(control.(ref))
  defp phrase(["=", ref, v], control, _), do: "#{label(control.(ref))} = #{shown(control.(ref), v)}"
  defp phrase(["in", ref, vs], control, _), do: "#{label(control.(ref))} is one of #{shown_list(control.(ref), vs)}"
  defp phrase([op, ref, v], control, _) when op in @words, do: "#{label(control.(ref))} #{verb(op, false)} ‘#{v}’"
  defp phrase([op, ref, v], control, _), do: "#{label(control.(ref))} #{sign(op)} #{shown(control.(ref), v)}"

  defp wrap(text, true), do: "(#{text})"
  defp wrap(text, false), do: text

  defp truth(%{"type" => "checkbox", "label" => l}), do: l
  defp truth(c), do: "#{label(c)} is set"
  defp negated_truth(%{"type" => "checkbox", "label" => l}), do: "not #{l}"
  defp negated_truth(c), do: "#{label(c)} is empty"

  defp label(c), do: c["label"]
  defp shown(c, v), do: c |> Bar.describe(v) |> String.replace_prefix("#{c["label"]} = ", "")
  defp shown_list(c, vs), do: Enum.map_join(vs, ", ", &shown(c, &1))

  defp verb("like", n), do: if(n, do: "not like", else: "like")
  defp verb("startswith", n), do: if(n, do: "doesn't start with", else: "starts with")
  defp verb("endswith", n), do: if(n, do: "doesn't end with", else: "ends with")
  defp verb("contains", n), do: if(n, do: "doesn't contain", else: "contains")

  defp sign("<"), do: "<"
  defp sign("<="), do: "≤"
  defp sign(">"), do: ">"
  defp sign(">="), do: "≥"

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
end
