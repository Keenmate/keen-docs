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
    const local = bar.dataset.kdScope === "local";
    states.set(name, { name, spec, local, values: new Map(spec.map((c) => [c.name, c.value])), bars: [] });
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

// A strip's text. A small panel lists every value; a big one (grouped, or over four controls) only
// what differs from its declared value — twenty "Label: value" pairs is a line nobody reads.
const summarize = (s) => {
  const pair = (c) => `${c.label}: ${shown(c, s.values.get(c.name))}`;
  if (s.spec.length <= 4 && !s.spec.some((c) => c.group)) return s.spec.map(pair).join(" · ");
  const changed = s.spec.filter((c) => text(s.values.get(c.name)) !== text(c.value));
  return changed.length ? changed.map(pair).join(" · ") : `Defaults (${s.spec.length} settings)`;
};

if (states.size) {
  // The URL overrides the declared initial values: ?complaint.channel=phone opens that situation.
  // Page states only — a local state is one example's knobs, not the reader's situation.
  const params = new URLSearchParams(location.search);
  for (const s of states.values()) {
    if (s.local) continue;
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
          else if (c.type === "radio" || c.type === "segmented") input.checked = text(c.values[Number(input.value)]) === text(v);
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
      if (s.local) continue;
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
            refreshPins();
            document.dispatchEvent(new CustomEvent("kd-state", { detail: { state: s.name, name: c.name, value: s.values.get(c.name) } }));
          });
        }
      });
    }
  }
  applyWhens();

  // ── the pin: a strip docked at the top of the content ─────────────────────────────────────────
  // A page state's pin shows while its bar is scrolled away above AND a :::when reading it is on
  // screen. Local states take turns: the pin shows the last local bar scrolled past — also in the
  // prose between examples — until its example (its frame, or its :::when blocks) has left the screen
  // and the next local bar is on screen to take its place. The last one hides with its example. "On screen" is read live and excludes
  // what sits behind the dock.
  // The strips live in one dock, moved to the top of the content's scroll box and sticky there. The
  // dock has no height: a strip covers the top edge of the content, as the navbar does, so showing or
  // hiding one moves nothing (reserving its space can't help — the text has to slide under a sticky
  // strip anyway — and a reserved, scroll-corrected space flip-flops at the end of the page, where
  // the browser clamps the correction). The summary opens the copy of the controls as a pureCss menu
  // layer (Esc / outside close).
  const pins = [];
  const scrollBox = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
    }
    return null;
  };
  const firstPin = document.querySelector(".kd-state-pin[data-kd-pin]");
  const box = firstPin && scrollBox(firstPin);
  const dock = document.createElement("div");
  dock.className = "kd-state-dock";
  if (firstPin) (box || firstPin.closest("main, article") || document.body).prepend(dock);
  // The bar is away once it ends above the visible area. Read live, not from the observer: a jump
  // (an anchor link) from below the bar to past it never makes it intersect, so no entry reports it.
  const navbar = box ? null : document.querySelector(".pc-navbar");
  const cut = navbar ? Math.round(navbar.getBoundingClientRect().height) : 0;
  const visibleTop = () => (box ? box.getBoundingClientRect().top : cut);
  const visibleBottom = () => (box ? box.getBoundingClientRect().bottom : innerHeight);
  // What a shown strip covers — measured once, so whether one is shown right now can't change the
  // answer (a strip that hides what decides it would flicker).
  let covered = 0;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > visibleTop() + covered && r.top < visibleBottom();
  };
  // Looked at again on every scroll of the content (passive, at most once a frame). Observers were
  // tried: they report crossings, and the last few pixels of a scroll often cross nothing.
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; refreshPins(); });
  };

  for (const s of states.values()) {
    const pin = document.querySelector(`.kd-state-pin[data-kd-pin="${CSS.escape(s.name)}"]`);
    if (!pin) continue;
    dock.append(pin);
    const button = pin.querySelector(".kd-state-pin__summary");
    const panel = pin.querySelector(".kd-state-pin__panel");
    const bar = s.bars[0];
    const frame = s.local ? document.querySelector(`.kd-scope[data-kd-scope="${CSS.escape(s.name)}"]`) : null;
    const content = frame ? [frame] : whens.filter((w) => w.conds.some(([st]) => st === s.name)).map((w) => w.el);
    const open = () => pin.classList.contains("kd-state-pin--open");

    const close = () => {
      const ov = window.pureCss && pureCss.overlay;
      if (!(ov && ov.close(panel))) { pin.classList.remove("kd-state-pin--open"); button.setAttribute("aria-expanded", "false"); }
    };
    button.addEventListener("click", () => {
      if (open()) return close();
      pin.classList.add("kd-state-pin--open");
      button.setAttribute("aria-expanded", "true");
      const menus = window.pureCss && pureCss.menus;
      if (menus) {
        menus.open(panel, button, {
          placement: "bottom-start",
          onClose: () => { pin.classList.remove("kd-state-pin--open"); button.setAttribute("aria-expanded", "false"); refreshPins(); }
        });
      }
    });

    pins.push({
      s, pin, bar, open,
      summary: () => { button.textContent = summarize(s) + " ▾"; },
      away: () => bar.getBoundingClientRect().bottom <= visibleTop(),
      reading: () => content.some((el) => !el.classList.contains("kd-when--off") && visible(el)),
      content
    });
  }

  if (pins.length) {
    (box || window).addEventListener("scroll", onScroll, { passive: true });
    const { pin } = pins[0];
    pin.hidden = false;
    covered = pin.offsetHeight;
    pin.hidden = true;
  }

  function refreshPins() {
    const locals = pins.filter((p) => p.s.local);
    const i = locals.findLastIndex((p) => p.away());
    const next = locals[i + 1];
    const current = i >= 0 && (locals[i].reading() || (next && !visible(next.bar))) ? locals[i] : null;
    for (const p of pins) {
      p.summary();
      const show = p.open() || (p.s.local ? p === current : p.away() && p.reading());
      if (p.pin.hidden === show) p.pin.hidden = !show;
    }
  }
  refreshPins();
}
