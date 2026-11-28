defmodule KeenDocs.ThemesTest do
  use ExUnit.Case, async: true

  alias KeenDocs.Themes

  # Each test gets its own repo root: a keendocs.json, an optional .keendocs.json, and a sibling
  # "keen-docs-themes" checkout — the same shape as the real workspace.
  @moduletag :tmp_dir

  defp write!(path, content) do
    File.mkdir_p!(Path.dirname(path))
    File.write!(path, if(is_binary(content), do: content, else: Jason.encode!(content)))
  end

  # A theme package: theme.json (+ an optional keendocs block) and, optionally, dist/<id>.css.
  defp package!(dir, id, opts \\ []) do
    theme = %{"id" => id, "version" => "0.1.0"}
    theme = if opts[:keendocs], do: Map.put(theme, "keendocs", opts[:keendocs]), else: theme

    theme =
      if opts[:modes],
        do:
          Map.put(theme, "colorVariants", [
            %{"id" => "", "modes" => Enum.map(opts[:modes], &%{"id" => &1})}
          ]),
        else: theme

    write!(Path.join(dir, "theme.json"), theme)

    if Keyword.get(opts, :css, true),
      do: write!(Path.join([dir, "dist", "#{id}.css"]), ":root{--base-accent-color:#ffc600}")

    dir
  end

  setup %{tmp_dir: tmp} do
    root = Path.join(tmp, "repo")
    src = Path.join(tmp, "keen-docs-themes")
    File.mkdir_p!(root)
    %{root: root, src: src}
  end

  describe "declaration" do
    test "no manifest → nothing declared, everything falls back", %{root: root} do
      assert Themes.declared(root) == []
      assert Themes.root("cobalt2", root) == nil
      assert Themes.render_block("cobalt2", root) == Themes.render_defaults()
      assert Themes.css_href("cobalt2", root) == nil
    end

    test "{} resolves to the snapshot in themesDir", %{root: root} do
      write!(Path.join(root, "keendocs.json"), %{"themes" => %{"cobalt2" => %{}}})
      assert Themes.root("cobalt2", root) == nil

      package!(Path.join([root, "themes", "cobalt2"]), "cobalt2")
      assert Themes.root("cobalt2", root) == Path.join([root, "themes", "cobalt2"])
    end

    test ".keendocs.json path overrides the checked-in entry", %{root: root, src: src} do
      package!(Path.join(src, "cobalt2"), "cobalt2")
      write!(Path.join(root, "keendocs.json"), %{"themes" => %{"cobalt2" => %{}}})

      write!(Path.join(root, ".keendocs.json"), %{
        "themes" => %{"cobalt2" => %{"path" => "../keen-docs-themes/cobalt2"}}
      })

      assert Themes.root("cobalt2", root) == Path.join(src, "cobalt2")
      assert Themes.css_href("cobalt2", root) == "/themes/cobalt2/dist/cobalt2.css"
    end

    test "a bare string entry is a path (pure-admin's old format)", %{root: root, src: src} do
      package!(Path.join(src, "cobalt2"), "cobalt2")

      write!(Path.join(root, "keendocs.json"), %{
        "themes" => %{"cobalt2" => "../keen-docs-themes/cobalt2"}
      })

      assert Themes.installed?("cobalt2", root)
    end

    test "an undeclared package is never served, even if it exists on disk", %{root: root} do
      package!(Path.join([root, "themes", "rogue"]), "rogue")
      write!(Path.join(root, "keendocs.json"), %{"themes" => %{}})
      refute Themes.installed?("rogue", root)
    end
  end

  describe "the two halves" do
    setup %{root: root, src: src} do
      write!(Path.join(root, "keendocs.json"), %{
        "themes" => %{
          "cobalt2" => %{"path" => "../keen-docs-themes/cobalt2"},
          "reading" => %{"path" => "../keen-docs-themes/reading"}
        }
      })

      package!(Path.join(src, "cobalt2"), "cobalt2",
        keendocs: %{"toc" => %{"show" => true, "placement" => "right-rail"}}
      )

      package!(Path.join(src, "reading"), "reading",
        css: false,
        keendocs: %{"pageHead" => %{"hero" => false}}
      )

      :ok
    end

    test "render contract comes from theme.json, deep-merged over the defaults", %{root: root} do
      rb = Themes.render_block("cobalt2", root)
      assert rb["toc"] == %{"show" => true, "placement" => "right-rail"}
      assert rb["header"] == Themes.render_defaults()["header"]

      assert Themes.render_block("reading", root)["pageHead"]["hero"] == false
      assert Themes.render_block("reading", root)["pageHead"]["crumbs"] == true
    end

    test "a theme without dist/<id>.css is layout-only", %{root: root} do
      assert Themes.installed?("reading", root)
      assert Themes.css_href("reading", root) == nil
    end

    test "file/3 serves package files and refuses traversal", %{root: root, src: src} do
      assert Themes.file("cobalt2", ["dist", "cobalt2.css"], root) ==
               Path.join([src, "cobalt2", "dist", "cobalt2.css"])

      assert Themes.file("cobalt2", ["dist", "missing.css"], root) == nil
      assert Themes.file("cobalt2", ["..", "reading", "theme.json"], root) == nil
      assert Themes.file("cobalt2", ["dist/../../reading/theme.json"], root) == nil
      assert Themes.file("../cobalt2", ["theme.json"], root) == nil
    end
  end

  describe "reader choice" do
    setup %{root: root, src: src} do
      write!(Path.join(root, "keendocs.json"), %{
        "themes" => %{
          "cobalt2" => %{"path" => "../keen-docs-themes/cobalt2"},
          "nord" => %{"path" => "../keen-docs-themes/nord"}
        }
      })

      package!(Path.join(src, "cobalt2"), "cobalt2")
      write!(Path.join([src, "nord", "theme.json"]), %{"id" => "nord", "name" => "Nord"})
      :ok
    end

    test "the reader's theme beats the site's", %{root: root} do
      assert Themes.resolve("nord", "cobalt2", root) == "nord"
      assert Themes.reader_override?("nord", root)
    end

    test "\"none\" is an explicit baseline, even on a themed site", %{root: root} do
      assert Themes.resolve("none", "cobalt2", root) == nil
      assert Themes.reader_override?("none", root)
    end

    test "no choice, or a stale/forged one, follows the site", %{root: root} do
      for reader <- [nil, "gone", "../etc", ""] do
        assert Themes.resolve(reader, "cobalt2", root) == "cobalt2"
        refute Themes.reader_override?(reader, root)
      end
    end

    test "the site's \"none\", nil or an unresolvable id is the baseline", %{root: root} do
      for site <- ["none", nil, "gone"], do: assert(Themes.resolve(nil, site, root) == nil)
    end

    test "choices lists resolvable themes with their display names", %{root: root} do
      assert Themes.choices(root) == [{"cobalt2", "cobalt2"}, {"nord", "Nord"}]
    end
  end

  describe "modes" do
    setup %{root: root, src: src} do
      write!(Path.join(root, "keendocs.json"), %{
        "themes" =>
          Map.new(~w(darkonly both bare), &{&1, %{"path" => "../keen-docs-themes/#{&1}"}})
      })

      package!(Path.join(src, "darkonly"), "darkonly", modes: ["dark"])
      package!(Path.join(src, "both"), "both", modes: ["light", "dark"])
      package!(Path.join(src, "bare"), "bare")
      :ok
    end

    test "a single-mode theme locks that mode", %{root: root} do
      assert Themes.modes("darkonly", root) == ["dark"]
      assert Themes.mode_lock("darkonly", root) == "dark"
    end

    test "a dual-mode theme or one declaring no modes leaves the choice to the reader", %{
      root: root
    } do
      assert Themes.mode_lock("both", root) == nil
      assert Themes.modes("bare", root) == []
      assert Themes.mode_lock("bare", root) == nil
      assert Themes.mode_lock(nil, root) == nil
    end

    test "the default variant wins over the first", %{root: root, src: src} do
      write!(Path.join([src, "both", "theme.json"]), %{
        "colorVariants" => [
          %{"id" => "a", "modes" => [%{"id" => "light"}, %{"id" => "dark"}]},
          %{"id" => "b", "default" => true, "modes" => [%{"id" => "light"}]}
        ]
      })

      assert Themes.mode_lock("both", root) == "light"
    end
  end

  test "install/1 snapshots path themes into themesDir and writes the lock", %{
    root: root,
    src: src
  } do
    package!(Path.join(src, "cobalt2"), "cobalt2")
    write!(Path.join([src, "cobalt2", "assets", "logo.svg"]), "<svg/>")
    write!(Path.join(root, "keendocs.json"), %{"themes" => %{"cobalt2" => %{}}})

    write!(Path.join(root, ".keendocs.json"), %{
      "themes" => %{"cobalt2" => %{"path" => "../keen-docs-themes/cobalt2"}}
    })

    assert %{"cobalt2" => %{"version" => "0.1.0", "source" => "../keen-docs-themes/cobalt2"}} =
             Themes.install(root)

    snap = Path.join([root, "themes", "cobalt2"])
    assert File.regular?(Path.join(snap, "theme.json"))
    assert File.regular?(Path.join([snap, "dist", "cobalt2.css"]))
    assert File.regular?(Path.join([snap, "assets", "logo.svg"]))

    assert %{"themesDir" => "themes", "themes" => %{"cobalt2" => _}} =
             Jason.decode!(File.read!(Path.join(root, "keendocs.lock.json")))

    # Without the local override the snapshot now resolves on its own.
    File.rm!(Path.join(root, ".keendocs.json"))
    assert Themes.root("cobalt2", root) == snap
  end
end
