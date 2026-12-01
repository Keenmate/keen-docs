// The :::controls runtime (KeenDocs.Extensions.Controls): wires every control bar on the page.
// Loaded as a module from the page footer — after the component's module (head), before the demos'
// :::run modules — so bindings land on an upgraded element and control() finds its bar ready.
// No globals: a demo bar keeps its state on the bar (:::run reaches it through bar.kdControl), a
// page state lives in this module and announces changes as a `kd-state` event on the document.

// The value an input holds, typed like the control's spec (option values keep their YAML types).
const read = (c, input) =>
  c.type === "checkbox" ? input.checked
  : c.type === "number" ? Number(input.value)
  : c.values && c.values.length ? c.values[Number(input.value)]
  : input.value;

// ── demo bars: drive the demo's element ─────────────────────────────────────────────────────────
for (const bar of document.querySelectorAll(".kd-controls[data-kd-controls]:not([data-kd-state])")) {
  const root = bar.closest(".kd-demo");
  const el = root.querySelector(".kd-demo-live > *");
  const spec = JSON.parse(bar.dataset.kdControls);
  const values = new Map();
  const resolve = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), el);
  const apply = (c, v) => {
    if (c.attribute) {
      if (v === null || v === false) el.removeAttribute(c.attribute);
      else el.setAttribute(c.attribute, v === true ? "" : String(v));
    } else if (c.property) {
      el[c.property] = v;
    }
  };
  const emit = (c, v) => root.dispatchEvent(new CustomEvent("kd-control", { detail: { name: c.name, value: v } }));

  spec.forEach((c, i) => {
    if (c.type !== "button") { values.set(c.name, c.value); apply(c, c.value); }
    for (const input of bar.querySelectorAll(`[data-kd-control="${i}"]`)) {
      if (c.type === "button") {
        input.addEventListener("click", () => {
          if (c.call) {
            const parts = c.call.split(".");
            const owner = parts.length > 1 ? resolve(parts.slice(0, -1).join(".")) : el;
            owner[parts[parts.length - 1]](...(c.args || []));
          }
          emit(c, c.value);
        });
      } else {
        input.addEventListener(c.type === "text" || c.type === "number" ? "input" : "change", () => {
          const v = read(c, input);
          values.set(c.name, v);
          apply(c, v);
          emit(c, v);
        });
      }
    }
  });

  // control(name, fn) in :::run — the current value now, then every change / click.
  bar.kdControl = (name, fn) => {
    if (values.has(name)) fn(values.get(name));
    root.addEventListener("kd-control", (e) => { if (e.detail.name === name) fn(e.detail.value); });
  };
}

// ── page states: named values read by :::when ───────────────────────────────────────────────────
// One state per name; its bar where it was written and the copy in its pin are two views of it.
const states = new Map();
for (const bar of document.querySelectorAll(".kd-controls[data-kd-state]")) {
  const name = bar.dataset.kdState;
  if (!states.has(name)) {
    const spec = JSON.parse(bar.dataset.kdControls);
    states.set(name, { name, spec, values: new Map(spec.map((c) => [c.name, c.value])), bars: [] });
  }
  states.get(name).bars.push(bar);
}

// Values travel as text in :::when conditions and the URL; String() on both sides.
const text = (v) => (v == null ? "" : String(v));
const fromText = (c, raw) => {
  if (c.type === "checkbox") return raw === "true" ? true : raw === "false" ? false : undefined;
  if (c.type === "number") return raw !== "" && Number.isFinite(Number(raw)) ? Number(raw) : undefined;
  if (c.values && c.values.length) return c.values.find((v) => text(v) === raw);
  return raw;
};
const shown = (c, v) =>
  c.type === "checkbox" ? (v ? "yes" : "no")
  : c.values && c.values.length ? c.labels[c.values.findIndex((x) => text(x) === text(v))] ?? text(v)
  : text(v);

