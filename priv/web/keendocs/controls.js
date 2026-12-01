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

// Values travel as text in conditions and the URL; String() on both sides.
const text = (v) => (v == null ? "" : String(v));

// ── conditions: the tree KeenDocs.Extensions.Condition parsed and checked on the server ─────────
// Only evaluated here, with the server's semantics: text comparison; < <= > >= numeric when both
// sides are numbers; like / startswith / endswith / contains ignore case; a bare reference is true
// unless "", "0" or "false". ref = [state, control] (a :::when) or [control] (a panel's when:).
const isNum = (s) => /^-?\d+(\.\d+)?$/.test(s);
const like = (s, p) => {
  const S = [...s], P = [...p];
  const go = (i, j) =>
    j === P.length ? i === S.length
    : P[j] === "%" ? go(i, j + 1) || (i < S.length && go(i + 1, j))
    : i < S.length && (P[j] === "_" || P[j] === S[i]) && go(i + 1, j + 1);
  return go(0, 0);
};
const evaluate = (t, val) => {
  const [op, a, b] = t;
  const low = () => val(a).toLowerCase();
  switch (op) {
    case "and": return t.slice(1).every((x) => evaluate(x, val));
    case "or": return t.slice(1).some((x) => evaluate(x, val));
    case "not": return !evaluate(a, val);
    case "is": return !["", "false", "0"].includes(val(a));
    case "=": return val(a) === b;
    case "in": return b.includes(val(a));
    case "like": return like(low(), b.toLowerCase());
    case "startswith": return low().startsWith(b.toLowerCase());
    case "endswith": return low().endsWith(b.toLowerCase());
    case "contains": return low().includes(b.toLowerCase());
    default: {
      const x = val(a);
      const [l, r] = isNum(x) && isNum(b) ? [Number(x), Number(b)] : [x, b];
      return op === "<" ? l < r : op === "<=" ? l <= r : op === ">" ? l > r : l >= r;
    }
  }
};
const refsOf = (t) => (t[0] === "and" || t[0] === "or" ? t.slice(1).flatMap(refsOf) : t[0] === "not" ? refsOf(t[1]) : [t[1]]);

// A panel's activity: a control is active when its when: holds, every inactive control read as empty
// (so a chain — page size needs paging needs rows — switches off together).
const activity = (spec, values) => {
  const by = new Map(spec.map((c) => [c.name, c]));
  const active = (c) => !c.when || evaluate(c.when, ([n]) => value(by.get(n)));
  const value = (c) => (active(c) ? text(values.get(c.name)) : "");
  return { by, active, value };
};
// Show it: a control's wrapper is disabled (every input inside, natively) or hidden; a group whose
// every control is hidden hides too.
const showActivity = (bar, spec, values) => {
  if (!spec.some((c) => c.when)) return;
  const { active } = activity(spec, values);
  spec.forEach((c, i) => {
    const w = c.when && bar.querySelector(`[data-kd-if="${i}"]`);
    if (!w) return;
    const on = active(c);
    w.disabled = !on && !c.hide;
    w.hidden = !on && !!c.hide;
  });
  for (const g of bar.querySelectorAll(".kd-controls__group")) {
    const items = [...g.querySelectorAll(":scope > .kd-controls__fields > *")];
    g.hidden = items.every((w) => w.classList.contains("kd-control-if") && w.hidden);
  }
};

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
          showActivity(bar, spec, values);
          emit(c, v);
        });
      }
    }
  });

  showActivity(bar, spec, values);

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
// An inactive control (its when: off) isn't part of the situation, so it isn't listed.
const summarize = (s) => {
  const pair = (c) => `${c.label}: ${shown(c, s.values.get(c.name))}`;
  const { active } = activity(s.spec, s.values);
  const spec = s.spec.filter(active);
  if (s.spec.length <= 4 && !s.spec.some((c) => c.group)) return spec.map(pair).join(" · ");
  const changed = spec.filter((c) => text(s.values.get(c.name)) !== text(c.value));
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

  const whens = [...document.querySelectorAll(".kd-when[data-kd-when]")].map((el) => ({ el, tree: JSON.parse(el.dataset.kdWhen) }));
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
      showActivity(bar, s.spec, s.values);
    }
  };

  // Every :::when, then the table of contents: a heading inside a hidden branch drops out of it.
  const applyWhens = () => {
    const panels = new Map([...states.values()].map((s) => [s.name, activity(s.spec, s.values)]));
    const val = ([st, name]) => {
      const p = panels.get(st);
      return p && p.by.has(name) ? p.value(p.by.get(name)) : "";
    };
    for (const { el, tree } of whens) el.classList.toggle("kd-when--off", !evaluate(tree, val));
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
    const content = frame ? [frame] : whens.filter((w) => refsOf(w.tree).some(([st]) => st === s.name)).map((w) => w.el);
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
