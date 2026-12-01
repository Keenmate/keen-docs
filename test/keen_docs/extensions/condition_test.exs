defmodule KeenDocs.Extensions.ConditionTest do
  use ExUnit.Case, async: true

  alias KeenDocs.Extensions.Condition, as: C

  defp tree(src) do
    {:ok, t} = C.parse(src)
    t
  end

  defp eval(src, values) do
    {:ok, t} = C.resolve(tree(src), fn raw -> {:ok, [raw], nil} end)
    C.eval(t, fn [n] -> Map.get(values, n, "") end)
  end

  test "precedence: not > and > or; parentheses; keywords in any case; && || !" do
    assert tree("a or b and c") == ["or", ["is", "a"], ["and", ["is", "b"], ["is", "c"]]]
    assert tree("(a OR b) And c") == ["and", ["or", ["is", "a"], ["is", "b"]], ["is", "c"]]
    assert tree("not a and b") == ["and", ["not", ["is", "a"]], ["is", "b"]]
    assert tree("!a && b || c") == tree("not a and b or c")
    assert tree("a or b or c") == ["or", ["is", "a"], ["is", "b"], ["is", "c"]]
  end

  test "comparisons and their negations" do
    assert tree("s.c = 'In person'") == ["=", "s.c", "In person"]
    assert tree("x == 1") == ["=", "x", "1"]
    assert tree("x != 1") == ["not", ["=", "x", "1"]]
    assert tree("x <> 1") == ["not", ["=", "x", "1"]]
    assert tree("x >= -2.5") == [">=", "x", "-2.5"]
    assert tree("x in (a, 'b c', 3)") == ["in", "x", ["a", "b c", "3"]]
    assert tree("x NOT IN (a)") == ["not", ["in", "x", ["a"]]]
    assert tree("x not like 'a%'") == ["not", ["like", "x", "a%"]]
    assert tree("x StartsWith VIP") == ["startswith", "x", "VIP"]
    assert tree(~s(x not contains "y")) == ["not", ["contains", "x", "y"]]
  end

  test "mistakes say what and where" do
    assert {:error, "a `(` isn't closed — `(a or b`"} = C.parse("(a or b")
    assert {:error, "`=` needs a value after it — `a =`"} = C.parse("a =")
    assert {:error, "`in` takes a list: in (a, b) — `a in b`"} = C.parse("a in b")
    assert {:error, "a string opened with ' isn't closed — `a = 'x`"} = C.parse("a = 'x")
    assert {:error, "unexpected `b` — `a b`"} = C.parse("a b")
    assert {:error, "expected a control name, found `)` — `)`"} = C.parse(")")
    assert {:error, "unexpected `#` — `a = #`"} = C.parse("a = #")
  end

  test "evaluation: text, numbers, patterns, truth" do
    v = %{"name" => "Nováková", "n" => "10", "p" => "VIP-1", "on" => "true", "off" => "false", "zero" => "0"}

    assert eval("name like 'nov%'", v)
    assert eval("name like 'N_v%á'", v)
    refute eval("name like 'Nov'", v)
    assert eval("n >= 9", v) and eval("n > 9.5", v) and not eval("n < 9", v)
    # text order when either side isn't a number
    assert eval("p > 'A'", v)
    assert eval("p startswith 'vip' and p endswith '-1' and p contains 'p-'", v)
    assert eval("n in (5, 10)", v) and eval("n not in (5)", v)
    assert eval("on and not off and not zero and not missing", v)
    assert eval("not (n < 2 or p contains 'x')", v)
  end

  test "describe reads like the caption" do
    controls = %{
      "ch" => %{"type" => "segmented", "label" => "Channel", "options" => [%{"label" => "E-mail", "value" => "email"}, %{"label" => "Phone", "value" => "phone"}]},
      "vip" => %{"type" => "checkbox", "label" => "VIP", "options" => []},
      "n" => %{"type" => "number", "label" => "Reminders", "options" => []}
    }

    read = fn src -> C.describe(tree(src), fn n -> controls[n] end) end
    assert read.("ch = phone and vip") == "Channel = Phone · VIP"
    assert read.("ch = email or not vip") == "Channel = E-mail or not VIP"
    assert read.("(ch = email or vip) and n >= 2") == "(Channel = E-mail or VIP) and Reminders ≥ 2"
    assert read.("ch != phone") == "Channel ≠ Phone"
    assert read.("ch not in (email, phone)") == "Channel is none of E-mail, Phone"
    assert read.("vip = false") == "not VIP"
    assert read.("not (ch = email and vip)") == "not (Channel = E-mail · VIP)"
  end
end