if (states.size) {
  // The URL overrides the declared initial values: ?complaint.channel=phone opens that situation.
  const params = new URLSearchParams(location.search);
  for (const s of states.values()) {
    for (const c of s.spec) {
      const raw = params.get(`${s.name}.${c.name}`);
      const v = raw === null ? undefined : fromText(c, raw);
      if (v !== undefined) s.values.set(c.name, v);
    }
  }

  const whens = [...document.querySelectorAll(".kd-when[data-kd-when]")].map((el) => ({ el, conds: JSON.parse(el.dataset.kdWhen) }));
  const tocLinks = [...document.querySelectorAll('.kd-toc a[href^="#"]')];

  // Show the inputs a state's value (both copies; never under the reader's caret).
  const sync = (s) => {
    for (const bar of s.bars) {
      s.spec.forEach((c, i) => {
        const v = s.values.get(c.name);
        for (const input of bar.querySelectorAll(`[data-kd-control="${i}"]`)) {
          if (input === document.activeElement && (c.type === "text" || c.type === "number")) continue;
          if (c.type === "checkbox") input.checked = v === true;
          else if (c.type === "radio") input.checked = text(c.values[Number(input.value)]) === text(v);
          else if (c.type === "select") input.value = String(c.values.findIndex((x) => text(x) === text(v)));
          else input.value = text(v);
        }
      });
    }
  };

  // Every :::when, then the table of contents: a heading inside a hidden branch drops out of it.
  const applyWhens = () => {
    for (const { el, conds } of whens) {
      const on = conds.every(([st, name, v]) => states.has(st) && text(states.get(st).values.get(name)) === v);
      el.classList.toggle("kd-when--off", !on);
    }
    for (const a of tocLinks) {
      const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      const li = a.closest("li");
      if (li) li.hidden = !!(target && target.closest(".kd-when--off"));
    }
  };

  // Only values that differ from the declared default go into the URL — replaceState, so changing a
  // control doesn't stack history entries.
  const writeUrl = () => {
    const url = new URL(location.href);
    for (const s of states.values()) {
      for (const c of s.spec) {
        const key = `${s.name}.${c.name}`;
        const v = s.values.get(c.name);
        if (text(v) === text(c.value)) url.searchParams.delete(key);
        else url.searchParams.set(key, text(v));
      }
    }
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  };

  for (const s of states.values()) {
    sync(s);
    for (const bar of s.bars) {
      s.spec.forEach((c, i) => {
        for (const input of bar.querySelectorAll(`[data-kd-control="${i}"]`)) {
          input.addEventListener(c.type === "text" || c.type === "number" ? "input" : "change", () => {
            s.values.set(c.name, read(c, input));
            sync(s);
            applyWhens();
            writeUrl();
            pins.get(s.name)?.update();
            document.dispatchEvent(new CustomEvent("kd-state", { detail: { state: s.name, name: c.name, value: s.values.get(c.name) } }));
          });
        }
      });
    }
  }
  applyWhens();

  // ── the pin: a strip docked at the top of the content ─────────────────────────────────────────
  // Shown while the state's bar is scrolled away above AND a :::when reading the state is on screen.
  // The strips live in one dock, moved to the top of the content's scroll box and sticky there: they
  // take real space (nothing hides behind them), and showing / hiding one corrects the scroll by its
  // height so the text being read doesn't move. The summary opens the copy of the controls as a
  // pureCss menu layer (Esc / outside close).
  const pins = new Map();
  const scrollBox = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
    }
    return null;
  };
  const firstPin = document.querySelector(".kd-state-pin[data-kd-pin]");
  const box = firstPin && scrollBox(firstPin);
  const scroller = box || document.scrollingElement;
  const dock = document.createElement("div");
  dock.className = "kd-state-dock";
  if (firstPin) (box || firstPin.closest("main, article") || document.body).prepend(dock);
  for (const s of states.values()) {
    const pin = document.querySelector(`.kd-state-pin[data-kd-pin="${CSS.escape(s.name)}"]`);
    if (!pin || !("IntersectionObserver" in window)) continue;
    dock.append(pin);
    const button = pin.querySelector(".kd-state-pin__summary");
    const panel = pin.querySelector(".kd-state-pin__panel");
    const bar = s.bars[0];
    const readers = whens.filter((w) => w.conds.some(([st]) => st === s.name)).map((w) => w.el);
    const onScreen = new Set();
    // The bar is away once it ends above the visible area. Read live, not from the observer: a jump
    // (an anchor link) from below the bar to past it never makes it intersect, so no entry reports it.
    const navbar = box ? null : document.querySelector(".pc-navbar");
    const cut = navbar ? Math.round(navbar.getBoundingClientRect().height) : 0;
    const barAway = () => bar.getBoundingClientRect().bottom <= (box ? box.getBoundingClientRect().top : cut);

    const close = () => {
      const ov = window.pureCss && pureCss.overlay;
      if (!(ov && ov.close(panel))) { pin.classList.remove("kd-state-pin--open"); button.setAttribute("aria-expanded", "false"); }
    };
    const update = () => {
      button.textContent = s.spec.map((c) => `${c.label}: ${shown(c, s.values.get(c.name))}`).join(" · ") + " ▾";
      const show = pin.classList.contains("kd-state-pin--open") || (barAway() && [...onScreen].some((el) => !el.classList.contains("kd-when--off")));
      if (pin.hidden !== show) return;
      // Keep what's on screen where it is: measure something below the dock across the toggle.
      const ref = [...onScreen][0] || bar;
      const before = ref.getBoundingClientRect().top;
      pin.hidden = !show;
      const shift = ref.getBoundingClientRect().top - before;
      if (shift) scroller.scrollTop += shift;
    };

    button.addEventListener("click", () => {
      if (pin.classList.contains("kd-state-pin--open")) return close();
      pin.classList.add("kd-state-pin--open");
      button.setAttribute("aria-expanded", "true");
      const menus = window.pureCss && pureCss.menus;
      if (menus) {
        menus.open(panel, button, {
          placement: "bottom-start",
          onClose: () => { pin.classList.remove("kd-state-pin--open"); button.setAttribute("aria-expanded", "false"); update(); }
        });
      }
    });

    // The scroll box is the root; on a page that scrolls as a whole, the fixed navbar is cut off.
    const options = { root: box, rootMargin: `-${cut}px 0px 0px 0px` };
    new IntersectionObserver(update, options).observe(bar);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target);
      update();
    }, options);
    readers.forEach((el) => io.observe(el));

    pins.set(s.name, { update });
    update();
  }
}
