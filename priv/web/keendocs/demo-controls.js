// The :::controls runtime (KeenDocs.Extensions.DemoControls): wires every demo's control bar.
// Loaded as a module from the page footer — after the component's module (head), before the demos'
// :::run modules — so bindings land on an upgraded element and control() finds its bar ready.
// No globals: each bar keeps its state, and :::run reaches it through bar.kdControl(name, fn).
for (const bar of document.querySelectorAll(".kd-demo-controls[data-kd-controls]")) {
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
  const read = (c, input) =>
    c.type === "checkbox" ? input.checked
    : c.type === "number" ? Number(input.value)
    : c.values && c.values.length ? c.values[Number(input.value)]
    : input.value;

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
