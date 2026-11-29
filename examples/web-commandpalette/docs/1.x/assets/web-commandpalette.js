var Qo = Object.defineProperty;
var Gt = (t) => {
  throw TypeError(t);
};
var Zo = (t, e, n) => e in t ? Qo(t, e, { enumerable: !0, configurable: !0, writable: !0, value: n }) : t[e] = n;
var Yt = (t, e, n) => Zo(t, typeof e != "symbol" ? e + "" : e, n), qt = (t, e, n) => e.has(t) || Gt("Cannot " + n), ks = (t, e) => Object(e) !== e ? Gt('Cannot use the "in" operator on this value') : t.has(e), f = (t, e, n) => (qt(t, e, "read from private field"), n ? n.call(t) : e.get(t)), K = (t, e, n) => e.has(t) ? Gt("Cannot add the same private member more than once") : e instanceof WeakSet ? e.add(t) : e.set(t, n), A = (t, e, n, s) => (qt(t, e, "write to private field"), s ? s.call(t, n) : e.set(t, n), n), y = (t, e, n) => (qt(t, e, "access private method"), n);
const Rt = (t) => t == null ? null : String(t);
function Zn(t, e, n, s, i) {
  if (t === null || t.trim() === "")
    return n();
  let r;
  try {
    r = JSON.parse(t);
  } catch {
    return s?.("malformed JSON"), n();
  }
  return !e || e(r) ? r : (s?.(`expected ${i}`), n());
}
function Te(t, e = {}) {
  const n = new Set(t), s = new Map(t.map((o) => [o.toLowerCase(), o])), i = e.isNullable ? null : e.default ?? null, r = !!e.isNullable && e.default === void 0;
  return {
    values: t,
    fromAttribute(o, a, l, c) {
      if (o === null)
        return e.default ?? i;
      const u = o.trim();
      if (n.has(u))
        return u;
      const d = s.get(u.toLowerCase());
      return d !== void 0 ? d : (c?.(`expected one of ${t.join(" | ")}`), i);
    },
    validate(o) {
      return o === null ? r : typeof o == "string" && n.has(o);
    },
    toAttribute: Rt
  };
}
const ea = /^[+-]?\d+$/;
function ze(t = {}) {
  return ta((e) => ea.test(e) ? Number(e) : Number.NaN, Number.isInteger, t, "an integer");
}
function ta(t, e, n, s) {
  const i = (a) => (n.min == null || a >= n.min) && (n.max == null || a <= n.max), r = n.isNullable === !0, o = r && n.default === void 0 ? null : n.default;
  return {
    fromAttribute(a, l, c, u) {
      if (a === null)
        return o;
      if (r && a.trim() === "")
        return null;
      const d = t(a.trim());
      return Number.isNaN(d) || !e(d) ? (u?.(`expected ${s}`), o) : i(d) ? d : (u?.(`out of range ${n.min ?? "-∞"}..${n.max ?? "∞"}`), o);
    },
    validate(a) {
      return a === null ? r : typeof a == "number" && e(a) && i(a);
    },
    toAttribute: (a) => a === null ? null : Rt(a)
  };
}
function X(t = {}) {
  const e = t.isNullable === !0, n = t.default ?? (e ? null : ""), s = (r) => t.shouldTrim ? r.trim() : r, i = (r) => {
    const o = s(r);
    return !t.isEmptyAllowed && o === "" ? n : o;
  };
  return {
    fromAttribute(r) {
      return r === null ? n : i(r);
    },
    // `el.label = ''` resolves like `label=""` (review I-09): the fallback, not a rejection.
    normalize(r) {
      return typeof r == "string" ? i(r) : r;
    },
    validate(r) {
      return r === n ? !0 : r === null ? e : typeof r == "string" && (t.isEmptyAllowed === !0 || r !== "");
    },
    toAttribute: Rt
  };
}
const na = /* @__PURE__ */ new Set(["", "true", "1", "yes", "on"]), sa = /* @__PURE__ */ new Set(["false", "0", "no", "off"]);
function ws(t) {
  const e = (s) => {
    const i = s.trim().toLowerCase();
    return na.has(i) ? !0 : sa.has(i) ? !1 : null;
  }, n = t === "default-true" ? !0 : t === "default-false" ? !1 : null;
  return {
    fromAttribute(s, i, r, o) {
      if (t === "presence")
        return s !== null;
      if (s === null)
        return n;
      const a = e(s);
      return a === null && o?.("expected true | false"), a ?? n;
    },
    validate(s) {
      return t === "tristate" ? s === !0 || s === !1 || s === null : typeof s == "boolean";
    },
    toAttribute(s) {
      return t === "presence" ? s ? "" : null : s === n ? null : Rt(s);
    }
  };
}
function ia(t = {}) {
  return {
    fromAttribute(e, n, s, i) {
      return Zn(e, t.validate, () => t.default, i, "a valid value");
    },
    validate: t.validate,
    toAttribute(e) {
      return e == null ? null : JSON.stringify(e) ?? null;
    }
  };
}
function Cs(t = {}) {
  const e = () => t.default ? [...t.default] : [], n = (s) => Array.isArray(s) && (!t.validateItem || s.every(t.validateItem));
  return {
    fromAttribute(s, i, r, o) {
      return Zn(s, n, e, o, "a JSON array");
    },
    validate: n,
    toAttribute(s) {
      return Array.isArray(s) ? JSON.stringify(s) : null;
    }
  };
}
function xs(t = {}) {
  const e = (s) => typeof s == "object" && s !== null && !Array.isArray(s) && (!t.validate || t.validate(s)), n = t.default === void 0;
  return {
    fromAttribute(s, i, r, o) {
      return Zn(s, e, () => t.default, o, "a JSON object");
    },
    validate(s) {
      return s === null ? n : e(s);
    },
    toAttribute(s) {
      return s == null ? null : JSON.stringify(s);
    }
  };
}
function U() {
  return {
    validate(t) {
      return t == null || typeof t == "function";
    }
  };
}
function Jt(t, e, n, s) {
  const i = t.converter;
  let r = i?.fromAttribute ? i.fromAttribute(e, n, t.attribute ?? t.configKey, s) : e ?? t.default;
  return r === void 0 && (r = t.default), { configKey: t.configKey, field: t.field, value: r, on: t.on ?? "update" };
}
const ra = { getAttribute: () => null, hasAttribute: () => !1 };
function sr(t) {
  const e = t.converter;
  return t.default === void 0 || t.default === null || !e?.validate || !e.fromAttribute ? !1 : e.fromAttribute(null, ra, t.attribute ?? t.configKey) === void 0;
}
function ht(t, e) {
  const n = t.converter;
  let s = e;
  if (n?.normalize)
    try {
      s = n.normalize(e);
    } catch {
      return null;
    }
  if (n?.validate) {
    let i;
    try {
      i = n.validate(s) && !(s === null && sr(t));
    } catch {
      i = !1;
    }
    if (!i)
      return null;
  }
  return { configKey: t.configKey, field: t.field, value: s, on: t.on ?? "update" };
}
function oa(t, e) {
  const n = { ...t };
  if (e?.exclude)
    for (const s of e.exclude)
      delete n[s];
  return n;
}
const aa = {
  getAttribute: () => null,
  hasAttribute: () => !1
};
function ca(t, e) {
  if (!t)
    return !1;
  try {
    if (!t.validate || t.validate(null) === !0 || t.fromAttribute && t.fromAttribute(null, aa, e ?? "") === null)
      return !0;
  } catch {
    return !1;
  }
  return !1;
}
function la(t) {
  if (t.default === null)
    return !0;
  try {
    if (sr(t))
      return !1;
  } catch {
    return !1;
  }
  return ca(t.converter, t.attribute);
}
function ua(t) {
  const e = /* @__PURE__ */ new Set();
  for (const n of t)
    la(n) && e.add(n.configKey);
  return e;
}
function da() {
  const t = /* @__PURE__ */ new Set();
  let e = !1;
  const n = () => {
    e = !1;
    const s = [...t];
    t.clear();
    let i;
    for (const r of s)
      try {
        r();
      } catch (o) {
        i ??= { error: o };
      }
    if (i)
      throw i.error;
  };
  return {
    schedule(s) {
      t.add(s), e || (e = !0, queueMicrotask(n));
    },
    flush() {
      t.size > 0 && n();
    },
    cancel() {
      t.clear(), e = !1;
    }
  };
}
function ir(t) {
  let e = !1, n;
  return {
    schedule() {
      if (typeof requestAnimationFrame != "function") {
        t();
        return;
      }
      if (e)
        return;
      e = !0;
      const s = requestAnimationFrame(() => {
        e = !1, n = void 0, t();
      });
      e && (n = s);
    },
    cancel() {
      e && (e = !1, n !== void 0 && typeof cancelAnimationFrame == "function" && cancelAnimationFrame(n), n = void 0);
    }
  };
}
function $t(t) {
  let e = !1;
  return () => {
    e || (e = !0, t());
  };
}
function rr(t, e) {
  let n, s = 0;
  const i = () => {
    s = Date.now(), t();
  };
  return {
    schedule() {
      if (n !== void 0)
        return;
      const r = Date.now() - s;
      if (r >= e || r < 0) {
        i();
        return;
      }
      n = setTimeout(() => {
        n = void 0, i();
      }, e - r);
    },
    markRun() {
      s = Date.now();
    },
    cancel() {
      n !== void 0 && clearTimeout(n), n = void 0, s = 0;
    }
  };
}
function H(t) {
  return `@keenmate/web-components-core:${t}`;
}
function N(t, e) {
  const n = globalThis, s = Symbol.for(t);
  let i = n[s];
  return i === void 0 && (i = e(), n[s] = i), i;
}
const q = {
  TRACE: 0,
  DEBUG: 1,
  INFO: 2,
  WARN: 3,
  ERROR: 4,
  SILENT: 5
}, Es = ["trace", "debug", "info", "warn", "error"], pt = () => {
}, or = () => N(H("log-persist-prefix"), () => ({ prefix: "km-log", reloads: /* @__PURE__ */ new Set() }));
let _s = !1;
function fa() {
  _s || (_s = !0, or().reloads.add(() => {
    for (const t in De)
      De[t].reloadPersisted();
  }));
}
function Ss(t) {
  const n = console[t];
  return typeof n == "function" ? n.bind(console) : pt;
}
function ha(t) {
  if (t === "debug" && (t = "log"), typeof console > "u")
    return pt;
  const e = console;
  return e[t] !== void 0 ? Ss(t) : e.log !== void 0 ? Ss("log") : pt;
}
const pa = (t) => ha(t), es = "debug";
function Mt(t) {
  return typeof t == "string" ? q[t.toUpperCase()] : typeof t == "number" && Number.isInteger(t) && t >= 0 && t <= q.SILENT ? t : void 0;
}
function Nt(t) {
  return Mt(t) !== void 0;
}
function Ie(t) {
  const e = Mt(t);
  if (e === void 0)
    throw new TypeError(`setLevel() called with an invalid level: ${String(t)}`);
  return e;
}
let ce;
const De = {};
class ar {
  name;
  levels = q;
  methodFactory;
  // Installed by replaceLoggingMethods(); definite-assignment via `!`.
  trace;
  debug;
  info;
  warn;
  error;
  log;
  /** Level inherited from the root (cached so it stays in sync with installed methods). */
  inheritedLevel;
  /** Optional per-logger default; overrides inherited. */
  defaultLevel = null;
  /** Optional user-set level; overrides default. */
  userLevel = null;
  constructor(e, n) {
    this.name = e, this.methodFactory = n, this.inheritedLevel = Ie(ce ? ce.getLevel() : "WARN");
    const s = this.getPersistedLevel();
    s != null && (this.userLevel = Ie(s)), this.replaceLoggingMethods();
  }
  storageKey() {
    return typeof this.name == "string" ? `${or().prefix}:${this.name}` : void 0;
  }
  /** Run `fn` against localStorage under this logger's key — best-effort: skipped without a window/name, errors swallowed. */
  withStorage(e) {
    const n = this.storageKey();
    if (!(typeof window > "u" || !n))
      try {
        return e(window.localStorage, n);
      } catch {
        return;
      }
  }
  persist(e) {
    const n = (Es[e] ?? "silent").toUpperCase();
    this.withStorage((s, i) => s.setItem(i, n));
  }
  getPersistedLevel() {
    const e = this.withStorage((n, s) => n.getItem(s)) ?? void 0;
    if (!(e === void 0 || q[e] === void 0))
      return e;
  }
  /** The persist prefix changed: adopt a level stored under the new key, if there is one. */
  reloadPersisted() {
    const e = this.getPersistedLevel();
    e != null && (this.userLevel = Ie(e), this.replaceLoggingMethods());
  }
  clearPersisted() {
    this.withStorage((e, n) => e.removeItem(n));
  }
  replaceLoggingMethods() {
    const e = this.getLevel();
    Es.forEach((n, s) => {
      this[n] = s < e ? pt : this.methodFactory(n, e, this.name);
    }), this.log = this.debug;
  }
  getLevel() {
    return this.userLevel != null ? this.userLevel : this.defaultLevel != null ? this.defaultLevel : this.inheritedLevel;
  }
  setLevel(e, n) {
    this.userLevel = Ie(e), n !== !1 && this.persist(this.userLevel), this.replaceLoggingMethods();
  }
  /**
   * The level used while no level of the logger's own is set (`setLevel()` or a persisted
   * one). Unlike upstream loglevel this never writes the logger's own level, so the
   * page-wide level (applied here) and a component type's own level stay separate layers.
   */
  setDefaultLevel(e) {
    this.defaultLevel = Ie(e), this.replaceLoggingMethods();
  }
  resetLevel() {
    this.userLevel = null, this.clearPersisted(), this.replaceLoggingMethods();
  }
  enableAll(e) {
    this.setLevel(q.TRACE, e);
  }
  disableAll(e) {
    this.setLevel(q.SILENT, e);
  }
  rebuild() {
    if (ce && ce !== this && (this.inheritedLevel = Ie(ce.getLevel())), this.replaceLoggingMethods(), ce === this)
      for (const e in De)
        De[e].rebuild();
  }
}
ce = new ar(void 0, pa);
function ga(t) {
  if (typeof t != "string" || t === "")
    throw new TypeError("You must supply a non-empty name when creating a logger.");
  let e = De[t];
  return e || (fa(), e = De[t] = new ar(t, ce.methodFactory)), e;
}
const ma = "@keenmate/web-components-core:logging", ba = "warn";
function cr(t, e) {
  typeof t.setPageLevel == "function" ? t.setPageLevel(e ?? null) : t.setLogLevel(e ?? ba);
}
function Ls(t) {
  const e = (n) => {
    if (n !== void 0 && !Nt(n))
      throw new TypeError(`window.components.logging: invalid level "${String(n)}" (expected trace | debug | info | warn | error | silent)`);
    t.level = n;
    for (const s of t.bundles)
      cr(s, n);
  };
  return {
    enableLogging: (n = es) => e(n),
    disableLogging: () => e("silent"),
    setLogLevel: (n) => e(n),
    resetLogging: () => e(void 0),
    getCategories: () => {
      const n = /* @__PURE__ */ new Set();
      for (const s of t.bundles)
        for (const i of s.LOGGING_CATEGORIES)
          n.add(`${s.namespace}:${i}`);
      return [...n];
    }
  };
}
function lr() {
  const t = N(ma, () => {
    const e = { level: void 0, bundles: /* @__PURE__ */ new Set(), controls: void 0 };
    return e.controls = Ls(e), e;
  });
  return typeof t.controls?.resetLogging != "function" && (t.controls = Ls(t), typeof window < "u" && window.components && Object.prototype.hasOwnProperty.call(window.components, "logging") && delete window.components.logging), t;
}
function ur() {
  if (typeof window > "u")
    return;
  const t = lr().controls, e = window.components ??= {};
  Object.prototype.hasOwnProperty.call(e, "logging") || Object.defineProperty(e, "logging", {
    value: t,
    enumerable: !1,
    configurable: !0,
    writable: !1
  });
}
const Ts = /* @__PURE__ */ new Map();
function va(t) {
  const e = lr(), n = `${t.namespace}|${t.LOGGING_CATEGORIES.join(",")}`, s = Ts.get(n);
  s && s !== t && e.bundles.delete(s), Ts.set(n, t), e.bundles.add(t);
  const i = e.level !== void 0 && Nt(e.level) ? e.level : void 0;
  (typeof t.setPageLevel == "function" || i !== void 0) && cr(t, i), ur();
}
const ya = ["INIT", "DATA", "UI"], dr = "warn", Is = [
  "#4c8bf5",
  // blue
  "#2ea043",
  // green
  "#d29922",
  // amber
  "#a371f7",
  // purple
  "#db61a2",
  // pink
  "#e5534b",
  // red
  "#3fb0ac",
  // teal
  "#8a6d3b"
  // brown
], As = /* @__PURE__ */ new WeakSet();
function ka(t, e, n) {
  if (As.has(t))
    return;
  As.add(t), t.setDefaultLevel(dr);
  const s = t.methodFactory, i = `color:${n};font-weight:bold`;
  t.methodFactory = (r, o, a) => {
    const l = s(r, o, a);
    return (...c) => l(`%c[${e}]`, i, ...c);
  }, t.rebuild();
}
const wa = [
  ["trace", q.TRACE, "log"],
  ["debug", q.DEBUG, "log"],
  ["info", q.INFO, "info"],
  ["warn", q.WARN, "warn"],
  ["error", q.ERROR, "error"]
];
function Ca(t, e, n) {
  const s = `color:${t.color};font-weight:bold`, i = "color:#888", r = typeof e == "function" ? e : () => e, o = {};
  for (const [a, l, c] of wa)
    o[a] = (...u) => {
      const d = n(), h = Mt(d) ?? t.logger.getLevel();
      if (l < h)
        return;
      const g = (console[c] ?? console.log).bind(console), m = r();
      m ? g(`%c[${t.label}]%c ${m}`, s, i, ...u) : g(`%c[${t.label}]`, s, ...u);
    };
  return o;
}
function fr(t, e = ya) {
  const n = {}, s = {};
  e.forEach((o, a) => {
    const l = `${t}:${o}`, c = Is[a % Is.length], u = ga(l);
    ka(u, l, c), n[o] = u, s[o] = { label: l, color: c, logger: u };
  });
  const i = (o) => {
    for (const a of e)
      n[a].setLevel(o, !1);
  }, r = {
    namespace: t,
    loggers: n,
    LOGGING_CATEGORIES: e,
    enableLogging(o = es) {
      i(o);
    },
    disableLogging() {
      i("silent");
    },
    setLogLevel(o) {
      i(o);
    },
    resetLogging() {
      for (const o of e)
        n[o].resetLevel();
    },
    setPageLevel(o) {
      const a = o != null && Nt(o) ? o : dr;
      for (const l of e)
        s[l].logger.setDefaultLevel(a);
    },
    setCategoryLevel(o, a) {
      let l = o;
      const c = l.indexOf(":");
      if (c >= 0) {
        if (l.slice(0, c).toUpperCase() !== t.toUpperCase())
          return;
        l = l.slice(c + 1);
      }
      const u = n[l] ?? n[l.toUpperCase()];
      a === null ? u?.resetLevel() : u?.setLevel(a, !1);
    },
    forInstance(o, a) {
      const l = {};
      for (const c of e)
        l[c] = Ca(s[c], o, a);
      return l;
    }
  };
  return va(r), r;
}
const hr = () => N(H("logger-bundles"), () => /* @__PURE__ */ new Map());
function xa(t, e) {
  hr().set(t.toLowerCase(), e);
}
function Ea(t) {
  return hr().get(t.toLowerCase());
}
const _a = ["ELEMENT", "ACTIONS", "MENU", "THEME"];
function pr() {
  return N(H("core-logging"), () => fr("CORE", _a));
}
const gr = () => {
};
let Sa, La = 0;
const Os = /* @__PURE__ */ new WeakMap(), mr = /* @__PURE__ */ new WeakMap(), Rs = /* @__PURE__ */ new WeakMap();
function Ta(t, e) {
  mr.set(t, e);
}
function $s(t) {
  if (t.id)
    return t.id;
  let e = Os.get(t);
  return e === void 0 && Os.set(t, e = ++La), String(e);
}
function gn(t) {
  const e = Ea(t.localName), n = Rs.get(t);
  if (n && n.bundle === e)
    return n;
  const s = () => (mr.get(t) ?? gr)(), i = e ? e.forInstance(() => `#${$s(t)}`, s) : pr().forInstance(() => `${t.localName}#${$s(t)}`, s), r = { bundle: e, loggers: i };
  return Rs.set(t, r), r;
}
const br = (t) => t.localName.includes("-");
function Ms(t) {
  if (br(t))
    return t;
  const e = t.getRootNode?.();
  return typeof ShadowRoot < "u" && e instanceof ShadowRoot ? e.host : void 0;
}
function Ia(t) {
  if (!t || typeof t != "object" || typeof Element > "u")
    return;
  if (t instanceof Element)
    return Ms(t);
  if (typeof ShadowRoot < "u" && t instanceof ShadowRoot)
    return Ms(t.host);
  const e = t.element;
  if (e instanceof Element && br(e))
    return e;
}
function x(t, e, n) {
  const s = Ia(t);
  if (!s)
    return (Sa ??= pr().forInstance("", gr))[n];
  const { bundle: i, loggers: r } = gn(s);
  return i ? r[e] ?? r[i.LOGGING_CATEGORIES[0]] : r[n];
}
function vr(t, e) {
  try {
    x(t.source ?? null, t.category ?? "UI", t.coreCategory ?? "ELEMENT").error(t.message, e);
  } catch {
  }
}
function G(t, e) {
  try {
    return { isOk: !0, value: t() };
  } catch (n) {
    return vr(e, n), { isOk: !1, error: n };
  }
}
function Pt(t, e, n, s) {
  const i = t instanceof Set ? t : null;
  for (const r of [...t]) {
    if (s?.())
      return;
    if (!(i && !i.has(r)))
      try {
        r(e);
      } catch (o) {
        vr(n, o);
      }
  }
}
const yr = {
  pointer: "fine",
  hasCoarsePointer: !1,
  canHover: !0,
  isTouchPrimary: !1,
  orientation: "landscape",
  viewportWidth: 1024,
  viewportHeight: 768,
  breakpoint: "desktop",
  os: "unknown",
  isApple: !1,
  isAndroid: !1
}, kr = { mobile: 768, tablet: 1024, desktop: 1 / 0 }, Ns = {
  mobile: "--base-breakpoint-mobile",
  tablet: "--base-breakpoint-tablet"
}, Aa = "@keenmate/web-components-core:breakpoints";
function mn() {
  return N(Aa, () => ({ breakpoints: xr(kr), isSettled: !1 }));
}
const ts = "km-breakpoints-change", wr = {};
function Cr(t) {
  t.detail?.source !== wr && Kt();
}
function Ps(t) {
  const e = (t ?? "").trim(), n = /^(\d+(?:\.\d+)?)(px)?$/i.exec(e);
  if (!n)
    return;
  const s = Number(n[1]);
  return Number.isFinite(s) && s > 0 ? s : void 0;
}
let Xt = !1;
function Oa() {
  const t = mn();
  if (!t.isSettled && !(typeof document > "u" || !document.documentElement || typeof getComputedStyle != "function") && !Ds(t)) {
    if (document.readyState === "complete" || typeof window > "u" || typeof window.addEventListener != "function") {
      t.isSettled = !0;
      return;
    }
    Xt || (Xt = !0, window.addEventListener("load", () => {
      Xt = !1;
      const e = mn();
      if (e.isSettled)
        return;
      const n = Ds(e);
      e.isSettled = !0, n && (bn() > 0 && Kt(), typeof CustomEvent == "function" && document.dispatchEvent(new CustomEvent(ts, { detail: { source: wr } })));
    }, { once: !0 }));
  }
}
function Ds(t) {
  let e;
  try {
    e = getComputedStyle(document.documentElement);
  } catch {
    return !1;
  }
  const n = Ps(e.getPropertyValue(Ns.mobile)), s = Ps(e.getPropertyValue(Ns.tablet));
  return n === void 0 && s === void 0 ? !1 : (t.breakpoints = xr({
    ...kr,
    ...n !== void 0 ? { mobile: n } : {},
    ...s !== void 0 ? { tablet: s } : {}
  }), t.isSettled = !0, !0);
}
const ns = /* @__PURE__ */ new Set(), Dt = /* @__PURE__ */ new Set();
let fe = null, gt = [];
const Ra = 30;
function xr(t) {
  return Object.entries(t).sort((e, n) => e[1] - n[1]);
}
function $a(t) {
  const { breakpoints: e } = mn();
  for (const [s, i] of e)
    if (t <= i)
      return s;
  const n = e[e.length - 1];
  return n ? n[0] : "desktop";
}
function ss() {
  return typeof window < "u" && typeof window.matchMedia == "function";
}
function Ks() {
  return typeof navigator < "u" && (navigator.maxTouchPoints ?? 0) > 1;
}
function Ma() {
  if (typeof navigator > "u")
    return "unknown";
  const e = navigator.userAgentData?.platform?.toLowerCase();
  if (e) {
    if (e.includes("android"))
      return "android";
    if (e.includes("ios"))
      return "ios";
    if (e.includes("mac"))
      return Ks() ? "ios" : "macos";
    if (e.includes("windows"))
      return "windows";
    if (e.includes("linux"))
      return "linux";
  }
  const n = navigator.userAgent ?? "";
  return /android/i.test(n) ? "android" : /iphone|ipod|ipad/i.test(n) ? "ios" : /macintosh|mac os x/i.test(n) ? Ks() ? "ios" : "macos" : /windows/i.test(n) ? "windows" : /linux/i.test(n) ? "linux" : "unknown";
}
let Na;
function Pa() {
  return Na ??= Ma();
}
function Be(t) {
  return ss() && window.matchMedia(t).matches;
}
function Da() {
  if (typeof screen > "u")
    return;
  const t = Math.min(screen.width, screen.height);
  return Number.isFinite(t) && t > 0 ? t : void 0;
}
function is() {
  if (!ss())
    return { ...yr };
  Oa();
  const t = Be("(any-pointer: coarse)"), e = Be("(pointer: coarse)"), n = Be("(pointer: fine)"), s = Be("(hover: hover)"), i = e ? "coarse" : n ? "fine" : "none", r = window.innerWidth, o = window.innerHeight, a = Da(), l = Pa();
  return {
    pointer: i,
    hasCoarsePointer: t,
    canHover: s,
    isTouchPrimary: e && !s,
    orientation: Be("(orientation: portrait)") ? "portrait" : "landscape",
    viewportWidth: r,
    viewportHeight: o,
    ...a !== void 0 ? { screenShortSide: a } : {},
    breakpoint: $a(r),
    os: l,
    isApple: l === "ios" || l === "macos",
    isAndroid: l === "android"
  };
}
function Ka(t, e) {
  return t.pointer === e.pointer && t.hasCoarsePointer === e.hasCoarsePointer && t.canHover === e.canHover && t.isTouchPrimary === e.isTouchPrimary && t.orientation === e.orientation && t.breakpoint === e.breakpoint && // The device class is derived from the short side too (a foldable opening
  // 390 → 720 px stays in the `mobile` width bucket but becomes a tablet).
  bt(t) === bt(e);
}
function Fa(t, e) {
  return t.viewportWidth === e.viewportWidth && t.viewportHeight === e.viewportHeight;
}
function Kt() {
  const t = is(), e = fe;
  fe = t, (!e || !Ka(e, t)) && Er(ns, t), Dt.size > 0 && (!e || !Fa(e, t)) && Sr.schedule();
}
function Er(t, e) {
  Pt(t, e, _r, () => fe !== e);
}
const _r = { message: "environment listener threw" };
function ja() {
  const t = fe;
  t && Er(Dt, t);
}
const Sr = rr(ja, Ra), mt = () => Kt(), Lr = ir(() => Kt()), Tr = () => Lr.schedule();
function za(t) {
  typeof t.addEventListener == "function" ? t.addEventListener("change", mt) : typeof t.addListener == "function" && t.addListener(mt);
}
function Ba(t) {
  typeof t.removeEventListener == "function" ? t.removeEventListener("change", mt) : typeof t.removeListener == "function" && t.removeListener(mt);
}
let ot = !1;
function Va() {
  if (!ss()) {
    fe = { ...yr };
    return;
  }
  gt = [
    window.matchMedia("(pointer: coarse)"),
    window.matchMedia("(pointer: fine)"),
    window.matchMedia("(any-pointer: coarse)"),
    window.matchMedia("(hover: hover)"),
    window.matchMedia("(orientation: portrait)")
  ];
  for (const t of gt)
    za(t);
  typeof window.addEventListener == "function" && window.addEventListener("resize", Tr), typeof document < "u" && document.addEventListener(ts, Cr), ot = !0, fe = is();
}
function Ha() {
  for (const t of gt)
    Ba(t);
  gt = [], ot && typeof window < "u" && typeof window.removeEventListener == "function" && window.removeEventListener("resize", Tr), ot && typeof document < "u" && document.removeEventListener(ts, Cr), ot = !1, Lr.cancel(), Sr.cancel(), fe = null;
}
function bn() {
  return ns.size + Dt.size;
}
function $e() {
  return fe ?? is();
}
function Fs(t, e = {}) {
  return Ir(ns, t, e);
}
function js(t, e = {}) {
  return Ir(Dt, t, e);
}
function Ir(t, e, n) {
  const s = bn() === 0;
  t.add(e), s && Va();
  const i = $t(() => {
    t.delete(e), bn() === 0 && Ha();
  });
  return n.shouldFireImmediately !== !1 && G(() => e($e()), _r), i;
}
const Ua = 600;
function bt(t) {
  return t.isTouchPrimary ? (t.screenShortSide !== void 0 ? Math.min(t.viewportWidth, t.screenShortSide) : Math.min(t.viewportWidth, t.viewportHeight)) < Ua ? "mobile" : "tablet" : "desktop";
}
const Wa = 30;
let be = null, We = /* @__PURE__ */ new WeakMap(), Qt = 0;
function Ga() {
  return typeof ResizeObserver < "u";
}
function Ar(t) {
  if (typeof HTMLElement < "u" && t instanceof HTMLElement)
    return { width: t.offsetWidth, height: t.offsetHeight };
  if (typeof t.getBoundingClientRect != "function")
    return { width: 0, height: 0 };
  const e = t.getBoundingClientRect();
  return { width: e.width, height: e.height };
}
function Ya(t) {
  const e = t.borderBoxSize?.[0];
  return e ? typeof getComputedStyle == "function" && !/^horizontal/.test(getComputedStyle(t.target).writingMode || "horizontal-tb") ? { width: e.blockSize, height: e.inlineSize } : { width: e.inlineSize, height: e.blockSize } : Ar(t.target);
}
function qa(t, e) {
  return !!t && t.width === e.width && t.height === e.height;
}
function Ja(t, e) {
  qa(t.lastFired, e) || (t.pendingSize = e, t.throttle.schedule());
}
function Xa(t) {
  const e = t.pendingSize;
  e && (t.lastFired = e, G(() => t.listener(e, t.el), Or));
}
const Or = { message: "element size listener threw" };
function Qa(t) {
  for (const e of t) {
    const n = We.get(e.target);
    if (!n)
      continue;
    const s = Ya(e);
    for (const i of [...n])
      n.has(i) && Ja(i, s);
  }
}
function Za() {
  return Ga() ? (be || (be = new ResizeObserver(Qa)), be) : null;
}
function zs(t, e, n = {}) {
  const s = {
    el: t,
    listener: e,
    throttle: rr(() => Xa(s), n.throttleMs ?? Wa)
  };
  if (n.shouldFireImmediately !== !1) {
    const r = Ar(t);
    s.lastFired = r, s.throttle.markRun(), G(() => e(r, t), Or);
  }
  const i = Za();
  if (i) {
    let r = We.get(t);
    r || (We.set(t, r = /* @__PURE__ */ new Set()), Qt++, i.observe(t)), r.add(s);
  }
  return $t(() => {
    s.throttle.cancel();
    const r = We.get(t);
    r && (r.delete(s), r.size === 0 && (We.delete(t), be?.unobserve(t), Qt--, Qt === 0 && be && (be.disconnect(), be = null)));
  });
}
const ec = "--base-duration-normal";
function Rr(t, e) {
  const n = t.ownerDocument?.defaultView;
  return n ? n.getComputedStyle(t).getPropertyValue(e).trim() : "";
}
function tc(t) {
  const e = t.trim(), n = /^(-?\d*\.?\d+)(ms|s)?$/i.exec(e);
  if (!n)
    return;
  const s = Number(n[1]);
  if (Number.isFinite(s))
    return n[2] ? n[2].toLowerCase() === "s" ? s * 1e3 : s : s === 0 ? 0 : void 0;
}
function nc(t) {
  return tc(Rr(t, ec)) === 0;
}
function Bs(t, e, n = 0) {
  if (!Rr(t, e))
    return n;
  const i = t.ownerDocument.createElement("div");
  i.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;inset-block-start:0;inset-inline-start:0;width:var(${e});height:0;padding:0;border:0`, (t.shadowRoot ?? t).appendChild(i);
  try {
    const o = i.getBoundingClientRect().width;
    if (o > 0)
      return o;
    const a = getComputedStyle(i).width, l = a.endsWith("px") ? parseFloat(a) : NaN;
    return l > 0 ? l : n;
  } finally {
    i.remove();
  }
}
const Vs = { narrow: 480, medium: 768 }, Hs = {
  narrow: "--base-container-narrow",
  medium: "--base-container-medium"
};
function sc(t) {
  return {
    narrow: Bs(t, Hs.narrow, Vs.narrow),
    medium: Bs(t, Hs.medium, Vs.medium)
  };
}
function Us(t, e) {
  const n = sc(t);
  return e < n.narrow ? "narrow" : e < n.medium ? "medium" : "wide";
}
function te(t) {
  if (t.parentElement)
    return t.parentElement;
  const e = t.getRootNode?.();
  return typeof ShadowRoot < "u" && e instanceof ShadowRoot ? e.host : null;
}
function ic(t, e) {
  for (let n = t; n; n = te(n))
    if (n.matches(e))
      return n;
  return null;
}
const Ws = "data-context-theme", pe = "theme-source", vt = ["class", "data-theme", "data-bs-theme"];
function at(t) {
  for (const e of ["data-theme", "data-bs-theme"]) {
    const n = t.getAttribute(e);
    if (n === "dark" || n === "light")
      return n;
  }
  return t.classList.contains("dark") ? "dark" : t.classList.contains("light") ? "light" : null;
}
const rc = "@keenmate/web-components-core/theme@1";
function he() {
  return N(rc, () => ({
    mode: "auto",
    page: rs("page", null),
    sources: /* @__PURE__ */ new Map()
  }));
}
function rs(t, e) {
  return { kind: t, element: e, value: null, observer: null, isObserving: !1, body: null, subscribers: /* @__PURE__ */ new Set() };
}
const $r = () => typeof document < "u" && typeof MutationObserver < "u";
function Mr(t) {
  if (t.kind === "source")
    return t.element ? at(t.element) : null;
  const e = document.documentElement;
  return (e && at(e)) ?? (document.body ? at(document.body) : null);
}
function Nr(t) {
  const e = he();
  return e.mode !== "auto" ? e.mode : t.source?.value ?? e.page.value;
}
function os(t) {
  const e = Nr(t);
  if (e !== t.last) {
    t.last = e;
    try {
      t.listener(e);
    } catch (n) {
      x(null, "UI", "THEME").error("theme listener threw", n);
    }
  }
}
function oc(t) {
  const e = he();
  if (t.kind === "source")
    return [...t.subscribers];
  const n = [...e.page.subscribers];
  for (const s of e.sources.values())
    n.push(...s.subscribers);
  return n;
}
function ac(t) {
  const e = Mr(t);
  if (e !== t.value) {
    t.value = e;
    for (const n of oc(t))
      os(n);
  }
}
function cc(t) {
  if (he().mode !== "auto")
    return !1;
  if (t.kind === "source")
    return t.subscribers.size > 0;
  const e = he();
  return e.page.subscribers.size > 0 || [...e.sources.values()].some((n) => n.subscribers.size > 0);
}
function lc(t) {
  if (t.isObserving)
    return;
  t.isObserving = !0, t.value = Mr(t);
  const e = t.observer ??= new MutationObserver(() => {
    t.kind === "page" && document.body !== t.body && Gs(t), ac(t);
  });
  if (t.kind === "source") {
    e.observe(t.element, { attributes: !0, attributeFilter: vt });
    return;
  }
  e.observe(document.documentElement, {
    attributes: !0,
    attributeFilter: vt,
    childList: !0
  }), Gs(t);
}
function Gs(t) {
  t.body = document.body, t.body && t.observer?.observe(t.body, { attributes: !0, attributeFilter: vt });
}
function uc(t) {
  t.isObserving && (t.isObserving = !1, t.observer?.disconnect(), t.body = null);
}
function ve(t) {
  cc(t) ? lc(t) : uc(t);
}
function Pr(t) {
  return t === document.documentElement || t === document.body;
}
function Dr(t, e) {
  if (!e || !$r())
    return null;
  let n = null;
  if (typeof e != "string")
    n = e;
  else if (e === "closest") {
    for (let s = te(t); s; s = te(s))
      if (at(s)) {
        n = s;
        break;
      }
  } else
    try {
      for (let s = te(t); s && !n; s = te(s))
        s.matches(e) && (n = s);
      n ??= document.querySelector(e);
    } catch {
      return x(t, "INIT", "THEME").warn(`theme-source "${e}" is not a valid selector; using the page`), null;
    }
  return n && !Pr(n) ? n : null;
}
function yt() {
  const t = he();
  return t.closest ??= { subscribers: /* @__PURE__ */ new Set(), observer: null };
}
function dc(t) {
  const e = [];
  for (let n = te(t); n && !Pr(n); n = te(n))
    e.push(n);
  return e;
}
function fc(t, e) {
  const n = he();
  if ((t.source?.element ?? null) === e)
    return;
  const i = t.source;
  (i ?? n.page).subscribers.delete(t), i && (ve(i), i.subscribers.size === 0 && n.sources.delete(i.element));
  let r = null;
  e && (r = n.sources.get(e) ?? null, r || n.sources.set(e, r = rs("source", e))), t.source = r, (r ?? n.page).subscribers.add(t), r && ve(r), ve(n.page);
}
function hc(t) {
  for (const e of yt().subscribers)
    !e.closest || !e.closest.chain.some((n) => t.has(n)) || (fc(e, Dr(e.closest.host, "closest")), os(e));
}
function Ys() {
  const t = yt();
  if (t.observer?.disconnect(), he().mode !== "auto" || t.subscribers.size === 0)
    return;
  t.observer ??= new MutationObserver((n) => hc(new Set(n.map((s) => s.target))));
  const e = /* @__PURE__ */ new Set();
  for (const n of t.subscribers)
    for (const s of n.closest?.chain ?? [])
      e.has(s) || (e.add(s), t.observer.observe(s, { attributes: !0, attributeFilter: vt }));
}
function pc(t, e, n, s = {}) {
  const i = he();
  if (!$r())
    return s.shouldFireImmediately !== !1 && n(i.mode === "auto" ? null : i.mode), () => {
    };
  const r = Dr(t, e);
  let o = null;
  r && (o = i.sources.get(r) ?? null, o || i.sources.set(r, o = rs("source", r)));
  const a = { source: o, listener: n, last: void 0 };
  return (o ?? i.page).subscribers.add(a), o && ve(o), ve(i.page), e === "closest" && (a.closest = { host: t, chain: dc(t) }, yt().subscribers.add(a), Ys()), s.shouldFireImmediately !== !1 ? os(a) : a.last = Nr(a), $t(() => {
    const l = a.source;
    (l ?? i.page).subscribers.delete(a), l && (ve(l), l.subscribers.size === 0 && i.sources.delete(l.element)), ve(i.page), a.closest && yt().subscribers.delete(a) && Ys();
  });
}
function _e(t, e) {
  if (typeof window > "u")
    return;
  const n = window.components ??= {}, s = Object.getOwnPropertyDescriptor(n, t);
  s?.get || (s && e.set(s.value), Object.defineProperty(n, t, {
    enumerable: !1,
    configurable: !0,
    get: e.get,
    set: e.set
  }));
}
const vn = () => N(H("adopted-styles@1"), () => ({
  sheets: /* @__PURE__ */ new WeakMap(),
  styleElements: /* @__PURE__ */ new WeakMap(),
  isConstructableByWindow: /* @__PURE__ */ new WeakMap()
}));
function yn(t) {
  return t.ownerDocument ?? t;
}
function gc(t) {
  if (!("adoptedStyleSheets" in t))
    return null;
  const e = yn(t).defaultView, n = e?.CSSStyleSheet ?? (typeof CSSStyleSheet > "u" ? void 0 : CSSStyleSheet);
  if (!n)
    return null;
  const s = vn().isConstructableByWindow, i = e ?? globalThis;
  let r = s.get(i);
  if (r === void 0) {
    try {
      new n().replaceSync(""), r = !0;
    } catch {
      r = !1;
    }
    s.set(i, r);
  }
  return r ? n : null;
}
function kt(t, ...e) {
  if (typeof document > "u")
    return;
  const n = [...new Set(e.filter(Boolean))];
  if (n.length === 0)
    return;
  const s = gc(t);
  if (s) {
    const a = yn(t), l = vn().sheets;
    let c = l.get(a);
    c || l.set(a, c = /* @__PURE__ */ new Map());
    const u = t.adoptedStyleSheets, d = [];
    for (const h of n) {
      let g = c.get(h);
      g || (g = new s(), g.replaceSync(h), c.set(h, g)), u.includes(g) || d.push(g);
    }
    d.length > 0 && (t.adoptedStyleSheets = [...u, ...d]);
    return;
  }
  const i = vn().styleElements;
  let r = i.get(t);
  r || i.set(t, r = /* @__PURE__ */ new Map());
  const o = t.head ?? t;
  for (const a of n) {
    const l = r.get(a);
    if (l && l.parentNode && t.contains(l))
      continue;
    const c = yn(t).createElement("style");
    c.textContent = a, o.appendChild(c), r.set(a, c);
  }
}
function Ze(t, e = {}) {
  const n = e.position ?? "last", s = t.head ?? t;
  let i = null;
  const r = () => typeof document > "u" ? null : (i || (i = document.createElement("style"), e.cssClass && (i.className = e.cssClass)), i.parentNode !== s && (n === "first" && s.firstChild ? s.insertBefore(i, s.firstChild) : s.appendChild(i)), i), o = () => {
    i?.remove();
  };
  return {
    set(a) {
      if (!a) {
        o();
        return;
      }
      const l = r();
      l && (l.textContent = a);
    },
    clear: o,
    destroy() {
      i?.remove(), i = null;
    },
    get element() {
      return i?.parentNode ? i : null;
    }
  };
}
const kn = ["auto", "none", "snappy", "smooth"], Q = "motion", le = "data-motion", et = {
  none: ["0s", "0s", "0s", "0s"],
  snappy: ["0.05s", "0.08s", "0.12s", "0.15s"],
  smooth: ["0.15s", "0.25s", "0.35s", "0.45s"]
}, tt = ([t, e, n, s]) => `--base-duration-fast: ${t}; --base-duration-normal: ${e}; --base-duration-medium: ${n}; --base-duration-slow: ${s};`, wn = `
[data-motion="none"] { ${tt(et.none)} --base-scroll-behavior: auto; }
[data-motion="snappy"] { ${tt(et.snappy)} --base-scroll-behavior: smooth; }
[data-motion="smooth"] { ${tt(et.smooth)} --base-scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) {
  :root, :host, [data-motion] { ${tt(et.none)} --base-scroll-behavior: auto; }
}
`;
function Cn(t) {
  return typeof t == "string" && kn.includes(t);
}
function mc(t) {
  const e = t.getRootNode?.();
  e && (e.nodeType === 9 || e.nodeType === 11) && kt(e, wn);
  const n = t.ownerDocument;
  n && n !== e && kt(n, wn);
}
const bc = "@keenmate/web-components-core:motion", vc = "motion";
function wt() {
  return N(bc, () => ({ level: "auto", listeners: /* @__PURE__ */ new Set() }));
}
function yc(t) {
  const e = wt(), n = Cn(t) ? t : "auto";
  n !== e.level && (e.level = n, Pt(e.listeners, n, { message: "page motion listener threw" }));
}
function qs(t) {
  if (typeof document > "u" || !document.documentElement)
    return;
  const e = document.documentElement, n = wt();
  if (t !== "auto")
    n.isHtmlApplied || (n.htmlAuthorValue = e.getAttribute(le), n.isHtmlApplied = !0), e.getAttribute(le) !== t && e.setAttribute(le, t), kt(document, wn);
  else if (n.isHtmlApplied) {
    const s = n.htmlAuthorValue;
    s == null ? e.removeAttribute(le) : e.setAttribute(le, s), n.isHtmlApplied = !1, n.htmlAuthorValue = void 0;
  }
}
function Kr() {
  const t = wt();
  t.hasHtmlWriter || (t.hasHtmlWriter = !0, t.listeners.add(qs)), _e(vc, { get: () => wt().level, set: yc }), qs(t.level);
}
const as = () => N(H("instances"), () => /* @__PURE__ */ new Map());
function kc(t, e) {
  const n = as();
  let s = n.get(t);
  s || n.set(t, s = /* @__PURE__ */ new Set()), s.add(e);
}
function Js(t, e) {
  as().get(t)?.delete(e);
}
function Fr(t) {
  return Array.from(as().get(t) ?? []);
}
function wc(t, e, n, s = {}) {
  return t.dispatchEvent(new CustomEvent(e, {
    detail: n,
    bubbles: s.bubbles ?? !0,
    composed: s.composed ?? !1,
    cancelable: s.cancelable ?? !1
  }));
}
function Cc(t, e, n, s) {
  const i = Object.isExtensible(t) ? t : { ...t };
  for (const [r, o] of [["controller", e], ["element", n]])
    Object.prototype.hasOwnProperty.call(i, r) || Object.defineProperty(i, r, { value: o, enumerable: !1, configurable: !0, writable: !0 });
  if (s)
    for (const [r, o] of Object.entries(s))
      Object.prototype.hasOwnProperty.call(i, r) || (i[r] = o);
  return i;
}
const cs = () => N(H("removal-watchers"), () => /* @__PURE__ */ new WeakMap());
function xc(t, e) {
  const n = cs();
  let s = n.get(t);
  return s || n.set(t, s = /* @__PURE__ */ new Set()), s.add(e), () => {
    s.delete(e);
  };
}
function Ec(t) {
  return (cs().get(t)?.size ?? 0) > 0;
}
function Xs(t, e, n) {
  for (const s of [...cs().get(t) ?? []])
    try {
      e === "removed" ? s.onRemoved() : s.onReturned();
    } catch (i) {
      n(i);
    }
}
const _c = () => N(H("connection-watchers"), () => /* @__PURE__ */ new WeakMap());
function Sc(t, e) {
  const n = _c().get(t);
  if (n?.size)
    for (const s of [...n])
      try {
        s();
      } catch (i) {
        e(i);
      }
}
function jr(t) {
  return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
const zr = "[\\w\\-\\u00A0-\\uFFFF]+";
function Br(t) {
  return t.replace(/\/\*[\s\S]*?\*\//g, "");
}
function Qs(t, e) {
  const n = /* @__PURE__ */ new Set();
  t = Br(t);
  const s = new RegExp(`var\\(\\s*(${jr(e)}${zr})`, "g");
  let i;
  for (; i = s.exec(t); )
    i[1] && n.add(i[1]);
  return n;
}
function Lc(t, e) {
  const n = /* @__PURE__ */ new Set();
  t = Br(t);
  const s = new RegExp(`(${jr(e)}${zr})\\s*:`, "g");
  let i;
  for (; i = s.exec(t); )
    i[1] && n.add(i[1]);
  return [...n];
}
function Tc(t, e, n = {}) {
  const s = n.minScore ?? 3, i = n.limit ?? 3, r = new Set(t.split("-").filter(Boolean));
  return [...e].map((o) => ({ k: o, score: o.split("-").filter((a) => r.has(a)).length })).filter((o) => o.score >= s).sort((o, a) => a.score - o.score).slice(0, i).map((o) => o.k);
}
function Ic(t, e) {
  if (e.consumed.size === 0)
    return [];
  const n = [];
  for (const s of Lc(t, e.prefix))
    e.consumed.has(s) || n.push({ name: s, suggestions: Tc(s, e.consumed, { minScore: e.minScore }) });
  return n;
}
const Zs = /* @__PURE__ */ new Map();
function Ac(t, e) {
  let n = Zs.get(t);
  n || Zs.set(t, n = /* @__PURE__ */ new Map());
  const s = typeof e == "string" ? [e] : e;
  if (s.length === 1) {
    const r = s[0];
    let o = n.get(r);
    return o || n.set(r, o = Qs(r, t)), o;
  }
  const i = /* @__PURE__ */ new Set();
  for (const r of s) {
    let o = n.get(r);
    o || n.set(r, o = Qs(r, t));
    for (const a of o)
      i.add(a);
  }
  return i;
}
function F() {
  return N(H("custom-styles"), () => ({ listeners: /* @__PURE__ */ new Map() }));
}
const Oc = "shouldHoistImports";
function Vr() {
  _e(Oc, {
    get: () => F().shouldHoistImports,
    set: (t) => {
      if (t != null && typeof t != "boolean") {
        x(void 0, "UI", "THEME").warn("window.components.shouldHoistImports must be a boolean or null; keeping previous value", t);
        return;
      }
      F().shouldHoistImports = t ?? void 0;
      for (const e of F().listeners.keys())
        ct(e);
    }
  });
}
const Hr = () => N(H("custom-styles-imports"), () => /* @__PURE__ */ new WeakMap()), Rc = /^@import\s+(?:url\(\s*(['"]?)([^'")\s]+)\1\s*\)|(['"])([^'"]+)\3)([^;]*);/i, $c = /^@(?:charset\s+"[^"]*"|layer\s+[\w\s,.-]+);/i;
function Mc(t, e) {
  const n = /* @__PURE__ */ new Map();
  let s = t.replace(/\/\*[\s\S]*?\*\//g, " ");
  for (; ; ) {
    s = s.trimStart();
    const i = $c.exec(s);
    if (i) {
      s = s.slice(i[0].length);
      continue;
    }
    const r = Rc.exec(s);
    if (!r)
      break;
    s = s.slice(r[0].length);
    const o = r[2] ?? r[4];
    if (!o)
      continue;
    let a;
    try {
      a = new URL(o, e.baseURI).href;
    } catch {
      continue;
    }
    const l = (r[5] ?? "").trim().replace(/\s+/g, " "), c = `@import url(${JSON.stringify(a)})${l ? ` ${l}` : ""};`;
    n.set(c, { href: a, conditions: l, statement: c });
  }
  return [...n.values()];
}
function Nc(t, e) {
  const n = Hr();
  let s = n.get(t);
  s || n.set(t, s = /* @__PURE__ */ new Map());
  const i = s.get(e.statement);
  if (i) {
    i.count++;
    return;
  }
  let r;
  if (e.conditions) {
    const o = t.createElement("style");
    o.textContent = e.statement, r = o;
  } else {
    if ([...t.querySelectorAll('link[rel~="stylesheet"]')].some((l) => l.href === e.href && !l.hasAttribute("data-km-custom-styles")))
      return;
    const a = t.createElement("link");
    a.rel = "stylesheet", a.href = e.href, r = a;
  }
  r.setAttribute("data-km-custom-styles", ""), t.head.append(r), s.set(e.statement, { element: r, count: 1 });
}
function Pc(t, e) {
  const n = Hr().get(t), s = n?.get(e);
  s && (--s.count > 0 || (s.element.remove(), n.delete(e)));
}
function Ur(t) {
  if (typeof window > "u")
    return;
  const e = t.localName, { css: n, callback: s } = Gr(e);
  if (!n && !s)
    return;
  const i = F();
  i.hosts?.has(t) || i.warnedTags?.has(e) || ((i.warnedTags ??= /* @__PURE__ */ new Set()).add(e), x(t, "UI", "THEME").warn(`window.components['${e}'].customStyles / getCustomStylesCallback is set, but <${e}> doesn't apply page-wide custom CSS (it doesn't use createCustomStyles()) — the value has no effect`));
}
function ei(t) {
  if (F().listeners.get(t)?.size)
    return;
  const n = window.components?.[t]?.getInstances?.()[0];
  n && Ur(n);
}
function ct(t) {
  Wr(F().listeners.get(t));
}
function ti(t) {
  Wr(F().dependents?.get(t));
}
function Wr(t) {
  if (t)
    for (const e of [...t]) {
      const n = e.deref();
      if (!n) {
        t.delete(e);
        continue;
      }
      n.refresh();
    }
}
const xn = "customStyles", En = "getCustomStylesCallback", _n = "shouldHoistImports";
function ni(t, e) {
  const n = {}, s = `window.components['${e}']`, i = (d) => {
    const h = Object.getOwnPropertyDescriptor(t, d);
    return h ? { had: !0, value: h.get ? h.get.call(t) : h.value } : { had: !1, value: void 0 };
  }, r = i(xn), o = i(En), a = i(_n), l = (d) => {
    if (d != null && typeof d != "string") {
      x(void 0, "UI", "THEME").warn(`${s}.customStyles must be a CSS string or null; keeping previous value`, d);
      return;
    }
    n.css = d || void 0, ct(e), ei(e);
  }, c = (d) => {
    if (d != null && typeof d != "function") {
      x(void 0, "UI", "THEME").warn(`${s}.getCustomStylesCallback must be a function or null; keeping previous value`, d);
      return;
    }
    n.callback = d ?? void 0, ct(e), ei(e);
  }, u = (d) => {
    if (d != null && typeof d != "boolean") {
      x(void 0, "UI", "THEME").warn(`${s}.shouldHoistImports must be a boolean or null; keeping previous value`, d);
      return;
    }
    n.shouldHoistImports = d ?? void 0, ct(e);
  };
  Object.defineProperty(t, xn, { enumerable: !0, configurable: !0, get: () => n.css, set: l }), Object.defineProperty(t, _n, { enumerable: !0, configurable: !0, get: () => n.shouldHoistImports, set: u }), Object.defineProperty(t, En, { enumerable: !0, configurable: !0, get: () => n.callback, set: c }), r.had && l(r.value), o.had && c(o.value), a.had && u(a.value), Vr();
}
function Gr(t) {
  if (typeof window > "u")
    return {};
  const e = window.components?.[t];
  if (!e || typeof e != "object")
    return {};
  const n = e[xn], s = e[En];
  return {
    css: typeof n == "string" ? n : null,
    callback: typeof s == "function" ? s : null
  };
}
function Dc(t, e) {
  if (typeof window > "u")
    return !1;
  const n = window.components?.[t], s = n && typeof n == "object" ? n[_n] : void 0;
  if (typeof s == "boolean")
    return s;
  const i = F().shouldHoistImports;
  return typeof i == "boolean" ? i : e;
}
function Kc(t, e, n) {
  const s = t.localName, i = n.cssClass ?? "custom-styles", r = n.position ?? "last";
  let o = Ze(e, { position: r, cssClass: `${i}--page` }), a = Ze(e, { position: r, cssClass: i }), l = n.getOwner ? Ze(e, { position: r, cssClass: `${i}--owner-page` }) : null, c = n.getOwner ? Ze(e, { position: r, cssClass: `${i}--owner` }) : null, u = null, d = !1;
  const h = { page: null, instance: null, isRemoved: !1 }, g = n.shouldShareLayers ?? !0;
  Vr();
  const m = typeof ShadowRoot < "u" && e instanceof ShadowRoot ? e.ownerDocument : null;
  let k = !1, b = [];
  const v = (w) => {
    if (!m?.head)
      return;
    (k || !Dc(s, n.shouldHoistImports !== !1)) && (w = []);
    const T = [...new Map(w.flatMap((D) => D ? Mc(D, m) : []).map((D) => [D.statement, D])).values()], M = T.map((D) => D.statement);
    for (const D of T)
      b.includes(D.statement) || Nc(m, D);
    for (const D of b)
      M.includes(D) || Pc(m, D);
    b = M;
  }, E = (w, T) => {
    if (typeof w.callback == "function")
      try {
        return w.callback(n.getContext()) || null;
      } catch (M) {
        const D = T === "page" ? `window.components['${s}'].getCustomStylesCallback` : "getCustomStylesCallback";
        return x(t, "UI", "THEME").warn(`${D} threw; that layer stays empty`, M), null;
      }
    return w.css || null;
  }, $ = () => {
    const w = [o, l, c, a].map((T) => T?.element).filter((T) => !!T);
    for (let T = w.length - 2; T >= 0; T--) {
      const M = w[T], D = w[T + 1];
      M.compareDocumentPosition(D) & Node.DOCUMENT_POSITION_PRECEDING && D.before(M);
    }
  }, J = (w) => {
    if (w === u || (u && F().dependents?.get(u)?.delete(V), u = w, !w))
      return;
    const T = F().dependents ??= /* @__PURE__ */ new WeakMap();
    let M = T.get(w);
    M || T.set(w, M = /* @__PURE__ */ new Set()), M.add(V);
  }, C = () => {
    if (!n.getOwner)
      return { page: null, instance: null };
    let w = null;
    try {
      w = n.getOwner();
    } catch (M) {
      x(t, "UI", "THEME").warn("getOwner threw; no owner custom styles applied", M);
    }
    (!w || typeof w != "object" || w === t) && (w = null), J(w);
    const T = w ? F().layers?.get(w) : void 0;
    return !T || T.isRemoved ? { page: null, instance: null } : { page: T.page, instance: T.instance };
  }, _ = (w, T) => {
    const M = n.lintCssVars;
    if (!M)
      return;
    const D = Ac(M.prefix, M.componentCss);
    if (D.size === 0)
      return;
    const bs = Ic(w, { prefix: M.prefix, consumed: D });
    if (!bs.length)
      return;
    const vs = F().warnedVars ??= /* @__PURE__ */ new WeakMap();
    let Qe = vs.get(t);
    Qe || vs.set(t, Qe = /* @__PURE__ */ new Set());
    const Jo = T === "page" ? `window.components['${s}'].customStyles / getCustomStylesCallback` : "custom-styles / getCustomStylesCallback";
    for (const { name: Wt, suggestions: ys } of bs)
      Qe.has(Wt) || (Qe.add(Wt), x(t, "UI", "THEME").warn(`custom CSS (${Jo}) sets "${Wt}", which no <${s}> style reads — it has no effect.` + (ys.length ? ` Did you mean ${ys.map((Xo) => `"${Xo}"`).join(", ")}?` : "") + " (If it's for your own custom-rendered content, ignore this.)"));
  }, P = {
    refresh() {
      if (!(!o || !a || d)) {
        d = !0;
        try {
          const w = E(Gr(s), "page"), T = E(n.getInstanceStyles(), "instance"), M = C();
          o.set(w), l?.set(M.page), c?.set(M.instance), a.set(T), $(), v([w, M.page, M.instance, T]), h.page = w, h.instance = T, h.isRemoved = k, w && n.appliedCallback?.(w, "page"), T && n.appliedCallback?.(T, "instance"), w && _(w, "page"), T && _(T, "instance"), g && ti(t);
        } finally {
          d = !1;
        }
      }
    },
    destroy() {
      if (o) {
        je(), v([]);
        for (const w of [o, l, c, a])
          w?.destroy();
        o = a = l = c = null, F().listeners.get(s)?.delete(V), J(null), g || F().dependents?.get(t)?.delete(V), g && F().layers?.get(t) === h && (F().layers.delete(t), ti(t));
      }
    }
  };
  (F().hosts ??= /* @__PURE__ */ new WeakSet()).add(t), g && (F().layers ??= /* @__PURE__ */ new WeakMap()).set(t, h);
  const je = xc(t, {
    onRemoved() {
      k = !0, P.refresh();
    },
    onReturned() {
      k = !1, P.refresh();
    }
  }), V = new WeakRef(P), Y = F().listeners;
  if (Y.has(s) || Y.set(s, /* @__PURE__ */ new Set()), Y.get(s).add(V), !g) {
    const w = F().dependents ??= /* @__PURE__ */ new WeakMap();
    let T = w.get(t);
    T || w.set(t, T = /* @__PURE__ */ new Set()), T.add(V);
  }
  return P.refresh(), P;
}
function Fc(t) {
  if (!t)
    return !1;
  const e = t.ownerDocument?.defaultView, n = t.isConnected && e ? e.getComputedStyle(t).direction : "";
  return n === "rtl" || n === "ltr" ? n === "rtl" : ic(t, "[dir]")?.getAttribute("dir")?.toLowerCase() === "rtl";
}
const jc = H("locale");
function se() {
  return N(jc, () => ({ locale: void 0, security: void 0, revision: 0, listeners: /* @__PURE__ */ new Set() }));
}
const Sn = (t) => typeof t == "object" && t !== null && !Array.isArray(t) && (Object.getPrototypeOf(t) === Object.prototype || Object.getPrototypeOf(t) === null);
function zc(t) {
  const e = { ...t };
  if (Sn(t.labels)) {
    const n = {};
    let s = !1;
    for (const [i, r] of Object.entries(t.labels))
      typeof r == "string" ? n[i] = r : Sn(r) && (s = !0);
    s && x(null, "INIT", "ELEMENT").warn("window.components.locale.labels is ONE flat dictionary ('web-grid.buttons.add': '…') — nested per-tag objects are ignored"), e.labels = Object.freeze(n);
  } else t.labels !== void 0 && (x(null, "INIT", "ELEMENT").warn("window.components.locale.labels must be a flat object ('web-grid.buttons.add': '…') — ignored"), delete e.labels);
  return e.translateCallback !== void 0 && typeof e.translateCallback != "function" && (x(null, "INIT", "ELEMENT").warn("window.components.locale.translateCallback must be a function — ignored"), delete e.translateCallback), e.parseNumberCallback !== void 0 && typeof e.parseNumberCallback != "function" && (x(null, "INIT", "ELEMENT").warn("window.components.locale.parseNumberCallback must be a function — ignored"), delete e.parseNumberCallback), "formatLabelCallback" in e && (x(null, "INIT", "ELEMENT").warn("window.components.locale.formatLabelCallback is now translateCallback — ignored"), delete e.formatLabelCallback), Object.freeze(e);
}
function Yr() {
  const t = se();
  t.revision++, Pt(t.listeners, void 0, { message: "locale listener threw" });
}
function si(t, e) {
  return (n) => {
    const s = se();
    if (n != null && !Sn(n)) {
      x(null, "INIT", "ELEMENT").warn(`window.components.${t} must be an object (or null) — ignored`, n);
      return;
    }
    s[t] = n == null ? void 0 : e(n), Yr();
  };
}
function Bc() {
  const t = se();
  t.isLanguageWatched || typeof window > "u" || typeof window.addEventListener != "function" || (t.isLanguageWatched = !0, window.addEventListener("languagechange", Yr));
}
function Ft() {
  _e("locale", { get: () => se().locale, set: si("locale", zc) }), _e("security", { get: () => se().security, set: si("security", (t) => Object.freeze({ ...t })) }), Bc();
}
function jt() {
  return Ft(), se().locale;
}
function Vc() {
  return Ft(), se().security;
}
function ii() {
  return se().revision;
}
function Hc(t) {
  Ft();
  const { listeners: e } = se(), n = () => t();
  return e.add(n), () => e.delete(n);
}
function R(t) {
  return String(t ?? "").replace(/[&<>"']/g, (e) => Uc[e]);
}
const Uc = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }, ls = (t) => typeof t == "object" && t !== null && !Array.isArray(t) && (Object.getPrototypeOf(t) === Object.prototype || Object.getPrototypeOf(t) === null);
function Wc(t) {
  return ls(t) && Object.values(t).every((e) => typeof e == "string");
}
const Gc = Object.freeze([
  "add",
  "bell",
  "caret-down",
  "caret-up",
  "check",
  "chevron",
  "clear",
  "close",
  "collapse",
  "copy",
  "danger",
  "delete",
  "download",
  "edit",
  "ellipsis",
  "expand",
  "external-link",
  "filter",
  "indeterminate",
  "info",
  "link",
  "refresh",
  "remove",
  "save",
  "search",
  "settings",
  "success",
  "user",
  "warning"
]), Yc = new Set(Gc), qc = /^[A-Za-z][A-Za-z0-9_-]*(?:\s+[A-Za-z][A-Za-z0-9_-]*)*$/, Jc = "@keenmate/web-components-core:icon";
function ri(t) {
  t.revision = (t.revision ?? 0) + 1, Pt(t.listeners, void 0, { message: "icon hook listener threw" });
}
function Xc(t) {
  if (t == null)
    return;
  if (!ls(t)) {
    x(null, "INIT", "ELEMENT").warn("window.components.icons must be a flat object ('web-grid.rowDelete': 'fa-solid fa-trash') — ignored");
    return;
  }
  const e = {};
  let n = !1;
  for (const [s, i] of Object.entries(t))
    typeof i == "string" ? e[s] = i : n = !0;
  return n && x(null, "INIT", "ELEMENT").warn("window.components.icons is ONE flat dictionary of strings ('web-grid.rowDelete': '…') — other values are ignored"), Object.freeze(e);
}
function Je() {
  const t = N(Jc, () => ({ callback: void 0 }));
  return t.revision ??= 0, t.listeners ??= /* @__PURE__ */ new Set(), (!t.get || !t.set) && (t.get = () => t.callback, t.set = (e) => {
    const n = typeof e == "function" ? e : void 0;
    n !== t.callback && (t.callback = n, ri(t));
  }), (!t.getIcons || !t.setIcons) && (t.getIcons = () => t.icons, t.setIcons = (e) => {
    const n = Xc(e);
    n === void 0 && t.icons === void 0 || (t.icons = n, ri(t));
  }), t;
}
function zt() {
  const t = Je();
  if (typeof window < "u") {
    const e = window.components ??= {}, n = Object.getOwnPropertyDescriptor(e, "renderIconCallback");
    n?.get && n.set !== t.set && n.configurable && delete e.renderIconCallback;
  }
  _e("renderIconCallback", { get: t.get, set: t.set }), _e("icons", { get: t.getIcons, set: t.setIcons });
}
function oi() {
  return Je().revision;
}
function Qc(t) {
  zt();
  const { listeners: e } = Je(), n = () => t();
  return e.add(n), () => e.delete(n);
}
function Zc() {
  zt();
  const t = typeof window < "u" ? window.components?.renderIconCallback : Je().callback;
  return typeof t == "function" ? t : void 0;
}
function el() {
  return zt(), Je().icons;
}
function nt(t, e) {
  if (!t || !Object.prototype.hasOwnProperty.call(t, e))
    return;
  const n = t[e];
  return typeof n == "string" ? n : void 0;
}
function qr(t, e = {}) {
  return t == null ? "" : Jr(String(t).trim(), e, /* @__PURE__ */ new Set());
}
const tl = 16;
function Jr(t, e, n) {
  if (!t)
    return "";
  if (t.startsWith("<"))
    return t;
  const s = e.prefix ?? "";
  n.add(t);
  const i = e.host ?? null, r = e.component ?? i?.localName ?? "", o = (m) => {
    if (m === void 0)
      return;
    const k = m.trim();
    if (!(n.has(k) || n.size >= tl))
      return Jr(k, e, n);
  }, a = "icons" in e ? e.icons : i?.icons, l = o(nt(ls(a) ? a : null, t));
  if (l !== void 0)
    return l;
  const c = el(), u = o((r ? nt(c, `${r}.${t}`) : void 0) ?? nt(c, t));
  if (u !== void 0)
    return u;
  if (Yc.has(t))
    return `<span class="km-icon${s ? ` ${s}__icon ${s}__icon--${t}` : ""}" style="--_km-icon: var(--_km-icon-${t})" aria-hidden="true"></span>`;
  const h = [
    ["renderIconCallback" in e ? e.renderIconCallback : i?.renderIconCallback, "renderIconCallback"],
    [Zc(), "window.components.renderIconCallback"]
  ];
  for (const [m, k] of h) {
    if (typeof m != "function")
      continue;
    const b = { ...e.context, component: r, element: i, prefix: s }, v = G(() => m(t, b), {
      source: i,
      message: `${k} threw for "${t}" — the next rule decides`
    });
    if (v.isOk && typeof v.value == "string")
      return v.value;
  }
  const g = o(nt(e.defaults, t));
  return g !== void 0 ? g : qc.test(t) ? `<i class="${s ? `${s}__icon ` : ""}${t.split(/\s+/).join(" ")}" aria-hidden="true"></i>` : R(t);
}
const nl = `
@layer component {
.km-icon {
  display: inline-block;
  flex: none;
  inline-size: 1em;
  block-size: 1em;
  vertical-align: -0.125em;
  background-color: currentColor;
  -webkit-mask: var(--_km-icon) center / contain no-repeat;
  mask: var(--_km-icon) center / contain no-repeat;
  /* The built-in glyphs: the page's --base-icon-<name> when set, else the base-css-variables default
     (byte-identical to the contract, checked by check:contract) — a built-in name draws without the package. */
  --_km-icon-add: var(--base-icon-add, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5 12h14%22/%3E%3Cpath d=%22M12 5v14%22/%3E%3C/svg%3E"));
  --_km-icon-bell: var(--base-icon-bell, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M10.268 21a2 2 0 0 0 3.464 0%22/%3E%3Cpath d=%22M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326%22/%3E%3C/svg%3E"));
  --_km-icon-caret-down: var(--base-icon-caret-down, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22%3E%3Cpath fill=%22%23000%22 d=%22M12 15 6 9h12z%22/%3E%3C/svg%3E"));
  --_km-icon-caret-up: var(--base-icon-caret-up, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22%3E%3Cpath fill=%22%23000%22 d=%22M12 9 6 15h12z%22/%3E%3C/svg%3E"));
  --_km-icon-check: var(--base-icon-check, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M20 6 9 17l-5-5%22/%3E%3C/svg%3E"));
  --_km-icon-chevron: var(--base-icon-chevron, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m9 18 6-6-6-6%22/%3E%3C/svg%3E"));
  --_km-icon-clear: var(--base-icon-clear, var(--base-icon-close, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M18 6 6 18%22/%3E%3Cpath d=%22m6 6 12 12%22/%3E%3C/svg%3E")));
  --_km-icon-close: var(--base-icon-close, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M18 6 6 18%22/%3E%3Cpath d=%22m6 6 12 12%22/%3E%3C/svg%3E"));
  --_km-icon-collapse: var(--base-icon-collapse, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5 12h14%22/%3E%3C/svg%3E"));
  --_km-icon-copy: var(--base-icon-copy, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Crect width=%2214%22 height=%2214%22 x=%228%22 y=%228%22 rx=%222%22 ry=%222%22/%3E%3Cpath d=%22M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2%22/%3E%3C/svg%3E"));
  --_km-icon-danger: var(--base-icon-danger, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%2210%22/%3E%3Cpath d=%22m15 9-6 6%22/%3E%3Cpath d=%22m9 9 6 6%22/%3E%3C/svg%3E"));
  --_km-icon-delete: var(--base-icon-delete, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 6h18%22/%3E%3Cpath d=%22M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2%22/%3E%3Cpath d=%22M10 11v6%22/%3E%3Cpath d=%22M14 11v6%22/%3E%3C/svg%3E"));
  --_km-icon-download: var(--base-icon-download, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M12 15V3%22/%3E%3Cpath d=%22M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4%22/%3E%3Cpath d=%22m7 10 5 5 5-5%22/%3E%3C/svg%3E"));
  --_km-icon-edit: var(--base-icon-edit, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z%22/%3E%3C/svg%3E"));
  --_km-icon-ellipsis: var(--base-icon-ellipsis, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%221%22/%3E%3Ccircle cx=%2219%22 cy=%2212%22 r=%221%22/%3E%3Ccircle cx=%225%22 cy=%2212%22 r=%221%22/%3E%3C/svg%3E"));
  --_km-icon-expand: var(--base-icon-expand, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5 12h14%22/%3E%3Cpath d=%22M12 5v14%22/%3E%3C/svg%3E"));
  --_km-icon-external-link: var(--base-icon-external-link, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M15 3h6v6%22/%3E%3Cpath d=%22M10 14 21 3%22/%3E%3Cpath d=%22M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6%22/%3E%3C/svg%3E"));
  --_km-icon-filter: var(--base-icon-filter, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpolygon points=%2222 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3%22/%3E%3C/svg%3E"));
  --_km-icon-indeterminate: var(--base-icon-indeterminate, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5 12h14%22/%3E%3C/svg%3E"));
  --_km-icon-info: var(--base-icon-info, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%2210%22/%3E%3Cpath d=%22M12 16v-4%22/%3E%3Cpath d=%22M12 8h.01%22/%3E%3C/svg%3E"));
  --_km-icon-link: var(--base-icon-link, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71%22/%3E%3Cpath d=%22M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71%22/%3E%3C/svg%3E"));
  --_km-icon-refresh: var(--base-icon-refresh, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8%22/%3E%3Cpath d=%22M21 3v5h-5%22/%3E%3Cpath d=%22M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16%22/%3E%3Cpath d=%22M3 21v-5h5%22/%3E%3C/svg%3E"));
  --_km-icon-remove: var(--base-icon-remove, var(--base-icon-close, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M18 6 6 18%22/%3E%3Cpath d=%22m6 6 12 12%22/%3E%3C/svg%3E")));
  --_km-icon-save: var(--base-icon-save, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z%22/%3E%3Cpath d=%22M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7%22/%3E%3Cpath d=%22M7 3v4a1 1 0 0 0 1 1h7%22/%3E%3C/svg%3E"));
  --_km-icon-search: var(--base-icon-search, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Ccircle cx=%2211%22 cy=%2211%22 r=%228%22/%3E%3Cpath d=%22m21 21-4.3-4.3%22/%3E%3C/svg%3E"));
  --_km-icon-settings: var(--base-icon-settings, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915%22/%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%223%22/%3E%3C/svg%3E"));
  --_km-icon-success: var(--base-icon-success, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%2210%22/%3E%3Cpath d=%22m16 9-5.5 5.5L8 12%22/%3E%3C/svg%3E"));
  --_km-icon-user: var(--base-icon-user, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2%22/%3E%3Ccircle cx=%2212%22 cy=%227%22 r=%224%22/%3E%3C/svg%3E"));
  --_km-icon-warning: var(--base-icon-warning, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3%22/%3E%3Cpath d=%22M12 9v4%22/%3E%3Cpath d=%22M12 17h.01%22/%3E%3C/svg%3E"));
}
@media (forced-colors: active) {
  .km-icon { background-color: CanvasText; forced-color-adjust: none; }
}
}
`;
function sl(t) {
  return t.split(/[-_]/).filter(Boolean).map((e) => e[0].toUpperCase() + e.slice(1)).join("");
}
function il(t) {
  return `on${sl(t)}`;
}
function rl(t) {
  return t ? t.map((e) => {
    const n = typeof e == "string" ? { name: e } : e, s = n.property === !1 ? null : n.property ?? il(n.name);
    return { name: n.name, property: s, bubbles: n.bubbles, composed: n.composed, cancelable: n.cancelable };
  }) : [];
}
const ol = [
  { name: "ready", property: "onReady", bubbles: void 0, composed: void 0, cancelable: void 0 },
  { name: "input-rejected", property: "onInputRejected", bubbles: void 0, composed: void 0, cancelable: void 0 }
];
function al(t) {
  const e = ol.filter((n) => !t.some((s) => s.name === n.name));
  return e.length ? [...t, ...e.map((n) => ({ ...n }))] : t;
}
const ai = ["breakpoint", "container", "device"];
function cl(...t) {
  return t.some((e) => !!e && typeof e == "object" && e.container != null);
}
const ll = /* @__PURE__ */ new Set(["responsive", "responsiveCallback", "shouldDefer"]), Oe = "responsive", ul = "@keenmate/web-components-core:responsive", Ct = "responsive", xt = "responsiveCallback";
function Bt() {
  return N(ul, () => ({ map: void 0, callback: void 0, listeners: /* @__PURE__ */ new Set() }));
}
function Ke(t) {
  return typeof t == "object" && t !== null && !Array.isArray(t);
}
function Xr(t) {
  for (const e of [...Bt().listeners])
    try {
      e(t);
    } catch (n) {
      x(void 0, "INIT", "ELEMENT").error("responsive refresh threw", n);
    }
}
function dl(t) {
  const e = Bt().listeners;
  return e.add(t), () => e.delete(t);
}
function Qr(t, e, n, s, i) {
  const r = (u) => {
    const d = Object.getOwnPropertyDescriptor(t, u);
    return d ? { had: !0, value: d.get ? d.get.call(t) : d.value } : { had: !1, value: void 0 };
  }, o = r(Ct), a = r(xt), l = (u) => {
    if (!eo(u)) {
      x(void 0, "INIT", "ELEMENT").warn(`${s}.responsive must be ${Tn}; keeping previous value`, u);
      return;
    }
    n.setMap(u ?? void 0), i();
  }, c = (u) => {
    if (!to(u)) {
      x(void 0, "INIT", "ELEMENT").warn(`${s}.responsiveCallback must be ${In}; keeping previous value`, u);
      return;
    }
    n.setCallback(u ?? void 0), i();
  };
  Object.defineProperty(t, Ct, { enumerable: e, configurable: !0, get: n.getMap, set: l }), Object.defineProperty(t, xt, { enumerable: e, configurable: !0, get: n.getCallback, set: c }), o.had && o.value !== n.getMap() && l(o.value), a.had && a.value !== n.getCallback() && c(a.value);
}
function Zr() {
  if (typeof window > "u")
    return;
  const t = window.components ??= {};
  if (Object.getOwnPropertyDescriptor(t, Ct)?.get && Object.getOwnPropertyDescriptor(t, xt)?.get)
    return;
  const n = Bt();
  Qr(t, !1, {
    getMap: () => n.map,
    setMap: (s) => n.map = s,
    getCallback: () => n.callback,
    setCallback: (s) => n.callback = s
  }, "window.components", () => Xr());
}
function ci(t, e) {
  let n, s;
  Qr(t, !0, {
    getMap: () => n,
    setMap: (i) => n = i,
    getCallback: () => s,
    setCallback: (i) => s = i
  }, `window.components['${e}']`, () => Xr(e));
}
function Zt(t) {
  if (typeof window > "u") {
    const r = Bt();
    return { globalMap: r.map, globalCallback: r.callback };
  }
  Zr();
  const e = window.components, n = e?.[t], s = (r, o) => o(r) ? r : void 0, i = (r) => typeof r == "function";
  return {
    globalMap: s(e?.[Ct], Ke),
    globalCallback: s(e?.[xt], i),
    tagMap: n && typeof n == "object" ? s(n.responsive, Ke) : void 0,
    tagCallback: n && typeof n == "object" ? s(n.responsiveCallback, i) : void 0
  };
}
function fl(t) {
  return !!(t.globalMap || t.globalCallback || t.tagMap || t.tagCallback);
}
function Ln(t, e) {
  if (Object.is(t, e))
    return !0;
  if (typeof t != "object" || typeof e != "object" || t === null || e === null || Array.isArray(t) !== Array.isArray(e))
    return !1;
  if (Array.isArray(t)) {
    const a = e;
    return t.length === a.length && t.every((l, c) => Ln(l, a[c]));
  }
  const n = Object.getPrototypeOf(t), s = Object.getPrototypeOf(e), i = (a) => a === Object.prototype || a === null;
  if (!i(n) || !i(s))
    return !1;
  const r = Object.keys(t), o = Object.keys(e);
  return r.length !== o.length ? !1 : r.every((a) => Object.prototype.hasOwnProperty.call(e, a) && Ln(t[a], e[a]));
}
const Tn = "an object { device?, breakpoint?, container? }, or null", In = "a function, or null";
function eo(t) {
  return t == null || Ke(t);
}
function to(t) {
  return t == null || typeof t == "function";
}
function lt(t, e, n, s, i = !1) {
  if (e === null)
    return !0;
  if (e === void 0)
    return !1;
  if (!Ke(e))
    return t.warn(`${n} returned a non-object; ignored`, e), !1;
  for (const [r, o] of Object.entries(e)) {
    if (o === void 0)
      continue;
    if (ll.has(r)) {
      t.warn(`${n}: reserved key "${r}" skipped`);
      continue;
    }
    const a = t.getInput(r);
    if (!a) {
      i || t.warn(`${n}: unknown key "${r}" skipped`);
      continue;
    }
    const l = ht(a, o);
    if (!l) {
      t.warn(`${n}: invalid value for "${r}" skipped`, o);
      continue;
    }
    if (a.attribute === "disabled" && t.isFormAssociated) {
      t.warn(`${n}: "${r}" can't be set by a responsive rule (disabling must reflect to the attribute); skipped`);
      continue;
    }
    s[r] = l.value, a.getBatchValuesCallback && hl(t, a, l.value, e, n, s);
  }
  return !1;
}
function hl(t, e, n, s, i, r) {
  let o;
  try {
    o = e.getBatchValuesCallback(n, t.base);
  } catch (a) {
    t.warn(`${i}: getBatchValuesCallback of "${e.configKey}" threw; no other inputs set`, a);
    return;
  }
  if (o)
    for (const [a, l] of Object.entries(o)) {
      if (a === e.configKey || s[a] !== void 0)
        continue;
      const c = t.getInput(a), u = c ? ht(c, l) : null;
      u && (r[a] = u.value);
    }
}
function en(t, e, n, s, i, r = !1) {
  const o = Object.keys(e).filter((l) => !ai.includes(l));
  o.length > 0 && t.warn(`${s}: unknown top-level key(s) ${o.map((l) => `"${l}"`).join(", ")} ignored — a responsive map is { device?: { <deviceClass>: {…} }, breakpoint?: { <breakpoint>: {…} }, container?: { narrow | medium | wide: {…} } }`);
  let a = !1;
  for (const l of ai) {
    const c = n[l], u = e[l];
    if (u != null) {
      if (!Ke(u)) {
        t.warn(`${s}.${l} must be an object; ignored`, u);
        continue;
      }
      lt(t, u[c], `${s}.${l}.${c}`, i, r) && (a = !0);
    }
  }
  return a;
}
var Z;
const pl = { getAttribute: () => null, hasAttribute: () => !1 };
function gl(t, e) {
  if (Object.is(t, e))
    return !0;
  if (typeof t != "object" || typeof e != "object" || t === null || e === null)
    return !1;
  try {
    return JSON.stringify(t) === JSON.stringify(e);
  } catch {
    return !1;
  }
}
function tn(t) {
  if (typeof t == "function")
    return "a function";
  try {
    return JSON.stringify(t) ?? String(t);
  } catch {
    return String(t);
  }
}
const ml = ia({
  validate: (t) => t === null || Ke(t)
}), bl = /* @__PURE__ */ new Set(["checkbox", "combobox", "gridcell", "listbox", "radiogroup", "searchbox", "spinbutton", "textbox", "tree", "treegrid"]);
function vl(t) {
  const e = t.getAttribute("role");
  return e ? bl.has(e) : t.localName === "input" || t.localName === "select" || t.localName === "textarea";
}
function yl(t) {
  const e = Object.getPrototypeOf(t);
  return e !== Object.prototype && e !== null ? t : Object.create(e, Object.getOwnPropertyDescriptors(t));
}
const kl = /^(click|dblclick|auxclick|contextmenu|focus|blur|focusin|focusout|keydown|keyup|keypress|beforeinput|input|copy|cut|paste|drop|wheel|(pointer|mouse|touch|drag|composition)[a-z]*)$/, wl = typeof HTMLElement < "u" ? HTMLElement : class {
};
function Cl(t, e) {
  for (let n = Object.getPrototypeOf(t); n && n !== us.prototype; n = Object.getPrototypeOf(n)) {
    const s = Object.getOwnPropertyDescriptor(n, e);
    if (s) {
      if (s.get || s.set)
        return "getter/setter";
      if (typeof s.value == "function")
        return "method";
    }
  }
}
const li = /* @__PURE__ */ new WeakSet(), xl = /* @__PURE__ */ new Set(), oe = "defer", nn = "ready", El = "ready", _l = "input-rejected", ut = [
  { property: "themeSource", attribute: pe, isAttributeRouted: !0 },
  // SPEC §12.10
  { property: "shouldDefer", attribute: oe },
  // SPEC §6.3
  { property: "responsive", attribute: Oe },
  // SPEC §6.7
  { property: "responsiveCallback" },
  // SPEC §6.7
  { property: "motion", attribute: Q, isAttributeRouted: !0 }
  // SPEC §12.16
], Sl = /* @__PURE__ */ new Set(["update", "reinit", "none"]), ui = new Map(ut.flatMap(({ property: t, attribute: e }) => [
  [t, t],
  ...e ? [[e, t]] : []
]));
class us extends wl {
  /** The opt-in input table. Subclasses set this to enable attribute/property reactivity. */
  static inputs;
  /**
   * The opt-in event table (SPEC §12.5). Each entry (a bare name, or an
   * {@link EventDef} for overrides) declares an outward notification that
   * {@link emit} can fire and installs a managed `on<Name>` handler property.
   */
  static events;
  /**
   * Mirror the shared theme context onto the host as `data-context-theme`
   * (SPEC §12.10). On by default; a subclass that doesn't theme by color scheme
   * sets `static hasThemeContext = false` to skip the subscription entirely.
   */
  static hasThemeContext = !0;
  static get observedAttributes() {
    const e = (this.inputs ?? []).filter((s) => s.attribute).map((s) => s.attribute), n = ut.flatMap((s) => s.attribute ? [s.attribute] : []);
    for (const s of ["dir", ...n])
      e.includes(s) || e.push(s);
    return e;
  }
  /** The EFFECTIVE config — {@link #base} with the responsive overrides applied (SPEC §6.7). */
  #e = {};
  /** The BASE config: defaults + attributes + properties + batch values, no responsive override. */
  #s = {};
  /**
   * configKeys set explicitly on this instance — attribute present or property
   * assigned (persistent, unlike the per-batch {@link #explicitKeys}). Removing the
   * attribute clears it. An explicit key beats the page responsive rules.
   */
  #a = /* @__PURE__ */ new Set();
  /** The instance responsive map (`el.responsive` / the `responsive` attribute). */
  #r;
  /** The instance responsive callback (`el.responsiveCallback`). */
  #o;
  /** Validated keys the instance rules (map → callback) returned at the last evaluation. */
  #c = {};
  /** Validated keys the page rules (global → per-tag) returned at the last evaluation. */
  #u = {};
  /** An instance rule returned `null` — the page rules are ignored. */
  #w = !1;
  /** Unsubscribe from page-rule change notifications; set while connected. */
  #C;
  /** Unsubscribe from the environment for the rules; set while connected AND some rule layer is set. */
  #h;
  /**
   * Unsubscribe from the CONTINUOUS viewport channel; set while connected AND some
   * callback layer applies (a callback may read `env.viewportWidth`; maps can't).
   */
  #t;
  /** Own-width watch for the `container` axis; set only while connected AND a rule may use the width. */
  #x;
  /** The last own border-box width seen (NaN = not measured yet). */
  #b = Number.NaN;
  /** The container bucket the rules were last evaluated with. */
  #p;
  /** Responsive warnings already logged (each once per element). */
  #I;
  #v = /* @__PURE__ */ new Map();
  #y = /* @__PURE__ */ new Map();
  #H = xl;
  #se = /* @__PURE__ */ new Map();
  /** The `on<Name>` twin currently assigned per event, keyed by event name. */
  #U = /* @__PURE__ */ new Map();
  /** Memoized {@link controller}; `#hasController` distinguishes "not built yet" from an `undefined` facade. */
  #A;
  #ve = !1;
  #ie = da();
  #ye = () => this.#Ue();
  #E = null;
  #O = !1;
  /**
   * configKeys set explicitly (property or attribute) since the last flush.
   * A `getBatchValuesCallback` value never overrides one of these (SPEC §6.2).
   */
  #W = null;
  /**
   * Batch values staged before the first connect, reflected at that connect's
   * flush. Reflecting during upgrade would make the browser run the element's
   * pending attribute reactions inside our reflect guard — swallowing the
   * initial attribute replay (`edit-trigger="click"` lost to the batch value).
   */
  #g = null;
  #G = [];
  #f = !1;
  /**
   * configKeys that carried a value assigned BEFORE the element was upgraded
   * (`el.foo = …` before its class was defined). The browser fires the initial
   * `attributeChangedCallback`s AFTER the constructor, so without this an initial
   * attribute would clobber that lifted property. We let the pre-upgrade property
   * win over the *initial* attribute (the conventional lazy-property-upgrade
   * guarantee). Keyed by configKey → the attribute value present at upgrade: only
   * that ONE replay (old value `null`, same value) is skipped, so a real
   * `setAttribute()` made later — even before the first connect — still applies.
   * Cleared on first connect.
   */
  #Y = null;
  /**
   * The attribute core is writing itself right now (reflection / write-back), so its
   * `attributeChangedCallback` doesn't feed back in. Only THAT name is skipped: a write
   * made during upgrade drains the browser's queued replay of the other initial
   * attributes inside the same call, and those must still be processed.
   */
  #re = null;
  /**
   * The partial of an `update()` that threw. Kept apart from `#pending` (like
   * `#hasFailedReinit`) so {@link whenSettled} doesn't wait on a flush nothing
   * schedules; merged into the next flush's partial.
   */
  #_ = null;
  /** `reinit()` / `update()` is running — a nested flush is a no-op (see #flush). */
  #oe = !1;
  /** True until the constructor returns: `input-rejected` waits for a microtask then (see #reject). */
  #pe = !0;
  /** Rejections of the running `setProperties()` call, returned to its caller. */
  #q = null;
  /** `connect()` ran and `disconnect()` hasn't yet — keeps the two balanced when a build throws. */
  #R = !1;
  /** A `connectedCallback` / `disconnectedCallback` body is running (see #runLifecycle). */
  #K = !1;
  /**
   * Lifecycle callbacks the browser delivered while another one was still running, in
   * arrival order — replayed once it finished (see #runLifecycle).
   */
  #F = [];
  /**
   * The last `reinit()` threw, so the structure may be missing or half-built.
   * The next flush rebuilds instead of patching. Separate from `#pendingReinit`
   * so a failed build doesn't leave {@link whenSettled} waiting on a flush that
   * nothing schedules.
   */
  #$ = !1;
  /** A `reinit()` has succeeded at least once — `getLiveValue` getters read live state from now on. */
  #j = !1;
  /** {@link destroy} ran — the element is inert for good (SPEC §6.5). */
  #l = !1;
  /** The removal check reported this element removed (core's removal watchers heard it); cleared on return. */
  #ae = !1;
  /** Cancels the pending post-disconnect removal check (see {@link removedCallback}); set only while one is scheduled. */
  #k;
  /** Unsubscribe from the environment observable; set only while connected AND `environmentChanged` is overridden. */
  #ce;
  /** Unsubscribe from the throttled viewport observable; set only while connected AND `viewportChanged` is overridden. */
  #le;
  /** Unsubscribe from the per-element ResizeObserver; set only while connected AND `sizeChanged` is overridden. */
  #J;
  /** Unsubscribe from page-wide locale changes; set only while connected AND `localeChanged` is overridden. */
  #M;
  /** The locale revision this element last rendered with — a change while detached is replayed on reconnect. */
  #X = -1;
  /** Unsubscribe from page-wide icon-hook changes; set only while connected AND `iconsChanged` is overridden. */
  #z;
  /** The icon-hook revision this element last rendered with — a change while detached is replayed on reconnect. */
  #B = -1;
  /** Where this element reads its theme from (SPEC §12.10); `null` = the page. */
  #N = null;
  /** Unsubscribe from the theme context; set only while connected AND `hasThemeContext` is on. */
  #Q;
  /** The instance motion level (SPEC §12.16); `auto` = follow the page. */
  #S = "auto";
  /** Core wrote `data-motion` — so it may remove it (an author-written one is left alone). */
  #ge = !1;
  #ue;
  /**
   * The `defer` gate no longer holds (SPEC §6.3): {@link release} was called, the
   * attribute was removed, or the first build started. Latched — re-adding
   * `defer` afterwards never re-holds.
   */
  #P = !1;
  /** `el.shouldDefer` assigned before upgrade — applied as the `defer` attribute at first connect. */
  #Z;
  /** The first build is live and `ready` was announced (once per element lifetime). */
  #de = !1;
  /** {@link #announceReady} is queued (first build live; fires on the next microtask). */
  #ke = !1;
  #V = [];
  /** Last `formDisabledCallback` value — the browser's combined (own attribute OR fieldset) state. */
  #fe = !1;
  /** formDisabledCallback ran at least once — {@link #browserDisabledState} is the browser's answer. */
  #d = !1;
  /** {@link isEffectivelyDisabled} as of the last flush — `undefined` before the first build. */
  #L;
  #T;
  /** `this.log` for a tag with no bundle: every category → `CORE:ELEMENT` (built once). */
  #me;
  constructor() {
    super(), Ta(this, () => this.#T);
    const e = this.constructor, n = e.inputs ?? [], s = al(rl(e.events));
    this.#Ze(n, s);
    for (const i of n)
      this.#v.set(i.configKey, i), i.attribute && this.#y.set(i.attribute, i);
    for (const i of s)
      this.#se.set(i.name, i);
    n.length && (this.#H = ua(n)), this.#Qe(n), this.#et(n), this.#tt(s);
    for (const { property: i, attribute: r, isAttributeRouted: o } of ut) {
      if (this.#v.has(i))
        continue;
      const a = this.#Ee(i);
      if (!a.had)
        continue;
      if (i === "shouldDefer") {
        this.#Z = !!a.value;
        continue;
      }
      this[i] = a.value;
      const l = o && r ? this.getAttribute(r) : null;
      r && l !== null && this.attributeChangedCallback(r, null, l);
    }
    this.#Le(), this.#pe = !1;
  }
  /** Values assigned before upgrade to the subclass's own accessors, replayed by {@link #replayOwnAccessors}. */
  #ee;
  #Le() {
    const e = /* @__PURE__ */ new Set([...this.#v.keys(), ...ut.map((n) => n.property)]);
    for (const n of this.#se.values())
      n.property && e.add(n.property);
    for (let n = Object.getPrototypeOf(this); n && n !== Z.prototype; n = Object.getPrototypeOf(n))
      for (const s of Object.getOwnPropertyNames(n)) {
        if (e.has(s) || !Object.prototype.hasOwnProperty.call(this, s))
          continue;
        const i = Object.getOwnPropertyDescriptor(n, s);
        if (!i || !i.get && !i.set)
          continue;
        e.add(s);
        const r = this.#Ee(s);
        if (r.had) {
          if (!i.set) {
            this.#i(`${s} was assigned before <${this.localName}> was defined, but it is read-only; the value is dropped`, r.value);
            continue;
          }
          (this.#ee ??= /* @__PURE__ */ new Map()).set(s, r.value);
        }
      }
    this.#ee && queueMicrotask(() => this.#be());
  }
  /** Re-assign the lifted values through the subclass setters (once). A throwing setter is logged. */
  #be() {
    const e = this.#ee;
    if (e) {
      this.#ee = void 0;
      for (const [n, s] of e)
        try {
          this[n] = s;
        } catch (i) {
          x(this, "INIT", "ELEMENT").error(`replaying ${n} (assigned before <${this.localName}> was defined) threw`, i);
        }
    }
  }
  // ── lifecycle ──────────────────────────────────────────────────────────
  attributeChangedCallback(e, n, s) {
    if (e === this.#re)
      return;
    if (e === "dir" && !this.#y.has("dir")) {
      this.#f && !this.#l && this.directionChanged(this.isRtl);
      return;
    }
    if (e === pe && !this.#y.has(pe)) {
      this.#N = s || null, this.#Fe();
      return;
    }
    if (e === oe && !this.#y.has(oe)) {
      s === null && this.#f && this.release();
      return;
    }
    if (e === Oe && !this.#y.has(Oe)) {
      this.#rt(s);
      return;
    }
    if (e === Q && !this.#y.has(Q)) {
      if (s === null || Cn(s))
        this.#S = s ?? "auto";
      else {
        const c = `expected ${kn.join(" | ")}`;
        this.#D({ configKey: "motion", attribute: Q, value: s, reason: c, kept: this.#S, source: "attribute" }, `rejected invalid value for attribute ${Q}="${s}" (${c}); keeping "${this.#S}"`), this.#Se(Q, () => {
          this.#S === "auto" ? this.removeAttribute(Q) : this.setAttribute(Q, this.#S);
        });
      }
      this.#Ke();
      return;
    }
    const i = this.#y.get(e);
    if (!i)
      return;
    const r = this.#Y?.get(i.configKey);
    if (r !== void 0 && n === null && s === r) {
      this.#Y.delete(i.configKey);
      return;
    }
    let o = !1, a, l;
    try {
      l = Jt(i, s, this, (c) => {
        o = !0, a ??= c;
      });
    } catch (c) {
      this.#D({ configKey: i.configKey, attribute: e, value: s, reason: "the converter threw", kept: this.#e[i.configKey], source: "attribute" }, `converter for "${i.configKey}" threw parsing attribute ${e}="${s}"; keeping previous value`, c), this.#n(i);
      return;
    }
    if (o) {
      this.#D({ configKey: i.configKey, attribute: e, value: s, reason: a, kept: this.#e[i.configKey], source: "attribute" }, `rejected invalid value for attribute ${e}="${s}"${a ? ` (${a})` : ""}; keeping previous value`, "kept:", this.#e[i.configKey]), this.#n(i);
      return;
    }
    s === null ? this.#a.delete(i.configKey) : this.#a.add(i.configKey), this.#Ae(i, l);
  }
  /**
   * After a rejected attribute value: a reflected input writes its current value
   * back, so the DOM shows what the element uses. Non-reflected inputs leave the
   * author's markup alone. Before the first connect it waits for that connect's
   * flush (reflecting mid-upgrade would swallow the initial attribute replay).
   */
  #n(e) {
    e.shouldReflect && (this.#f ? this.#_e(e, this.#s[e.configKey]) : (this.#g ??= /* @__PURE__ */ new Set()).add(e));
  }
  connectedCallback() {
    this.#$e("connect", () => this.#We());
  }
  /**
   * Run one lifecycle callback without re-entrancy. A DOM write to an OBSERVED attribute
   * flushes the custom-element reaction queue: during a move, `disconnect()` removing an
   * attribute makes the browser run the already-queued `connectedCallback` right there,
   * inside `disconnect()` (and the reverse — a `disconnectedCallback` queued behind a
   * `connectedCallback` arrives inside `connect()`). The rest of the outer hook would then
   * undo the nested one. A callback that arrives while another runs is deferred instead and
   * replayed, in arrival order, after it finished — so `connect()` / `disconnect()` never
   * nest and always alternate. The first error is rethrown after the replay.
   */
  #$e(e, n) {
    if (this.#K) {
      this.#F.push(e);
      return;
    }
    let s;
    this.#K = !0;
    try {
      n();
    } catch (r) {
      s = { error: r };
    } finally {
      this.#K = !1;
    }
    const i = this.#F.shift();
    if (i !== void 0)
      try {
        i === "connect" ? this.connectedCallback() : this.disconnectedCallback();
      } catch (r) {
        s ??= { error: r };
      }
    this.#m(s);
  }
  #We() {
    if (this.#l) {
      x(this, "INIT", "ELEMENT").warn(`<${this.localName}> was destroyed — reconnecting it does nothing; create a new element instead`);
      return;
    }
    kc(this.localName, this), this.#be(), this.#k?.(), this.#k = void 0, this.#ae && (this.#ae = !1, Xs(this, "returned", (e) => x(this, "UI", "ELEMENT").error("a removal watcher threw", e))), mc(this), Kr(), this.#Ke(), this.#Be() && !this.#C && (this.#C = dl((e) => {
      (e === void 0 || e === this.localName) && this.#ne();
    })), this.#f || (this.#Z !== void 0 && this.toggleAttribute(oe, this.#Z), this.#Z = void 0, this.#f = !0, this.#Y = null, this.#O = !0), this.#he(), this.#Te();
  }
  /**
   * Start the live side: `connect()` plus the opt-in subscriptions. Runs after a
   * successful flush only — if `reinit()` threw, the element stays inactive until
   * a later flush rebuilds it.
   */
  #Te() {
    if (this.#l || this.#R || !this.isConnected || this.#Me())
      return;
    this.#R = !0;
    let e;
    const n = (s) => {
      if (this.#l)
        return !1;
      try {
        s();
      } catch (i) {
        e ??= { error: i };
      }
      return !this.#l;
    };
    if (!n(() => this.connect()))
      return this.#m(e);
    if (this.environmentChanged !== Z.prototype.environmentChanged) {
      if (!n(() => this.#ce = Fs((s) => this.environmentChanged(s), { shouldFireImmediately: !1 })))
        return this.#m(e);
      if (!n(() => this.environmentChanged($e())))
        return this.#m(e);
    }
    if (this.viewportChanged !== Z.prototype.viewportChanged) {
      if (!n(() => this.#le = js((s) => this.viewportChanged(s), { shouldFireImmediately: !1 })))
        return this.#m(e);
      if (!n(() => this.viewportChanged($e())))
        return this.#m(e);
    }
    if (this.sizeChanged !== Z.prototype.sizeChanged && !n(() => this.#J = zs(this, (s) => this.sizeChanged(s), { shouldFireImmediately: !1 })))
      return this.#m(e);
    if (this.localeChanged !== Z.prototype.localeChanged) {
      const s = this.#X;
      if (this.#X = ii(), !n(() => this.#M = Hc(() => {
        this.#X = ii(), this.localeChanged();
      })))
        return this.#m(e);
      if (s !== -1 && s !== this.#X && !n(() => this.localeChanged()))
        return this.#m(e);
    }
    if (this.iconsChanged !== Z.prototype.iconsChanged) {
      const s = this.#B;
      if (this.#B = oi(), !n(() => this.#z = Qc(() => {
        this.#B = oi(), this.iconsChanged();
      })))
        return this.#m(e);
      if (s !== -1 && s !== this.#B && !n(() => this.iconsChanged()))
        return this.#m(e);
    }
    if (!n(() => this.#De()))
      return this.#m(e);
    Sc(this, (s) => x(this, "UI", "ELEMENT").error("a connection watcher threw", s)), !this.#de && !this.#ke && (this.#ke = !0, queueMicrotask(() => {
      this.#l || this.#Ge();
    })), this.#m(e);
  }
  /** Rethrow a hook error collected while finishing a multi-step operation. */
  #m(e) {
    if (e)
      throw e.error;
  }
  /**
   * First build is live (built + `connect()` ran): set the `ready` attribute and
   * `:state(ready)`, fire `ready` (+ `onReady`), resolve {@link whenReady}. Once
   * per element lifetime — a rebuild or reconnect never re-announces.
   */
  #Ge() {
    this.#de = !0, this.#Se(nn, () => this.setAttribute(nn, ""));
    try {
      this.internals?.states?.add(nn);
    } catch {
    }
    Ur(this);
    const e = this.#V;
    this.#V = [];
    try {
      this.emit(El);
    } finally {
      for (const n of e)
        n();
    }
  }
  /** The `defer` gate holds the first build (SPEC §6.3). */
  #Me() {
    return !this.#P && !this.#y.has(oe) && this.hasAttribute(oe);
  }
  disconnectedCallback() {
    this.#$e("disconnect", () => this.#Ye());
  }
  #Ye() {
    this.#l || (Js(this.localName, this), this.#He(), this.#qe(), this.#Ne());
  }
  /** Stop the live side: the opt-in subscriptions, then `disconnect()` if `connect()` ran. */
  #Ne() {
    this.#ce?.(), this.#ce = void 0, this.#le?.(), this.#le = void 0, this.#J?.(), this.#J = void 0, this.#M?.(), this.#M = void 0, this.#z?.(), this.#z = void 0, this.#Q?.(), this.#Q = void 0, this.#R && (this.#R = !1, this.disconnect());
  }
  /**
   * Opt-in (only when {@link removedCallback} is overridden — no timers for the
   * rest): after a disconnect, wait one animation frame and fire the hook if the
   * element is still detached. A synchronous DOM move (disconnect → connect in
   * the same task) cancels the check in `connectedCallback`. rAF doesn't run in
   * a hidden tab, so a hidden document (and any environment without rAF — SSR,
   * jsdom without `pretendToBeVisual`) falls back to a macrotask.
   */
  #qe() {
    if (this.removedCallback === Z.prototype.removedCallback && !Ec(this))
      return;
    this.#k?.();
    const e = () => {
      this.#k = void 0, !this.isConnected && (this.#ae = !0, Xs(this, "removed", (s) => x(this, "UI", "ELEMENT").error("a removal watcher threw", s)), this.removedCallback());
    }, n = typeof document < "u" && document.visibilityState === "hidden";
    if (typeof requestAnimationFrame == "function" && !n) {
      const s = requestAnimationFrame(e);
      this.#k = () => cancelAnimationFrame(s);
    } else {
      const s = setTimeout(e, 0);
      this.#k = () => clearTimeout(s);
    }
  }
  // ── defer / release / ready (SPEC §6.3) ───────────────────────────────────
  /**
   * Hold the first build (attribute `defer`). While it is set when the element first connects,
   * nothing is built — no `reinit()`/`update()`, no `connect()` — and every input,
   * callback and listener assigned meanwhile accumulates. {@link release} (or
   * removing the attribute) then builds ONCE with all of it in place. Reflects to
   * the `defer` attribute. Latched: after the first build, setting it again has no
   * effect.
   */
  get shouldDefer() {
    return this.hasAttribute(oe);
  }
  set shouldDefer(e) {
    this.toggleAttribute(oe, !!e);
  }
  /**
   * Release the `defer` gate: run the first build now (one `reinit()` with every
   * pending input, then `connect()`, then `ready`). While detached, the build runs
   * at the next connect. No-op once released or built. Removing the `defer`
   * attribute does the same.
   */
  release() {
    this.#P || (this.#P = !0, !(!this.#f || !this.isConnected) && (this.#he(), this.#Te()));
  }
  /**
   * Whether the first build is live — the `ready` event has fired, the host has
   * the `ready` attribute and matches `:state(ready)`. `false` while a `defer`
   * gate holds and before the first connect. Flips together with the `ready`
   * event, on the microtask after the first build + `connect()` (SPEC §6.3) — so
   * a listener added right after `createElement` / append still catches it.
   */
  get isReady() {
    return this.#de;
  }
  /**
   * Resolves once the first build is live (right after the `ready` event); at
   * once when it already is. Never rejects — a throwing first build keeps it
   * pending until a later flush succeeds. {@link destroy} settles it too (the
   * element will never become ready): check {@link isDestroyed} after awaiting
   * if the element may be destroyed meanwhile.
   */
  whenReady() {
    return this.#de || this.#l ? Promise.resolve() : new Promise((e) => this.#V.push(e));
  }
  // ── responsive rules (SPEC §6.7) ───────────────────────────────────────────
  /**
   * This instance's responsive map: partial configs on three axes — `breakpoint`
   * (keyed by the window-width bucket), `container` (keyed by this element's own width:
   * `narrow` / `medium` / `wide`) and `device` (keyed by `classifyDevice`: `mobile` /
   * `tablet` / `desktop`), e.g.
   * `{ device: { tablet: { presentation: 'modal' } }, container: { narrow: { … } } }`.
   * Applied in that order — a later axis wins on the same key.
   * Also the JSON attribute `responsive`. Instance rules beat everything else —
   * the page rules and this element's own attributes/properties. An entry of
   * `null` (either axis) ignores every page rule while it matches. Overrides never reflect to
   * attributes; `this.config` and the property getters report the effective value.
   * `null` / `undefined` = no instance map.
   */
  get responsive() {
    return this.#r ?? null;
  }
  set responsive(e) {
    if (!eo(e)) {
      this.#D({ configKey: "responsive", value: e, reason: `expected ${Tn}`, kept: this.responsive, source: "property" }, `rejected invalid value for property "responsive" (${Tn}); keeping previous value`, "got:", e);
      return;
    }
    this.#r = e ?? void 0, this.#ne();
  }
  /**
   * This instance's computed responsive rule: `(ctx) => partial config`. Runs
   * after {@link responsive} (wins key by key) on every environment flip, every
   * (throttled) viewport-size change, rule change and base-config change — so
   * `ctx.env.viewportWidth <= 600` re-evaluates between breakpoint lines. `undefined` = nothing to add; `null` = ignore
   * every page rule for this element. A throw is logged and treated as `undefined`.
   */
  get responsiveCallback() {
    return this.#o ?? null;
  }
  set responsiveCallback(e) {
    if (!to(e)) {
      this.#D({ configKey: "responsiveCallback", value: e, reason: `expected ${In}`, kept: this.responsiveCallback, source: "property" }, `rejected invalid value for property "responsiveCallback" (${In}); keeping previous value`, "got:", e);
      return;
    }
    this.#o = e ?? void 0, this.#ne();
  }
  // ── public batching API ─────────────────────────────────────────────────
  /**
   * Apply many inputs (by `configKey` or attribute name) as ONE reinit/update.
   * The core-declared properties (`shouldDefer` / `defer`, `themeSource` /
   * `theme-source`, `responsive`, `responsiveCallback`, `motion`) are accepted too;
   * a `shouldDefer: false` release applies after the other keys. Any
   * other key is not an input of this element: it warns and is skipped — a
   * renamed or misspelled key must never be dropped silently.
   *
   * Returns what was refused — invalid values and unknown keys, one
   * {@link InputRejection} each (`[]` when everything applied). Each also fires
   * `input-rejected`, like any other write.
   */
  setProperties(e) {
    const n = this.#q, s = [];
    this.#q = s;
    try {
      let i;
      for (const [r, o] of Object.entries(e)) {
        const a = this.#v.get(r) ?? this.#y.get(r);
        if (a) {
          this.#Ie(a, o);
          continue;
        }
        const l = ui.get(r);
        if (l === "shouldDefer") {
          i = [l, o];
          continue;
        }
        if (l) {
          this[l] = o;
          continue;
        }
        this.#D({ configKey: r, value: o, reason: `not an input of <${this.localName}>`, kept: void 0, source: "property" }, `setProperties: "${r}" is not an input of <${this.localName}> (not a configKey or attribute); skipped`, o);
      }
      i && (this[i[0]] = i[1]);
    } finally {
      this.#q = n;
    }
    return this.#he(), s;
  }
  /** Run `fn` and coalesce every input change it makes into a single reinit/update. */
  batch(e) {
    e(), this.#he();
  }
  /**
   * Apply any pending input writes **synchronously, now** — running the
   * resulting `reinit()`/`update()` before this call returns. No-op when nothing
   * is pending (or while detached, where changes are held until connect).
   *
   * This is the escape hatch for **imperative methods** that read or mutate live
   * state built from inputs. Loose property assignments coalesce on a microtask
   * (`el.options = …`), so a synchronous method called right after (e.g.
   * `el.setSelected(…)`) would otherwise run against pre-write state. Call
   * `this.flush()` at the top of such a method to preserve the intuitive
   * "set property, then call method" ordering without forcing consumers to
   * `await whenSettled()` between the two.
   */
  flush() {
    this.#he();
  }
  /**
   * Resolves once the element is **settled** — i.e. every staged input change
   * has been applied and the resulting `reinit()`/`update()` has run. If nothing
   * is pending it resolves immediately (a microtask); otherwise it resolves at
   * the end of the next flush. This is the deterministic "await the pipeline"
   * signal for tests AND consumers — read rendered state right after it, instead
   * of guessing with a bare `await Promise.resolve()`.
   *
   * Note: loose property assignments coalesce on a microtask, so
   * `el.x = …; await el.whenSettled()` awaits that microtask. `setProperties()`
   * and `batch()` flush synchronously, so after either the element is already
   * settled. While the element is **detached**, pending changes are held (the
   * flush no-ops until connected), so the promise resolves on the next connect's
   * flush — not before the change is actually applied. The same holds while a
   * `defer` gate holds the first build (SPEC §6.3): the promise resolves only once
   * {@link release} (or removing `defer`) builds — by design, since resolving
   * earlier would report "settled" with nothing built. Don't `await` it before
   * releasing a deferred element (a test that does hangs); release first.
   */
  whenSettled() {
    return this.#l || !this.#E && !this.#O ? Promise.resolve() : new Promise((e) => this.#G.push(e));
  }
  // ── destroy (SPEC §6.5) ──────────────────────────────────────────────────
  /**
   * Tear the element down for good. Stops everything the base owns — runs
   * {@link disconnect} if the element is active, drops the environment /
   * viewport / size / theme subscriptions, cancels a pending flush and the
   * post-disconnect {@link removedCallback} check, untracks the instance —
   * then calls {@link destroyCallback} for the component's own cleanup, which
   * runs **once** (even if `disconnect()` throws; a throw from either is rethrown).
   * Idempotent: later calls do nothing.
   *
   * Afterwards the element is **inert**: input writes still store into
   * `config` but never reach `reinit()`/`update()` (`flush()` / `whenSettled()`
   * resolve at once), `release()` builds nothing, and re-inserting it into the
   * DOM logs a warning and stays inert — no rebuild, no `connect()`. Create a
   * new element instead. `ready` state (attribute, `:state(ready)`, `isReady`)
   * is left as it was; `ElementInternals` can't be detached, so a subclass that
   * set a form value clears it in `destroyCallback()`.
   */
  destroy() {
    if (this.#l)
      return;
    this.#l = !0, this.#ie.cancel(), this.#k?.(), this.#k = void 0, this.#E = null, this.#_ = null, this.#O = !1, this.#$ = !1, this.#Re();
    const e = this.#V;
    this.#V = [];
    for (const n of e)
      n();
    Js(this.localName, this), this.#He();
    try {
      this.#Ne();
    } finally {
      this.destroyCallback();
    }
  }
  /** {@link destroy} ran — the element is inert and won't rebuild. */
  get isDestroyed() {
    return this.#l;
  }
  // ── subclass surface ─────────────────────────────────────────────────────
  /**
   * The current validated, EFFECTIVE config — the base config (defaults,
   * attributes, properties) with the responsive overrides applied (SPEC §6.7).
   * This is what a component applies.
   */
  get config() {
    return this.#e;
  }
  /**
   * The `configKey`s for which a `null` in {@link config} is a deliberate
   * "clear/reset" signal (the input's converter admits `null` — nullable
   * `toText`, tristate `toBool`, `toFunction`, `isNullable` enums, or a
   * row with `default: null`), NOT an accident to be dropped.
   *
   * Derived once from the input table, this lets an engine-config assembler keep
   * the clear signal only where it's meaningful instead of a hand-maintained
   * per-component exception list — see the null-clear contract (SPEC §11
   * amendment). Empty for elements without an input table.
   */
  get clearableConfigKeys() {
    return this.#H;
  }
  /**
   * Assemble the config object to hand to an engine: a fresh shallow copy of
   * {@link config} with `exclude` keys removed and **every `null` preserved**.
   *
   * A `null` here is a deliberate clear signal (the input admits `null` — see
   * {@link clearableConfigKeys}); forwarding it is what resets a cleared field.
   * Do NOT strip nulls — that is the bug this method exists to prevent. Pass the
   * keys the engine must never see (component-only config, or keys the component
   * applies itself) as `exclude`. Returns a new object each call, safe to
   * `Object.assign` an `update(partial)` onto. See the null-clear contract
   * (SPEC §6).
   */
  getEngineConfig(e) {
    return oa(this.#e, { exclude: e });
  }
  /**
   * Instance-scoped loggers, one per category of the bundle this component
   * registered (via `registerComponent`'s `logging` option). Each line reads
   * `[NAMESPACE:CATEGORY] #id` — the element's own `id` when set (read per
   * line), else a running number — and is gated by the more verbose of the
   * type-level category level and this instance's own override, so a devtools
   * overlay can make ONE element loud while its type stays quiet (SPEC §12.3).
   * When the tag has no attached bundle, every category maps to core's
   * `CORE:ELEMENT` logger labelled `tag#id`. Prefer this over the shared
   * type-level loggers inside a component.
   */
  get log() {
    const { bundle: e, loggers: n } = gn(this);
    return e ? n : this.#me ??= new Proxy({}, {
      get: (s, i) => {
        const r = gn(this);
        return r.bundle ? r.loggers[i] ?? r.loggers[r.bundle.LOGGING_CATEGORIES[0]] : r.loggers.ELEMENT;
      }
    });
  }
  /**
   * Set THIS element's own log level (default `debug`): it logs `level` and above, whatever
   * its component type or the page is set to — the closest level wins (element → type →
   * page → `warn`). The seam a Ctrl-Alt-C overlay calls after the user picks one instance.
   * An invalid level warns and changes nothing.
   */
  enableLogging(e = es) {
    if (!Nt(e)) {
      this.#i(`enableLogging: invalid level "${String(e)}" (expected trace | debug | info | warn | error | silent)`);
      return;
    }
    this.#T = e;
  }
  /** Silence THIS element (its own level = `silent`), whatever its type or the page is set to. */
  disableLogging() {
    this.#T = "silent";
  }
  /** Clear THIS element's own level: it follows its component type / the page again. */
  resetLogging() {
    this.#T = void 0;
  }
  /** Whether this element has its own log level that prints something (set, and not `silent`). */
  get isLoggingEnabled() {
    const e = Mt(this.#T);
    return e !== void 0 && e !== q.SILENT;
  }
  /**
   * Full rebuild: called when a batch changes any `on: 'reinit'` input, and on
   * first connect. Reads {@link config} (already fully merged) — it is not given
   * a partial, because any `on: 'update'` keys that changed in the same batch
   * are absorbed by the rebuild. Override in components that need it; no-op by
   * default so the input table stays opt-in.
   */
  reinit() {
  }
  /**
   * In-place patch: called with just the changed `on: 'update'` keys, when a
   * batch contains NO reinit-level change. Override to apply the named keys
   * without a teardown; no-op by default.
   */
  update(e) {
  }
  /**
   * Activate: called on EVERY connect, after any `reinit()`/`update()` for that
   * connect (including the first). Start live resources here — document/window
   * listeners, observers, floating-ui `autoUpdate`, timers. Pairs with
   * {@link disconnect} and can run many times (any DOM move re-fires it), so
   * keep it balanced/idempotent. No-op by default.
   */
  connect() {
  }
  /**
   * Deactivate: called on EVERY disconnect. Stop whatever {@link connect}
   * started. The shadow DOM persists across disconnect/reconnect, so do NOT
   * tear down structure here — only the live resources. No-op by default.
   */
  disconnect() {
  }
  /**
   * Final teardown hook: the element was disconnected and NOT reconnected by
   * the next animation frame (a macrotask when rAF is unavailable or the tab is
   * hidden) — i.e. it was really removed, not moved. A synchronous DOM move
   * (`disconnect()`→`connect()` in one task) never fires it. Runs after
   * {@link disconnect}. Use it to cancel in-flight work and release resources
   * that should survive a move but not a removal (e.g. abort uploads, then
   * destroy).
   *
   * Overriding it is the opt-in: the base schedules the post-disconnect check
   * only for subclasses that override this hook.
   *
   * Re-adding the element after it fired is a fresh activation: `connect()`
   * runs as usual (no `reinit()` — the base doesn't know what the hook tore
   * down). A subclass that destroyed its structure here rebuilds it in
   * `connect()` (e.g. "no store → build one"). No-op by default.
   */
  removedCallback() {
  }
  /**
   * The component's own teardown, called once by {@link destroy} — after the
   * base ran {@link disconnect} (if active) and cancelled its timers. Release
   * what `reinit()` built and anything `disconnect()` keeps for a reconnect
   * (engines, stores, pickers, in-flight work). Never followed by a rebuild.
   * No-op by default.
   */
  destroyCallback() {
  }
  /**
   * React to the device/viewport/orientation (SPEC §12.9). Overriding this hook
   * opts the element into the shared environment observable: the base subscribes
   * on every connect and unsubscribes on every disconnect (balanced with
   * {@link connect}/{@link disconnect}). It fires once immediately with the
   * current {@link EnvironmentSnapshot} on connect, then again whenever the
   * pointer type, hover capability, orientation, viewport size, or resolved
   * breakpoint changes — e.g. to flip a calendar to fullscreen on a touch-primary
   * device or an orientation change. No-op by default, so elements that don't
   * override it attach no global listeners. For a one-off synchronous read inside
   * `reinit()`/`connect()`, call `getEnvironment()` instead.
   */
  environmentChanged(e) {
  }
  /**
   * React to *continuous* viewport-size changes (SPEC §12.9) — the throttled
   * companion to {@link environmentChanged}. Overriding this (no-op-default) hook
   * opts the element into the shared viewport observable, subscribed on every
   * `connect` and dropped on every `disconnect` (balanced, override-gated, so
   * non-overriding elements attach no listeners). It fires once immediately with
   * the current {@link EnvironmentSnapshot} on connect, then on every raw
   * `viewportWidth`/`viewportHeight` change, **throttled to ~30 ms (leading +
   * trailing)** — a drag-resize yields a steady stream plus a final settled read,
   * not a per-frame flood. Use it only when you genuinely track live width (a
   * layout that reflows *within* a device class); for "which device / breakpoint
   * am I" use {@link environmentChanged}, which fires only on discrete flips. For
   * a one-off synchronous read, call `getEnvironment()`.
   */
  viewportChanged(e) {
  }
  /**
   * React to changes in *this element's own box* (SPEC §12.9) — the element-box
   * companion to {@link viewportChanged} (which reports the window). Use it when a
   * component reflows to its *container* rather than the viewport (a picker in a
   * narrow sidebar on a wide monitor). Overriding this (no-op-default) hook opts
   * the element into a shared page-wide `ResizeObserver`, subscribed on every
   * `connect` and dropped on every `disconnect` (balanced, override-gated).
   *
   * **Prefer CSS container queries first** (`container-type: inline-size` +
   * `@container`) when the reflow is purely presentational — they're native and
   * fire before paint. Reach for this hook only when the reflow is *structural*
   * (different DOM / a JS decision). Fires with the element's real laid-out
   * border box shortly after connect, then on size changes, **throttled to ~30 ms
   * (leading + trailing)**; identical consecutive sizes are deduped. The size is the
   * LAYOUT size — CSS transforms are not applied, so a `scale()` open animation doesn't
   * report a shrunken box. For a one-off synchronous read of the same size, use
   * `this.offsetWidth` / `this.offsetHeight` (`getBoundingClientRect()` includes transforms).
   */
  sizeChanged(e) {
  }
  /**
   * Whether the element currently resolves to right-to-left. Reads the effective
   * CSS `direction`, so it accounts for `dir` on the element, an ancestor, `<html>`,
   * or a CSS `direction` rule — not just this element's own `dir` attribute.
   * Detached / without a layout engine: the nearest `dir` attribute (core `isRtl(el)`, SPEC §12.20).
   */
  get isRtl() {
    return Fc(this);
  }
  /**
   * React to a runtime writing-direction change. The base observes the global
   * `dir` attribute on every component; override this hook to re-mirror live DOM
   * when direction flips (an app-wide RTL/LTR switch) WITHOUT a rebuild — the
   * cheaper counterpart to reading direction once during {@link reinit}. Called
   * with the freshly-resolved {@link isRtl}, only for post-connect changes (the
   * initial direction is read by the first build). No-op by default.
   *
   * Note: this fires for `dir` changes on the element itself. A direction change
   * made only on an ancestor (e.g. `<html dir>`) does not trigger it — set/update
   * `dir` on the element, or rebuild, for that case.
   */
  directionChanged(e) {
  }
  /**
   * React to a theme-context change (SPEC §12.10) — for JS-side theming (a
   * canvas, a chart palette). Fires on connect with the current scheme, then
   * whenever it changes. CSS needs nothing: the base already mirrors the scheme
   * onto the host as `data-context-theme`. `null` means nothing is detected or
   * forced (the inherited `color-scheme` applies). No-op by default.
   */
  themeChanged(e) {
  }
  /**
   * React to a page-wide locale change (SPEC §12.24): `window.components.locale` or
   * `window.components.security` assigned, or the browser language changed. Re-render the texts
   * (labels, month names, number formats) from the current values — keep the state. Not called on
   * the first connect (`reinit()` reads the locale); a change while detached fires on reconnect.
   * Overriding opts in (no listener otherwise). No-op by default.
   */
  localeChanged() {
  }
  /**
   * React to a change of the page-wide `window.components.renderIconCallback` / `window.components.icons`, or of
   * the element's own `icons` input in a patch batch (after `update()`; SPEC §12.33) — the page may set them after
   * the component rendered (load order can't be ensured). Re-render the icons through `renderIcon()` — keep the
   * state. Not called on the first connect (`reinit()` renders with the current settings), for a rebuild batch, nor
   * for an assignment of the same function; a page change while detached fires on reconnect. Overriding opts in (no
   * listener otherwise). No-op by default.
   */
  iconsChanged() {
  }
  /**
   * Where this element reads its theme from instead of the page (SPEC §12.10):
   * a CSS selector (nearest matching ancestor, else the first match in the
   * document), `'closest'` (the nearest ancestor carrying a theme signal), or an
   * `Element`. `null` = the page. Strings reflect to the `theme-source` attribute.
   */
  get themeSource() {
    return this.#N;
  }
  set themeSource(e) {
    const n = e ?? null;
    if (typeof n == "string" || n === null) {
      n ? this.setAttribute(pe, n) : this.removeAttribute(pe);
      return;
    }
    this.#N = n, this.#Se(pe, () => this.removeAttribute(pe)), this.#Fe();
  }
  /**
   * Motion level (SPEC §12.16): `'auto'` (default — no level of its own: the nearest section's
   * `data-motion`, else the page level `window.components.motion` / `<html data-motion>`, else the
   * component's own speeds), `'none'`, `'snappy'` or `'smooth'`. Core writes the element's own
   * level to `data-motion` on the host; components follow through the `--base-duration-*` /
   * `--base-scroll-behavior` tokens. The OS reduced-motion setting always wins. Reflects to `motion`.
   */
  get motion() {
    return this.#S;
  }
  set motion(e) {
    const n = e ?? "auto";
    if (!Cn(n)) {
      const s = `expected ${kn.join(" | ")}`;
      this.#D({ configKey: "motion", value: e, reason: s, kept: this.#S, source: "property" }, `rejected invalid motion ${JSON.stringify(e)} (${s}); keeping "${this.#S}"`);
      return;
    }
    n === "auto" ? this.removeAttribute(Q) : this.setAttribute(Q, n);
  }
  // ── form association ──────────────────────────────────────────────────────
  /**
   * This element's {@link ElementInternals}, lazily attached on first access and
   * memoized. Available to form-associated components (`static formAssociated =
   * true`); returns `null` when `attachInternals` is unavailable (SSR, older
   * jsdom) or the element opts out. Because `attachInternals()` may be called at
   * most once per element, a subclass must NOT call it itself — read this getter
   * instead (e.g. `this.internals?.setFormValue(value)`).
   */
  get internals() {
    if (this.#ue)
      return this.#ue;
    if (typeof this.attachInternals != "function")
      return null;
    try {
      return this.#ue = this.attachInternals();
    } catch {
      return null;
    }
  }
  /**
   * The `<form>` this element is associated with, or `null`. A form-associated
   * custom element (`static formAssociated = true`) participates in its form, but
   * — unlike a native control — gets NO `.form` property for free: the browser
   * records the association only inside {@link ElementInternals}. This re-exposes
   * it so `el.form` and `event.target.form` resolve like a native input. Host
   * frameworks that route form changes by reading `target.form` (e.g. Phoenix
   * LiveView's `phx-change` delegation) depend on it. Unlike `closest('form')`,
   * `ElementInternals.form` honours shadow-DOM boundaries and `form=` association.
   * Always `null` for a class that isn't form-associated (the browser throws when
   * reading `internals.form` there, so it isn't touched).
   */
  get form() {
    return this.#te?.form ?? null;
  }
  // ── form validity (SPEC §6.6) ─────────────────────────────────────────────
  /**
   * {@link internals}, but only for a form-associated class (`static
   * formAssociated = true`). The validity members of `ElementInternals` throw
   * `NotSupportedError` on a non-form-associated element, so the public validity
   * API reads through this and degrades to the "no constraint" answers instead.
   */
  get #te() {
    return this.constructor.formAssociated === !0 ? this.internals : null;
  }
  /**
   * The element's {@link ValidityState} — like a native control's `validity`.
   * `undefined` when the class isn't form-associated (or internals are
   * unavailable).
   */
  get validity() {
    return this.#te?.validity;
  }
  /** The validation message the element shows when invalid (`''` when valid / not form-associated). */
  get validationMessage() {
    return this.#te?.validationMessage ?? "";
  }
  /** Whether the element is a candidate for constraint validation (`false` when not form-associated). */
  get willValidate() {
    return this.#te?.willValidate ?? !1;
  }
  /**
   * Checks validity like a native control: returns `false` and fires a
   * cancelable `invalid` event when invalid. Always `true` when the class isn't
   * form-associated.
   */
  checkValidity() {
    return this.#te?.checkValidity() ?? !0;
  }
  /**
   * Like {@link checkValidity}, and additionally reports the problem to the user
   * (the browser's validation bubble, anchored per {@link setFormatError}).
   * Always `true` when the class isn't form-associated.
   */
  reportValidity() {
    return this.#te?.reportValidity() ?? !0;
  }
  /** The validity flags set through {@link setValidityFlag} / {@link setFormatError}, in the order set. */
  #we = /* @__PURE__ */ new Map();
  /**
   * Sets or clears ONE validity flag (SPEC §6.6) — `'valueMissing'` (a required / min-count rule),
   * `'rangeUnderflow'`, `'tooLong'`, `'customError'` … — keeping the others: a component with several
   * constraints sets each on its own and none clears another (a raw `internals.setValidity({})` would).
   * `message` `null` clears the flag; a non-empty message sets it (the platform needs one). The shown
   * message is the earliest flag still set. `anchor` positions the browser's validation bubble (a
   * shadow-including descendant; one the browser rejects is dropped with a warning). No-op when the class
   * isn't form-associated.
   */
  setValidityFlag(e, n, s) {
    this.#Ce(e, n, s, "setValidityFlag");
  }
  /** {@link setValidityFlag}, with the public method's name for the anchor warning. */
  #Ce(e, n, s, i) {
    const r = this.#te;
    if (!r || typeof r.setValidity != "function")
      return;
    n === null ? this.#we.delete(e) : this.#we.set(e, { message: n || "The value is invalid.", ...s ? { anchor: s } : {} });
    const o = this.#we.values().next().value;
    if (!o) {
      r.setValidity({});
      return;
    }
    const a = Object.fromEntries([...this.#we.keys()].map((l) => [l, !0]));
    if (!o.anchor) {
      r.setValidity(a, o.message);
      return;
    }
    try {
      r.setValidity(a, o.message, o.anchor);
    } catch (l) {
      x(this, "UI", "ELEMENT").warn(`${i}: anchor rejected, validity set without it`, l), r.setValidity(a, o.message);
    }
  }
  /**
   * Marks the host invalid because its value could not be produced (e.g. a
   * throwing `getValueFormatCallback`), or clears that state (SPEC §6.6): the
   * `customError` flag through {@link setValidityFlag}, so other flags (a
   * `valueMissing` the component set) stay.
   *
   * The message is `message`, else the error's own message, else a generic
   * fallback (the platform rejects an empty message for an invalid state).
   * `anchor` (a shadow-including descendant) positions the browser's validation
   * bubble. The form then refuses to submit (unless `<form novalidate>`) and
   * `:invalid` matches. No-op when the class isn't form-associated.
   */
  setFormatError(e, n, s) {
    if (e == null) {
      this.#Ce("customError", null, void 0, "setFormatError");
      return;
    }
    const i = n || e instanceof Error && e.message || typeof e == "string" && e || "The value is invalid.";
    this.#Ce("customError", i, s, "setFormatError");
  }
  /**
   * Browser callback (form-associated elements only): the element's disabled
   * state flipped. The browser reports the COMBINED state — its own `disabled`
   * attribute OR a disabled ancestor `<fieldset>` — so core keeps the raw value
   * and derives the fieldset side in {@link isFormDisabled}; the `isDisabled`
   * input (attribute `disabled`, which must reflect) carries the own side. While
   * live, pending writes flush first, then {@link disabledChanged} fires on a
   * flip. Don't override; implement {@link disabledChanged}.
   */
  formDisabledCallback(e) {
    this.#d = !0, this.#fe !== e && (this.#fe = e, this.isConnected && this.#f && this.#he());
  }
  /**
   * Disabled by an ancestor `<fieldset disabled>` only (form-associated elements),
   * NOT by the element's own `disabled` attribute. Without the own attribute the
   * browser's state IS the fieldset state; with it the browser can't tell the two
   * apart (no callback fires for a fieldset flip then), so the ancestors are read.
   */
  get isFormDisabled() {
    return this.#d ? this.#fe ? !this.hasAttribute("disabled") || this.#Pe() : !1 : this.constructor.formAssociated === !0 && this.#Pe();
  }
  /** HTML's rule: a descendant of a `<fieldset disabled>`, outside its first `<legend>`. */
  #Pe() {
    let e = this;
    for (let n = this.parentElement; n; e = n, n = n.parentElement) {
      if (n.localName !== "fieldset" || !n.hasAttribute("disabled"))
        continue;
      let s;
      for (const i of Array.from(n.children))
        if (i.localName === "legend") {
          s = i;
          break;
        }
      if (s !== e)
        return !0;
    }
    return !1;
  }
  /**
   * The disabled state a component must APPLY: its `isDisabled` input (the
   * conventional configKey, attribute `disabled`) OR a disabled ancestor
   * `<fieldset>`. Read it in `reinit()`; react to flips in {@link disabledChanged}.
   */
  get isEffectivelyDisabled() {
    return this.#e.isDisabled === !0 || this.isFormDisabled;
  }
  /**
   * {@link isEffectivelyDisabled} flipped on a built element — from the
   * `isDisabled` input (an `update` batch) or a `<fieldset>` change. Not called
   * for a rebuild (`reinit()` reads the state itself) nor before the first build.
   * Apply the disabled state here and leave `isDisabled` out of `update()`.
   * No-op by default.
   */
  disabledChanged(e) {
  }
  // ── required (SPEC §6.6) ──────────────────────────────────────────────────
  /**
   * Whether the value is empty for the `isRequired` input (SPEC §6.6) — nothing selected, no complete range, an
   * empty document. Opt-in: the default `false` never reports a missing value.
   */
  isValueEmpty() {
    return !1;
  }
  /** The `valueMissing` message — return the component's `errors.required` label. Default: generic English. */
  getRequiredMessage() {
    return "Please fill out this field.";
  }
  /** Where the browser anchors the validation bubble (the visible input); `undefined` = the host. */
  getValidityAnchor() {
  }
  /**
   * Re-evaluate `isRequired` after the VALUE changed (SPEC §6.6). Core runs it itself after every flush (an
   * `isRequired` / `isReadonly` / disabled change, a rebuild); the component calls it from its value-change path.
   * A form-associated class whose table has an `isRequired` row gets: `valueMissing` (through
   * {@link setValidityFlag}, so its other flags stay) while required, empty, NOT readonly and NOT effectively
   * disabled (native: a readonly / disabled control is never "missing"); `aria-required` on the internals and
   * `:state(required)` (the native `:required` doesn't match a custom element). No-op otherwise.
   */
  refreshRequired() {
    if (this.constructor.formAssociated !== !0 || !this.#v.has("isRequired") || !this.#j)
      return;
    const e = this.#e.isRequired === !0, n = this.internals;
    if (n) {
      n.ariaRequired = e ? "true" : null;
      try {
        e ? n.states?.add("required") : n.states?.delete("required");
      } catch {
      }
    }
    const s = this.getValidityAnchor();
    this.#Je(e ? s : void 0);
    const i = e && this.#e.isReadonly !== !0 && !this.isEffectivelyDisabled && this.isValueEmpty();
    this.#Ce("valueMissing", i ? this.getRequiredMessage() || "Please fill out this field." : null, i ? s : void 0, "refreshRequired");
  }
  /** The inner element core marked `aria-required` (the validity anchor). */
  #xe;
  /**
   * Focus sits on the inner input, not the host, so the host's `aria-required` is never announced: the anchor gets
   * `aria-required="true"` too — only a native field or a role that supports it (a button doesn't). The previous
   * anchor (a rebuild swapped it, `isRequired` turned off) is cleared.
   */
  #Je(e) {
    const n = e && e !== this && vl(e) ? e : void 0;
    this.#xe && this.#xe !== n && this.#xe.removeAttribute("aria-required"), n && n.setAttribute("aria-required", "true"), this.#xe = n;
  }
  /** After a successful flush: report a flip of the effective disabled state. */
  #Xe(e) {
    const n = this.isEffectivelyDisabled, s = this.#L;
    this.#L = n, !(e || s === void 0 || s === n) && this.disabledChanged(n);
  }
  // ── events & callbacks (SPEC §12.5) ───────────────────────────────────────
  /**
   * Fire an outward notification (SPEC §12.5). The detail gets the component
   * context attached ({@link withContext}: `controller` + `element`
   * non-enumerable, plus {@link eventContext} extras); then the event's
   * `on<Name>` twin — if assigned — is called with that detail object, and
   * finally a typed `CustomEvent` carrying the SAME object is dispatched on the
   * host (per-event overrides from the table, else the {@link dispatch}
   * defaults: bubbles, not composed). A throwing twin is logged and the DOM
   * event still fires. No detail → `{}` + context. Returns `false` when a
   * cancelable event was `preventDefault()`-ed.
   */
  emit(e, n, s) {
    const i = this.#se.get(e), r = n === void 0 || typeof n == "object" && n !== null ? this.withContext(yl(n ?? {})) : n, o = this.#U.get(e);
    if (o)
      try {
        o.call(this, r);
      } catch (a) {
        x(this, "UI", "ELEMENT").error(`${i?.property ?? e} handler threw`, a);
      }
    return wc(this, e, r, {
      bubbles: s?.bubbles ?? i?.bubbles,
      composed: s?.composed ?? i?.composed,
      cancelable: s?.cancelable ?? i?.cancelable
    });
  }
  /**
   * The component's public facade — the object every event detail and every
   * callback `ctx` carries as `controller`. Built once, lazily, by
   * {@link createController}; `undefined` for a component without one.
   */
  get controller() {
    return this.#ve || (this.#A = this.createController(), this.#ve = !0), this.#A;
  }
  /**
   * Build the public facade (once per element). Override to expose the
   * component's imperative API — never the internal engine.
   */
  createController() {
  }
  /**
   * Extra enumerable fields every event detail and {@link withContext} ctx
   * carries — popup components return their presentation flags
   * (`createPresentationContext(...)`). Called per emit, so it reflects the
   * current state. Default: none.
   */
  eventContext() {
  }
  /**
   * Attach the component context to a detail or callback ctx, in place:
   * `controller` + `element` (non-enumerable — `JSON.stringify`/logs see only
   * the data) and the {@link eventContext} extras. Fields already present win.
   */
  withContext(e) {
    return Cc(e, this.controller, this, this.eventContext());
  }
  /**
   * Typed `addEventListener` for a declared event: the handler receives a
   * `CustomEvent<detail>`. Returns an unsubscribe function. Complements the
   * managed `on<Name>` property with the same event object.
   */
  on(e, n, s) {
    const i = n;
    return this.addEventListener(e, i, s), () => this.removeEventListener(e, i, s);
  }
  /**
   * Invoke a `*Callback` input through the one unified protocol (SPEC §12.5):
   * unset → `opts.whenUnset`; the callback is called with a single `ctx`
   * argument and its result is normalized through `Promise.resolve` (so sync OR
   * async callbacks both work); a throw routes to `opts.errorCallback` if given, else
   * re-throws (no silent swallow). The RESULT contract — the discriminated
   * `action`, adjustments, etc. — is the component's; core owns only the
   * plumbing. Correctness that used to drift across per-component hook wrappers
   * lives here once.
   */
  async runCallback(e, n, s) {
    const i = this.#e[e];
    if (typeof i != "function")
      return s.whenUnset;
    try {
      return await Promise.resolve(i(n));
    } catch (r) {
      if (s.errorCallback)
        return s.errorCallback(r);
      throw r;
    }
  }
  // ── internals ─────────────────────────────────────────────────────────────
  #De() {
    this.constructor.hasThemeContext !== !1 && (this.#Q = pc(this, this.#N, (e) => {
      e ? this.setAttribute(Ws, e) : this.removeAttribute(Ws), this.themeChanged(e);
    }));
  }
  /** Write the resolved motion level to `data-motion`: the instance level, else the page level. */
  #Ke() {
    if (!this.isConnected)
      return;
    const e = this.#S;
    e !== "auto" ? (this.getAttribute(le) !== e && this.setAttribute(le, e), this.#ge = !0) : this.#ge && (this.removeAttribute(le), this.#ge = !1);
  }
  /** Re-resolve the theme source while connected (the source is fixed per subscription). */
  #Fe() {
    !this.isConnected || !this.#Q || (this.#Q(), this.#De());
  }
  #Qe(e) {
    for (const n of e) {
      let s;
      try {
        s = Jt(n, null, this).value;
      } catch (i) {
        this.#i(`converter for "${n.configKey}" threw computing its default; using \`default\``, i), s = n.default;
      }
      this.#e[n.configKey] = s, this.#s[n.configKey] = s, n.field && (this[n.field] = s);
    }
  }
  /** Sanity-check the input + event tables once per class; warn (never throw) on mistakes. */
  #Ze(e, n) {
    const s = this.constructor;
    if (li.has(s))
      return;
    li.add(s);
    const i = new Set(Object.getOwnPropertyNames(Z.prototype)), r = /* @__PURE__ */ new Set(), o = /* @__PURE__ */ new Set();
    for (const c of e) {
      r.has(c.configKey) && this.#i(`invalid input table: duplicate configKey "${c.configKey}"`), r.add(c.configKey), c.attribute && (o.has(c.attribute) && this.#i(`invalid input table: duplicate attribute "${c.attribute}"`), o.add(c.attribute)), c.shouldReflect && !c.attribute && this.#i(`invalid input table: "${c.configKey}" has shouldReflect:true but no attribute to reflect to`), c.on !== void 0 && !Sl.has(c.on) && this.#i(`invalid input table: "${c.configKey}" has on: ${tn(c.on)} (expected 'update' | 'reinit' | 'none'); treated as 'update'`), i.has(c.configKey) && !ui.has(c.configKey) && this.#i(`invalid input table: configKey "${c.configKey}" hides BlissElement's own "${c.configKey}" — rename the input`);
      const u = Cl(this, c.configKey);
      if (u && this.#i(`invalid input table: "${c.configKey}" is also a ${u} on ${s.name || "the component class"} — the input's accessor replaces it, so it never runs; drop it (live state goes in the row's getLiveValue)`), c.getLiveValue !== void 0 && typeof c.getLiveValue != "function" && this.#i(`invalid input table: "${c.configKey}" has a getLiveValue that is not a function; the getter returns the stored value`), typeof c.getLiveValue == "function" && c.on === "none" && this.#i(`invalid input table: "${c.configKey}" has getLiveValue but on: 'none' — a write never reaches the component, so the live getter ignores it; use on: 'update' (or a plain getter for read-only state)`), c.default !== void 0 && c.converter?.fromAttribute) {
        let d;
        try {
          d = c.converter.fromAttribute(null, pl, c.attribute ?? c.configKey);
        } catch {
          d = void 0;
        }
        d != null && !gl(d, c.default) && this.#i(`invalid input table: "${c.configKey}" declares default ${tn(c.default)}, but its converter resolves a missing attribute to ${tn(d)} — the default never applies. Make the converter's default match (e.g. toBool('default-true'), toEnum(values, { default })) or drop default`);
      }
      c.shouldReflect && !c.converter?.toAttribute && this.#i(`invalid input table: "${c.configKey}" has shouldReflect:true but its converter has no toAttribute`), c.attribute === "disabled" && !c.shouldReflect && s.formAssociated && this.#i(`invalid input table: "${c.configKey}" (attribute "disabled") must have shouldReflect:true on a form-associated element — otherwise clearing it by property leaves the element disabled`);
    }
    const a = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Map();
    for (const c of n) {
      if (a.has(c.name) && this.#i(`invalid event table: duplicate event "${c.name}"`), a.add(c.name), /^[a-z][a-z0-9-]*$/.test(c.name) || this.#i(`invalid event table: event "${c.name}" should be lowercase kebab-case (e.g. "date-select")`), kl.test(c.name) && this.#i(`invalid event table: event "${c.name}" reuses a composed native event name — prefix the domain (e.g. "node-${c.name}")`), c.property) {
        const u = l.get(c.property);
        u !== void 0 && u !== c.name ? this.#i(`invalid event table: events "${u}" and "${c.name}" both declare property "${c.property}"`) : l.set(c.property, c.name);
      }
      c.property && r.has(c.property) && this.#i(`invalid event table: event "${c.name}" property "${c.property}" collides with an input configKey`);
    }
  }
  /**
   * Input / table validation warning, logged through this element's instance
   * logger (`INIT` category, else the bundle's first; `CORE:ELEMENT` when the
   * tag has no bundle). Visible at the default `warn` level; silenced like any
   * other line by `disableLogging()`.
   */
  #i(e, ...n) {
    x(this, "INIT", "ELEMENT").warn(e, ...n);
  }
  /**
   * A written value was refused (SPEC §6): warn as before, hand it to the running
   * `setProperties()`, and fire `input-rejected` (+ `onInputRejected`) — synchronously, so
   * `el.x = bad` has been reported when the assignment returns. A rejection during the
   * constructor (a value assigned before upgrade) fires on the next microtask instead: the
   * subclass's fields, `createController()` and listeners aren't there yet.
   */
  #D(e, n, ...s) {
    this.#i(n, ...s), this.#q?.push(e);
    const i = () => {
      this.emit(_l, e);
    };
    this.#pe ? queueMicrotask(i) : i();
  }
  /**
   * Take a value assigned before upgrade (an own data property shadowing the
   * accessor about to be installed) off the instance, so it can be re-applied
   * through that accessor.
   */
  #Ee(e) {
    if (!Object.prototype.hasOwnProperty.call(this, e))
      return { had: !1 };
    const n = this[e];
    return delete this[e], { had: !0, value: n };
  }
  #et(e) {
    for (const n of e) {
      const s = n.configKey, i = this.#Ee(s);
      if (Object.defineProperty(this, s, {
        configurable: !0,
        enumerable: !0,
        get: typeof n.getLiveValue == "function" ? () => this.#nt(n) : () => this.#e[s],
        set: (r) => this.#Ie(n, r)
      }), i.had && this.#Ie(n, i.value) && n.attribute) {
        const r = this.getAttribute(n.attribute);
        r !== null && (this.#Y ??= /* @__PURE__ */ new Map()).set(s, r);
      }
    }
  }
  /**
   * Install the `on<Name>` twin property per event. It holds a plain function
   * that {@link emit} calls with the event detail (not the `CustomEvent`) —
   * the config-style twin of the DOM event. Not a listener: listeners use
   * `addEventListener` / {@link on}.
   */
  #tt(e) {
    for (const n of e) {
      const s = n.property;
      if (!s)
        continue;
      const i = n.name, r = this.#Ee(s);
      Object.defineProperty(this, s, {
        configurable: !0,
        enumerable: !0,
        get: () => this.#U.get(i) ?? null,
        set: (o) => {
          typeof o == "function" ? this.#U.set(i, o) : o == null ? this.#U.delete(i) : this.#i(`rejected ${s}: expected a function or null; keeping the previous handler`, o);
        }
      }), r.had && (this[s] = r.value);
    }
  }
  /**
   * Getter for an input with `getLiveValue` (SPEC §4.1): the live state once the
   * element has built, else the stored value. The stored (assigned) value wins
   * while this input's write is staged but not applied yet, after a failed
   * `reinit()`, and whenever `getLiveValue` returns `undefined`.
   */
  #nt(e) {
    const n = e.configKey;
    if (!this.#j || this.#$ || this.#E !== null && n in this.#E || this.#_ !== null && n in this.#_)
      return this.#e[n];
    const s = e.getLiveValue(this);
    return s === void 0 ? this.#e[n] : s;
  }
  /** Stage a JS-assigned value; `false` when the converter rejected it (warned, previous value kept). */
  #Ie(e, n) {
    if (n === void 0) {
      const i = Jt(e, null, this);
      return this.#a.delete(e.configKey), this.#Ae(e, i, !0), !0;
    }
    const s = ht(e, n);
    return s ? (this.#a.add(e.configKey), this.#Ae(e, s, !0), !0) : (this.#D({ configKey: e.configKey, value: n, kept: this.#e[e.configKey], source: "property" }, `rejected invalid value for property "${e.configKey}"; keeping previous value`, "got:", n), !1);
  }
  /** Reflect a just-staged property value to its attribute, if the row asks for it. */
  #_e(e, n) {
    const { attribute: s, converter: i } = e;
    if (!e.shouldReflect || !s || !i?.toAttribute)
      return;
    let r;
    try {
      r = i.toAttribute(n);
    } catch (o) {
      this.#i(`converter for "${e.configKey}" threw serialising it to attribute ${s}; attribute left as it was`, o);
      return;
    }
    this.#Se(s, () => {
      r === null ? this.removeAttribute(s) : this.setAttribute(s, r);
    });
  }
  /**
   * Stage an explicitly set input (property → reflected; attribute → already
   * there), then the values its `getBatchValuesCallback` returns into the same
   * batch (SPEC §6.2).
   */
  #Ae(e, n, s = !1) {
    (this.#W ??= /* @__PURE__ */ new Set()).add(e.configKey), this.#je(n), s && this.#_e(e, n.value), e.getBatchValuesCallback && this.#st(e, n.value);
  }
  #st(e, n) {
    let s;
    try {
      s = e.getBatchValuesCallback(n, this.#s);
    } catch (i) {
      this.#i(`getBatchValuesCallback of "${e.configKey}" threw; no other inputs set`, i);
      return;
    }
    if (s)
      for (const [i, r] of Object.entries(s)) {
        const o = this.#v.get(i);
        if (!o || i === e.configKey) {
          this.#i(`getBatchValuesCallback of "${e.configKey}" returned ${o ? "its own key" : "unknown input"} "${i}"; skipped`);
          continue;
        }
        if (this.#W?.has(i))
          continue;
        const a = ht(o, r);
        if (!a) {
          this.#i(`getBatchValuesCallback of "${e.configKey}" returned an invalid value for "${i}"; skipped`, r);
          continue;
        }
        this.#je(a), this.#f ? this.#_e(o, a.value) : (this.#g ??= /* @__PURE__ */ new Set()).add(o);
      }
  }
  /** Write our own attribute `name` without its `attributeChangedCallback` feeding it back in. */
  #Se(e, n) {
    const s = this.#re;
    this.#re = e;
    try {
      n();
    } finally {
      this.#re = s;
    }
  }
  /** Stage a BASE write; the effective value is the base unless a responsive rule wins (SPEC §6.7). */
  #je(e) {
    this.#s[e.configKey] = e.value, this.#ze(e, this.#Ve(e.configKey));
  }
  /** Write an effective value (getter / `config` / field) and queue it per the input's `on`. */
  #ze(e, n) {
    this.#e[e.configKey] = n, e.field && (this[e.field] = n), e.on !== "none" && (e.on === "reinit" && (this.#O = !0), (this.#E ??= {})[e.configKey] = n, this.#ie.schedule(this.#ye));
  }
  // ── responsive internals (SPEC §6.7) ──────────────────────────────────────
  /** Responsive rules apply only to elements with an input table (nothing to set otherwise). */
  #Be() {
    return this.#v.size > 0;
  }
  /**
   * The effective value of `key`: instance rule > explicit instance value > page
   * rule (unless an instance rule opted out) > base.
   */
  #Ve(e) {
    return e in this.#c ? this.#c[e] : !this.#a.has(e) && !this.#w && e in this.#u ? this.#u[e] : this.#s[e];
  }
  /**
   * Log a responsive problem once per element — or once per PAGE when it is about the
   * page-wide rules (`window.components.responsive*`), which every element reads.
   */
  #it(e, ...n) {
    const i = e.startsWith("window.components.responsive") ? N(H("responsive-page-warnings"), () => /* @__PURE__ */ new Set()) : this.#I ??= /* @__PURE__ */ new Set();
    i.has(e) || (i.add(e), this.#i(e, ...n));
  }
  /**
   * The `responsive` attribute (JSON) → the instance map, through the standard JSON
   * converter: absent / blank / `null` → no map; malformed or not a map → warn and keep
   * the previous map.
   */
  #rt(e) {
    let n = !1;
    const s = ml.fromAttribute(e, this, Oe, () => {
      n = !0;
    });
    if (n) {
      this.#D({ configKey: "responsive", attribute: Oe, value: e, reason: 'expected a JSON object { "device"?, "breakpoint"?, "container"? }', kept: this.responsive, source: "attribute" }, `rejected invalid value for attribute ${Oe}="${e}" (a JSON object { "device"?, "breakpoint"?, "container"? }); keeping previous value`);
      return;
    }
    this.responsive = s ?? null;
  }
  /** What {@link mergeResponsiveRule} / {@link mergeResponsiveMap} need from this element. */
  #ot() {
    return {
      getInput: (e) => this.#v.get(e),
      base: this.#s,
      isFormAssociated: !!this.constructor.formAssociated,
      warn: (e, ...n) => this.#it(e, ...n)
    };
  }
  /** Call a rule callback; a throw is logged and counts as `undefined`. */
  #Oe(e, n, s) {
    try {
      return e(n);
    } catch (i) {
      x(this, "INIT", "ELEMENT").error(`${s} threw; ignored`, i);
      return;
    }
  }
  /**
   * Re-evaluate every responsive layer (SPEC §6.7) and stage the keys whose
   * EFFECTIVE value changed — one batch through the normal pipeline (update /
   * reinit per `on`), never reflected, never explicit. Unchanged result → nothing
   * staged. Runs on an environment flip (plus continuous width changes while a
   * callback layer applies), a rule change (instance or page), and at
   * every flush (base changes re-run the callbacks; the first build gets the rules).
   */
  #ne() {
    if (this.#l || !this.#Be())
      return;
    const e = this.localName, n = Zt(e), s = !!(this.#r || this.#o) || fl(n), i = !!(this.#o || n.globalCallback || n.tagCallback), r = Object.keys(this.#c).length > 0 || Object.keys(this.#u).length > 0, o = i || cl(this.#r, n.globalMap, n.tagMap);
    if (this.#at(s, i, o), !s && !r)
      return;
    const a = {}, l = {};
    let c = !1;
    if (s) {
      const d = this.#ot(), h = $e(), g = bt(h);
      Number.isNaN(this.#b) && (this.#b = this.offsetWidth);
      const m = this.#b, k = Us(this, m);
      this.#p = k;
      const b = { breakpoint: h.breakpoint, container: k, device: g }, v = {
        env: h,
        deviceClass: g,
        breakpoint: h.breakpoint,
        container: k,
        width: m,
        element: this,
        component: e,
        config: Object.freeze({ ...this.#s })
      };
      if (this.#r && en(d, this.#r, b, `<${e}> responsive`, a) && (c = !0), this.#o) {
        const E = `<${e}> responsiveCallback`;
        lt(d, this.#Oe(this.#o, v, E), E, a) && (c = !0);
      }
      if (!c) {
        if (n.globalMap && en(d, n.globalMap, b, "window.components.responsive", l, !0), n.globalCallback) {
          const E = "window.components.responsiveCallback";
          lt(d, this.#Oe(n.globalCallback, v, E), E, l, !0);
        }
        if (n.tagMap && en(d, n.tagMap, b, `window.components['${e}'].responsive`, l), n.tagCallback) {
          const E = `window.components['${e}'].responsiveCallback`;
          lt(d, this.#Oe(n.tagCallback, v, E), E, l);
        }
      }
    }
    const u = /* @__PURE__ */ new Set([
      ...Object.keys(this.#c),
      ...Object.keys(this.#u),
      ...Object.keys(a),
      ...Object.keys(l)
    ]);
    this.#c = a, this.#u = l, this.#w = c;
    for (const d of u) {
      const h = this.#v.get(d);
      if (!h)
        continue;
      const g = this.#Ve(d);
      Ln(g, this.#e[d]) || this.#ze({ configKey: d, field: h.field, on: h.on ?? "update" }, g);
    }
  }
  /**
   * Observe the environment only while connected AND some rule layer is set (opt-in,
   * no cost otherwise): the discrete channel for any layer, plus the continuous
   * viewport channel (throttled) while a CALLBACK layer applies — a callback may
   * test `env.viewportWidth`, which moves between breakpoint lines. Maps are keyed
   * by device class / breakpoint — both discrete — so they stay on the discrete channel.
   */
  #at(e, n, s) {
    const i = this.isConnected && !this.#l;
    s && e && i ? this.#x ??= zs(this, (r) => {
      this.#b = r.width, (this.#o || Zt(this.localName).globalCallback || Zt(this.localName).tagCallback || Us(this, r.width) !== this.#p) && this.#ne();
    }, { shouldFireImmediately: !1 }) : this.#x && (this.#x(), this.#x = void 0, this.#b = Number.NaN), e && i ? this.#h ??= Fs(() => this.#ne(), { shouldFireImmediately: !1 }) : this.#h && (this.#h(), this.#h = void 0), n && i ? this.#t ??= js(() => this.#ne(), { shouldFireImmediately: !1 }) : this.#t && (this.#t(), this.#t = void 0);
  }
  /** Drop the page-rule and environment subscriptions (disconnect / destroy). */
  #He() {
    this.#C?.(), this.#C = void 0, this.#h?.(), this.#h = void 0, this.#t?.(), this.#t = void 0, this.#x?.(), this.#x = void 0, this.#b = Number.NaN;
  }
  /** Cancel any queued microtask and flush pending changes synchronously now. */
  #he() {
    this.#oe || (this.#ie.cancel(), this.#Ue());
  }
  #Ue() {
    if (this.#l) {
      this.#E = null, this.#O = !1, this.#Re();
      return;
    }
    if (!this.isConnected || this.#Me() || this.#oe)
      return;
    this.#P = !0, this.#ne(), this.#ie.cancel();
    const e = this.#$, n = this.#O || e, s = this.#_ ? { ...this.#_, ...this.#E ?? {} } : this.#E;
    if (this.#_ = null, this.#O = !1, this.#E = null, s)
      for (const i of Object.keys(s))
        s[i] = this.#e[i];
    if (this.#g) {
      for (const i of this.#g)
        this.#W?.has(i.configKey) || this.#_e(i, this.#s[i.configKey]);
      this.#g = null;
    }
    this.#W = null, this.#oe = !0;
    try {
      n ? this.reinit() : s && Object.keys(s).length > 0 && this.update(s);
    } catch (i) {
      throw n ? this.#$ = !0 : s && (this.#_ = s), i;
    } finally {
      this.#oe = !1, this.#Re();
    }
    this.#$ = !1, n && (this.#j = !0);
    try {
      this.#Xe(n), this.refreshRequired(), !n && s && "icons" in s && this.#j && this.iconsChanged !== Z.prototype.iconsChanged && this.iconsChanged();
    } finally {
      e && this.#Te();
    }
  }
  /** Resolve everyone awaiting {@link whenSettled} for the flush that just ran. */
  #Re() {
    if (this.#G.length === 0)
      return;
    const e = this.#G;
    this.#G = [];
    for (const n of e)
      n();
  }
}
Z = us;
function di(t, e, n) {
  typeof customElements > "u" || customElements.get(t) || customElements.define(t, e, n);
}
const Et = Object.freeze({ isRejected: !0 }), ds = Object.freeze({ isRejected: !1, hasValue: !1 });
function An(t) {
  return t === !1 ? Et : t === void 0 ? ds : { isRejected: !1, hasValue: !0, value: t };
}
function On(t, e, n) {
  x(n, "UI", "ELEMENT").error(`${t} threw — treated as reject`, e);
}
async function Ll(t, e, n = "before*Callback", s = e) {
  if (typeof t != "function")
    return ds;
  try {
    return An(await t(e));
  } catch (i) {
    return On(n, i, s), Et;
  }
}
function Tl(t, e, n = "before*Callback", s = e) {
  if (typeof t != "function")
    return ds;
  let i;
  try {
    i = t(e);
  } catch (r) {
    return On(n, r, s), Et;
  }
  return i && typeof i.then == "function" ? Promise.resolve(i).then((r) => An(r), (r) => (On(n, r, s), Et)) : An(i);
}
const fi = (t) => typeof t == "function" ? t() : t;
function Il(t, e) {
  const { methods: n = [], state: s = {}, writable: i = [], emptyResults: r = {} } = Array.isArray(e) ? { methods: e } : e, o = () => (typeof t == "function" ? t() : t) ?? null, a = {};
  for (const l of n)
    a[l] = (...c) => {
      const u = o(), d = u?.[l];
      return typeof d != "function" ? r[l]?.() : d.apply(u, c);
    };
  for (const [l, c] of Object.entries(s))
    Object.defineProperty(a, l, {
      enumerable: !0,
      get: () => {
        const u = o();
        return u ? u[l] : fi(c);
      }
    });
  for (const l of i)
    Object.defineProperty(a, l, {
      enumerable: !0,
      get: () => {
        const c = o();
        return c ? c[l] : fi(s[l] ?? null);
      },
      set: (c) => {
        const u = o();
        u && (u[l] = c);
      }
    });
  return Object.freeze(a);
}
const Al = "@keenmate/web-components-core:loader", Ol = "renderLoadingCallback";
function no() {
  return N(Al, () => ({ callback: void 0 }));
}
function so() {
  const t = no();
  _e(Ol, {
    get: () => t.callback,
    set: (e) => {
      t.callback = typeof e == "function" ? e : void 0;
    }
  });
}
function Rl() {
  so();
  const t = typeof window < "u" ? window.components?.renderLoadingCallback : no().callback;
  return typeof t == "function" ? t : void 0;
}
function hi(t, e, n) {
  n === null ? t.removeAttribute(e) : t.setAttribute(e, n);
}
function $l(t, e, n, s) {
  const { label: i, prefix: r } = s, o = e.getAttribute("role"), a = e.getAttribute("aria-label");
  e.setAttribute("role", "status"), i ? e.setAttribute("aria-label", i) : e.removeAttribute("aria-label");
  const l = new Set(Array.from(e.childNodes)), c = () => Array.from(e.childNodes).filter((v) => !l.has(v)), u = (v) => {
    for (const E of v)
      E.parentNode?.removeChild(E);
  }, d = "renderLoadingCallback" in s ? s.renderLoadingCallback : t.renderLoadingCallback;
  let h, g = !1;
  const m = [
    { cb: typeof d == "function" ? d : void 0, name: "renderLoadingCallback" },
    { cb: Rl(), name: "window.components.renderLoadingCallback" }
  ];
  for (const { cb: v, name: E } of m)
    if (v) {
      try {
        const $ = v({ component: t.localName, context: n, containerElement: e, element: t, label: i });
        typeof $ == "function" && (h = $), g = !0;
      } catch ($) {
        x(t, "UI", "ELEMENT").error(`${E} threw — drawing the default loader`, $), u(c());
      }
      break;
    }
  if (!g) {
    const E = e.ownerDocument.createElement("span");
    E.className = `${r}__loader`, E.setAttribute("aria-hidden", "true"), e.appendChild(E);
  }
  const k = c();
  let b = !1;
  return () => {
    if (!b) {
      b = !0;
      try {
        h?.();
      } catch (v) {
        x(t, "UI", "ELEMENT").error("loader cleanup threw", v);
      }
      u(k), hi(e, "role", o), hi(e, "aria-label", a);
    }
  };
}
function Ml(t, e) {
  if (typeof window > "u" || typeof customElements > "u")
    return;
  const n = customElements.get(t);
  if (!n || n === e)
    return;
  const s = window.components?.[t];
  return s && typeof s.register == "function" ? s : void 0;
}
function Nl(t) {
  try {
    return t.version();
  } catch {
    return "unknown";
  }
}
function Pl(t) {
  return {
    enableLogging: (e) => t.enableLogging(e),
    disableLogging: () => t.disableLogging(),
    setLogLevel: (e) => t.setLogLevel(e),
    resetLogging: () => t.resetLogging(),
    setCategoryLevel: (e, n) => t.setCategoryLevel(e, n),
    getCategories: () => [...t.LOGGING_CATEGORIES]
  };
}
function Dl(t, e, n) {
  const { config: s, logging: i, shouldAutoDefine: r = !0 } = n, o = Ml(t, e);
  if (o)
    return x(null, "INIT", "ELEMENT").warn(`<${t}> is already registered (version ${Nl(o)}); a second copy (version ${s.version}) was ignored — the page loads this component twice`), o;
  i && xa(t, i);
  const a = {
    version: () => s.version,
    config: s,
    ...i ? { logging: Pl(i) } : {},
    register: () => di(t, e),
    getInstances: () => Fr(t)
  };
  let l = a;
  if (typeof window < "u") {
    const c = window.components ??= {}, u = c[t];
    u && typeof u == "object" && (i || delete u.logging, l = Object.assign(u, a)), ci(l, t), ni(l, t), c[t] = l, ur(), so(), zt(), Kr(), Ft(), Zr();
  } else
    ci(l, t), ni(l, t);
  return r && di(t, e), l;
}
const pi = "--km-exit-height";
function gi(t) {
  const e = (t ?? "").trim(), n = parseFloat(e);
  return Number.isFinite(n) ? e.endsWith("ms") ? n : n * 1e3 : 0;
}
const sn = (t) => (t ?? "").split(",").map((e) => e.trim());
function Kl(t) {
  if (typeof getComputedStyle != "function")
    return 0;
  const e = getComputedStyle(t), n = sn(e.animationName), s = sn(e.animationDuration), i = sn(e.animationDelay);
  let r = 0;
  return n.forEach((o, a) => {
    if (!o || o === "none")
      return;
    const l = gi(s[a % s.length]);
    l <= 0 || (r = Math.max(r, l + gi(i[a % i.length])));
  }), r;
}
function Fl(t, e) {
  const n = Array.isArray(t) ? [...t] : [t], s = e.shouldSetInert ?? !0, i = n.filter((b) => typeof HTMLElement < "u" && b instanceof HTMLElement), r = new Map(i.map((b) => [b, b.inert]));
  if (e.shouldSetHeightVar) {
    const b = i.map((v) => v.getBoundingClientRect().height);
    i.forEach((v, E) => v.style.setProperty(pi, `${b[E]}px`));
  }
  const o = new Map(n.map((b) => [b, typeof e.className == "function" ? e.className(b) : e.className]));
  for (const b of n)
    b.classList.add(o.get(b));
  if (s)
    for (const b of i)
      b.inert = !0;
  let a;
  const l = new Promise((b) => a = b);
  let c = !1, u;
  const d = /* @__PURE__ */ new Set(), h = (b) => {
    b.target === b.currentTarget && (d.delete(b.currentTarget), d.size === 0 && m(!0));
  }, g = () => {
    if (s)
      for (const b of i)
        b.inert = r.get(b) ?? !1;
    if (e.shouldSetHeightVar)
      for (const b of i)
        b.style.removeProperty(pi);
  };
  function m(b) {
    if (!c) {
      c = !0, u !== void 0 && clearTimeout(u);
      for (const v of n)
        v.removeEventListener("animationend", h);
      if (b) {
        const { doneCallback: v } = e;
        v && G(v, { source: n[0] ?? null, message: "animateOut doneCallback threw" });
      } else
        for (const v of n)
          v.classList.remove(o.get(v));
      g(), a(b);
    }
  }
  let k = 0;
  for (const b of n) {
    const v = Kl(b);
    v <= 0 || (k = Math.max(k, v), d.add(b), b.addEventListener("animationend", h));
  }
  return d.size === 0 ? m(!0) : u = setTimeout(() => m(!0), k + 50), { cancel: () => m(!1), finished: l };
}
const mi = /* @__PURE__ */ new WeakMap();
function jl(t, e, n = {}) {
  const s = mi.get(t), i = "memoKey" in n && n.memoKey !== void 0;
  if (i && s?.hasKey && Object.is(s.key, n.memoKey))
    return s.kind;
  const r = typeof e == "function" ? e() : e;
  let o, a = null;
  return r === !1 ? (o = "hidden", t.replaceChildren(), t.hidden = !0) : (t.hidden = !1, r == null ? (o = "default", n.renderDefault ? n.renderDefault(t) : t.replaceChildren()) : typeof r == "string" ? (o = "custom", a = r, s?.kind === "custom" && s.html === r || (t.innerHTML = r)) : (o = "custom", (t.firstChild !== r || t.childNodes.length !== 1) && t.replaceChildren(r))), mi.set(t, { key: n.memoKey, hasKey: i, kind: o, html: a }), o;
}
const zl = {
  modalBackdrop: "var(--base-z-modal-backdrop, 6000)"
}, Bl = {
  mobile: "fullscreen",
  tablet: "floating",
  desktop: "floating"
};
function Vl(t, e, n = {}) {
  if (t !== "auto")
    return t;
  const s = bt(e);
  return n[s] ?? Bl[s];
}
function Hl(t) {
  return {
    presentation: t,
    isFullscreen: t === "fullscreen",
    isModal: t === "modal"
  };
}
const io = ["position", "top", "left", "right", "width", "overflow", "padding-right"], ro = ["overflow-x"], Ul = "km-scroll-lock";
function _t() {
  return N(Ul, () => ({ count: 0, saved: null }));
}
function Wl(t) {
  const e = t.ownerDocument.defaultView, n = e?.scrollX ?? 0, s = e?.scrollY ?? 0, i = {};
  for (const c of io)
    i[c] = t.style.getPropertyValue(c);
  const r = t.ownerDocument.documentElement, o = {};
  for (const c of ro)
    o[c] = r.style.getPropertyValue(c);
  _t().saved = { scrollX: n, scrollY: s, style: i, body: t, rootStyle: o };
  const a = r.clientWidth;
  t.style.setProperty("position", "fixed"), t.style.setProperty("top", `${-s}px`), t.style.setProperty("left", `${-n}px`), t.style.setProperty("right", "0"), t.style.setProperty("width", "100%"), t.style.setProperty("overflow", "hidden"), r.style.setProperty("overflow-x", "hidden");
  const l = a > 0 ? r.clientWidth - a : 0;
  if (l > 0 && e) {
    const c = parseFloat(e.getComputedStyle(t).paddingRight) || 0;
    t.style.setProperty("padding-right", `${c + l}px`);
  }
}
function Gl(t) {
  const e = _t(), n = e.saved;
  if (e.saved = null, !n)
    return;
  const s = n.body ?? t;
  for (const r of io) {
    const o = n.style[r];
    o ? s.style.setProperty(r, o) : s.style.removeProperty(r);
  }
  if (n.rootStyle) {
    const r = s.ownerDocument.documentElement;
    for (const o of ro) {
      const a = n.rootStyle[o];
      a ? r.style.setProperty(o, a) : r.style.removeProperty(o);
    }
  }
  const i = t.ownerDocument.defaultView;
  try {
    i?.scrollTo({ left: n.scrollX, top: n.scrollY, behavior: "instant" });
  } catch {
  }
}
function Yl() {
  if (typeof document > "u" || !document.body)
    return () => {
    };
  const t = _t();
  return t.count === 0 && Wl(document.body), t.count++, $t(() => {
    const e = _t();
    e.count = Math.max(0, e.count - 1), e.count === 0 && typeof document < "u" && document.body && Gl(document.body);
  });
}
function ql(t) {
  const n = (t.ownerDocument?.defaultView ?? (typeof window < "u" ? window : null))?.visualViewport ?? null;
  if (!n)
    return () => {
    };
  const s = { height: t.style.height, top: t.style.top }, i = ir(() => {
    n.scale === 1 && (t.style.height = `${n.height}px`, t.style.top = `${n.offsetTop}px`);
  }), r = () => i.schedule();
  return n.addEventListener("resize", r), n.addEventListener("scroll", r), r(), () => {
    n.removeEventListener("resize", r), n.removeEventListener("scroll", r), i.cancel(), t.style.height = s.height, t.style.top = s.top;
  };
}
const Jl = () => N(H("back-entry"), () => ({ isPushed: !1, pendingBack: null, onBack: null, listener: null, savedRestoration: null }));
function rn(t) {
  t.listener && window.removeEventListener("popstate", t.listener), t.listener = null;
}
function Xl(t) {
  !("scrollRestoration" in history) || t.savedRestoration !== null || (t.savedRestoration = history.scrollRestoration, history.scrollRestoration = "manual");
}
function bi(t) {
  setTimeout(() => {
    t.savedRestoration === null || t.isPushed || (history.scrollRestoration = t.savedRestoration, t.savedRestoration = null);
  }, 0);
}
function Ql(t) {
  if (typeof window > "u" || typeof history > "u")
    return () => {
    };
  const e = Jl();
  e.pendingBack !== null && (clearTimeout(e.pendingBack), e.pendingBack = null), e.isPushed || (Xl(e), history.pushState({ kmBackEntry: !0 }, ""), e.isPushed = !0), e.onBack = t, rn(e);
  const n = () => {
    rn(e), e.isPushed = !1, bi(e);
    const i = e.onBack;
    e.onBack = null, i?.();
  };
  e.listener = n, window.addEventListener("popstate", n);
  let s = !1;
  return () => {
    s || (s = !0, e.onBack === t && (e.onBack = null, rn(e), !(!e.isPushed || e.pendingBack !== null) && (e.pendingBack = setTimeout(() => {
      e.pendingBack = null, !(e.onBack || !e.isPushed) && (e.isPushed = !1, window.addEventListener("popstate", () => bi(e), { once: !0 }), history.back());
    }, 0))));
  };
}
const on = (t) => !!t && t !== "none";
let vi;
function Zl() {
  return vi ??= typeof CSS < "u" && !!CSS.supports && CSS.supports("-webkit-backdrop-filter", "none"), vi;
}
const eu = /\b(paint|layout|strict|content)\b/;
function oo(t) {
  const e = t, n = [];
  for (const s of ["transform", "translate", "scale", "rotate", "perspective"])
    on(e[s]) && n.push(`${s}: ${e[s]}`);
  return Zl() || (on(e.filter) && n.push(`filter: ${e.filter}`), on(e.backdropFilter) && n.push(`backdrop-filter: ${e.backdropFilter}`)), e.willChange && /transform|translate|scale|rotate|perspective|filter/.test(e.willChange) && n.push(`will-change: ${e.willChange}`), e.contain && eu.test(e.contain) && n.push(`contain: ${e.contain}`), e.contentVisibility === "auto" && n.push("content-visibility: auto"), n;
}
function tu(t) {
  let e = yi(t);
  for (; e && !(e === document.body || e === document.documentElement); ) {
    if (oo(getComputedStyle(e)).length > 0)
      return e;
    if (nu(e))
      break;
    e = yi(e);
  }
  return window;
}
function yi(t) {
  return t.assignedSlot ?? te(t);
}
function nu(t) {
  try {
    return t.matches(":modal") || t.matches(":popover-open");
  } catch {
    return !1;
  }
}
function su(t) {
  const e = getComputedStyle(t), n = oo(e), s = e.containerType;
  return s && s !== "normal" && n.push(`container-type: ${s}`), n.join("; ");
}
function iu(t, e = {}) {
  const n = [];
  let s, i = !1;
  (e.shouldLockScroll ?? !0) && n.push(Yl()), (e.shouldFitToVisibleViewport ?? !0) && n.push(ql(t));
  const r = () => {
    !e.backCallback || i || (s = Ql(() => e.backCallback()));
  };
  if (r(), (e.shouldCheckContainingBlock ?? !0) && typeof window < "u" && t.isConnected) {
    const o = tu(t);
    if (o !== window && o instanceof Element) {
      const a = t.getRootNode(), l = e.logSource ?? (a instanceof ShadowRoot ? a.host : t), c = o.id ? `#${o.id}` : "", u = su(o);
      x(l, "UI", "ELEMENT").warn(`the full-screen sheet is trapped in <${o.tagName.toLowerCase()}${c}>${u ? ` (${u})` : ""} instead of covering the screen: an ancestor with transform / perspective / filter / backdrop-filter / will-change makes position: fixed relative to it. Move the component out of it or drop the property.`);
    }
  }
  return {
    rearmBack: r,
    end() {
      if (!i) {
        i = !0, s?.(), s = void 0;
        for (const o of n.reverse())
          o();
      }
    },
    get isEnded() {
      return i;
    }
  };
}
const Rn = "data-km-announcer", ru = 50, ou = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;", an = /* @__PURE__ */ new WeakMap();
function au(t, e) {
  const n = t.body.querySelector(`:scope > [${Rn}="${e}"]`);
  if (n)
    return n;
  const s = t.createElement("div");
  return s.setAttribute(Rn, e), e === "polite" && s.setAttribute("role", "status"), s.setAttribute("aria-live", e), s.setAttribute("aria-atomic", "true"), s.style.cssText = ou, t.body.append(s), s;
}
function ao(t, e = {}) {
  const n = e.document ?? (typeof document < "u" ? document : void 0);
  if (!n?.body || !t)
    return;
  const s = au(n, e.politeness === "assertive" ? "assertive" : "polite"), i = an.get(s);
  i !== void 0 && clearTimeout(i), s.textContent = "", an.set(s, setTimeout(() => {
    an.delete(s), s.textContent = t;
  }, ru));
}
function Me() {
  let t = typeof document < "u" ? document.activeElement : null;
  for (; t?.shadowRoot?.activeElement; )
    t = t.shadowRoot.activeElement;
  return t;
}
const cu = 'a[href], area[href], button, input, select, textarea, iframe, summary, [tabindex], [contenteditable]:not([contenteditable="false"]), audio[controls], video[controls]';
function lu(t) {
  if (!(t instanceof HTMLElement) || !t.matches(cu) || t.disabled || t instanceof HTMLInputElement && t.type === "hidden" || t.tabIndex < 0 || t.closest("[inert]"))
    return !1;
  const e = t.checkVisibility;
  return !(typeof e == "function" && !e.call(t, { visibilityProperty: !0 }));
}
function ki(t) {
  if (t.shadowRoot)
    return [...t.shadowRoot.children];
  if (t instanceof HTMLSlotElement) {
    const e = t.assignedElements({ flatten: !0 });
    return e.length ? e : [...t.children];
  }
  return [...t.children];
}
function cn(t) {
  const e = [], n = (i) => {
    if (!i.hasAttribute("inert")) {
      lu(i) && e.push(i);
      for (const r of ki(i))
        n(r);
    }
  }, s = t instanceof ShadowRoot ? [...t.children] : ki(t);
  for (const i of s)
    n(i);
  return e;
}
function uu(t, e) {
  for (let n = e; n; ) {
    if (n === t)
      return !0;
    const s = n.assignedSlot;
    s ? n = s : n.parentNode instanceof ShadowRoot ? n = n.parentNode.host : n = n.parentNode;
  }
  return !1;
}
function du(t, e) {
  const n = [], s = new Set(e.filter(Boolean)), i = t.ownerDocument.body;
  for (let r = t; r !== i; ) {
    const o = r.parentNode;
    if (!o)
      break;
    for (const a of o.children)
      a === r || s.has(a) || a.hasAttribute("inert") || a.localName === "style" || a.localName === "script" || a.localName === "template" || a.hasAttribute(Rn) || (a.setAttribute("inert", ""), n.push(a));
    if (o instanceof ShadowRoot)
      r = o.host;
    else if (o instanceof Element)
      r = o;
    else
      break;
  }
  return () => {
    for (const r of n)
      r.removeAttribute("inert");
  };
}
function fu(t, e = {}) {
  let n = !1;
  if (typeof document > "u" || !t.isConnected)
    return {
      release() {
        n = !0;
      },
      get isReleased() {
        return n;
      }
    };
  const s = Me(), i = e.returnFocusTo !== void 0 ? e.returnFocusTo : s instanceof HTMLElement ? s : null, r = e.shouldMakeBackgroundInert ?? !0 ? du(t, e.keepInteractive ?? []) : () => {
  };
  let o = !1;
  const a = () => {
    t.hasAttribute("tabindex") || (t.setAttribute("tabindex", "-1"), o = !0), t.focus({ preventScroll: !0 });
  }, l = (c) => {
    if (c.key !== "Tab" || c.defaultPrevented || c.altKey || c.ctrlKey || c.metaKey)
      return;
    const u = cn(t);
    if (u.length === 0) {
      c.preventDefault(), a();
      return;
    }
    const d = u[0], h = u[u.length - 1], g = Me(), m = g ? u.indexOf(g) : -1;
    c.shiftKey && m <= 0 ? (c.preventDefault(), h.focus()) : !c.shiftKey && (m === -1 || m === u.length - 1) && (c.preventDefault(), d.focus());
  };
  if (t.addEventListener("keydown", l), e.initialFocus !== !1) {
    const u = (typeof e.initialFocus == "function" ? e.initialFocus() : e.initialFocus) ?? cn(t).find((d) => d.hasAttribute("autofocus")) ?? cn(t)[0] ?? null;
    u ? u.focus({ preventScroll: !0 }) : a();
  }
  return {
    release(c) {
      if (n)
        return;
      n = !0, t.removeEventListener("keydown", l), r();
      const u = Me(), d = !u || u === t.ownerDocument.body || uu(t, u);
      o && t.removeAttribute("tabindex"), (c?.shouldReturnFocus ?? !0) && d && i?.isConnected && i.focus({ preventScroll: !0 });
    },
    get isReleased() {
      return n;
    }
  };
}
const fs = "km-overlay-activate", hu = /* @__PURE__ */ Symbol.for("km-overlay-all-groups");
function co(t) {
  if (typeof t != "function")
    return !!t;
  try {
    return t() === !0;
  } catch (e) {
    return x(null, "UI", "ELEMENT").error("overlay shouldCloseOn* callback threw", e), !1;
  }
}
const pu = () => N(H("overlay-routing-v3"), () => ({ isInstalled: !1 })), Se = () => N(H("overlay-pending-click"), () => ({ candidates: null, claimed: /* @__PURE__ */ new Set() }));
function ln(t, e) {
  return !!e && t.includes(e);
}
function lo(t) {
  let e;
  for (const n of ie())
    t(n[1]) && (!e || n[1].ancestors.length >= e[1].ancestors.length) && (e = n);
  return e;
}
function uo(t, e, n) {
  const s = ie();
  if (s.has(t)) {
    s.delete(t), hs(t);
    try {
      e.dismiss(n);
    } catch (i) {
      x(null, "UI", "ELEMENT").error("overlay dismiss threw", i);
    }
  }
}
function gu(t) {
  if (t.key !== "Escape" || t.defaultPrevented || t.isComposing)
    return;
  const e = lo((o) => co(o.shouldCloseOnEscape));
  if (!e)
    return;
  const [n, s] = e;
  t.preventDefault(), t.stopPropagation();
  let i = !0;
  if (s.beforeEscapeCallback)
    try {
      i = s.beforeEscapeCallback() !== !1;
    } catch (o) {
      x(null, "UI", "ELEMENT").error("overlay beforeEscapeCallback threw", o);
    }
  if (!i)
    return;
  const r = fo(s);
  uo(n, s, "escape"), r && ho(s);
}
function fo(t) {
  const e = t.getElement?.(), n = Me();
  return !!e && !!n && (e === n || e.contains(n) || n === document.body);
}
function ho(t) {
  const e = t.returnFocusTo === void 0 ? t.trigger : t.returnFocusTo;
  e instanceof HTMLElement && e.isConnected && e.focus({ preventScroll: !0 });
}
function po(t) {
  const e = lo((s) => ln(t, s.getElement?.())), n = new Set(e ? [e[0], ...e[1].ancestors] : []);
  return [...ie()].filter(([s, i]) => (i.outsideClickRule ?? i.shouldCloseOnOutsideClick) !== void 0 && !n.has(s) && !ln(t, i.trigger ?? null) && !(i.getInsideElements?.() ?? []).some((r) => ln(t, r)));
}
function mu(t) {
  const e = Se();
  e.claimed.clear(), e.clickPath = null, e.candidates = new Set(po(t.composedPath()).map(([n]) => n));
}
function bu() {
  const t = Se(), e = t.candidates;
  e && setTimeout(() => {
    t.candidates === e && !t.clickPath && (t.candidates = null);
  }, 0);
}
function vu(t) {
  const e = Se();
  if (!e.candidates)
    return;
  const n = t.composedPath();
  e.clickPath = n, setTimeout(() => {
    e.clickPath === n && go(n);
  }, 0);
}
function yu(t) {
  go(t.composedPath());
}
function go(t) {
  const e = Se(), n = e.candidates;
  if (e.candidates = null, e.clickPath = null, !n || n.size === 0) {
    e.claimed.clear();
    return;
  }
  const s = po(t).filter(([i, r]) => n.has(i) && !e.claimed.has(i) && co(r.outsideClickRule ?? r.shouldCloseOnOutsideClick)).sort((i, r) => r[1].ancestors.length - i[1].ancestors.length);
  e.claimed.clear();
  for (const [i, r] of s)
    uo(i, r, "outside-click");
}
function ku() {
  const t = Se();
  t.candidates = null, t.clickPath = null, t.claimed.clear();
}
function wu() {
  const t = pu();
  t.isInstalled || !Vt() || (t.isInstalled = !0, document.addEventListener("keydown", gu, !0), document.addEventListener("pointerdown", mu, !0), document.addEventListener("pointerup", bu, !0), document.addEventListener("pointercancel", ku, !0), window.addEventListener("click", vu, !0), window.addEventListener("click", yu));
}
const ie = () => N(H("open-overlays"), () => /* @__PURE__ */ new Map()), St = /* @__PURE__ */ new Set();
let Lt = !1;
function Vt() {
  return typeof document < "u";
}
function Cu(t, e) {
  return e === hu || t === e;
}
function mo(t) {
  const e = t.detail, n = e?.source, s = e?.group, i = Array.isArray(e?.ancestors) ? e.ancestors : [];
  for (const r of Array.from(St))
    if (r.id !== n && !i.includes(r.id) && Cu(r.group, s)) {
      r.dismiss("overlay");
      const o = ie();
      o.has(r.id) && (o.delete(r.id), hs(r.id));
    }
}
function xu(t, e) {
  for (let n = e; n; n = te(n))
    if (n === t)
      return !0;
  return !1;
}
function Eu(t, e) {
  const n = ie();
  let s = e?.parent;
  if (s === void 0 && e?.trigger) {
    let i = -1;
    for (const [r, o] of n) {
      if (r === t)
        continue;
      const a = o.getElement?.();
      a && xu(a, e.trigger) && o.ancestors.length > i && (s = r, i = o.ancestors.length);
    }
  }
  return s === void 0 ? [] : [s, ...n.get(s)?.ancestors ?? []];
}
function hs(t) {
  const e = [...ie()].filter(([, s]) => s.ancestors.includes(t));
  e.sort((s, i) => i[1].ancestors.length - s[1].ancestors.length);
  const n = ie();
  for (const [s, i] of e) {
    n.delete(s);
    try {
      i.dismiss("parent");
    } catch (r) {
      x(null, "UI", "ELEMENT").error("overlay dismiss threw", r);
    }
  }
}
function _u() {
  Lt || !Vt() || (document.addEventListener(fs, mo), Lt = !0);
}
function Su() {
  Lt && St.size === 0 && Vt() && (document.removeEventListener(fs, mo), Lt = !1);
}
function wi(t, e, n) {
  if (!Vt())
    return;
  const s = n && n.length > 0 ? { source: t, group: e, ancestors: n } : { source: t, group: e };
  document.dispatchEvent(new CustomEvent(fs, { detail: s }));
}
function Lu(t, e, n = {}) {
  const s = { id: {}, group: e, dismiss: t };
  St.add(s), _u();
  const i = (r) => {
    const o = ie(), a = o.get(s.id);
    if (!a)
      return;
    const l = !!r?.shouldReturnFocus && fo(a);
    o.delete(s.id), hs(s.id), l && ho(a);
  };
  return {
    activate(r) {
      const o = Eu(s.id, r);
      ie().set(s.id, {
        getElement: n.getElement,
        ancestors: o,
        dismiss: t,
        trigger: r?.trigger ?? null,
        ...r?.returnFocusTo !== void 0 ? { returnFocusTo: r.returnFocusTo } : {},
        shouldCloseOnEscape: n.shouldCloseOnEscape,
        ...n.beforeEscapeCallback ? { beforeEscapeCallback: n.beforeEscapeCallback } : {},
        outsideClickRule: n.shouldCloseOnOutsideClick,
        getInsideElements: n.getInsideElements
      }), Se().claimed.add(s.id), (n.shouldCloseOnEscape || n.shouldCloseOnOutsideClick) && wu(), wi(s.id, s.group, o);
      for (const a of r?.dismissGroups ?? [])
        a !== s.group && wi(s.id, a, o);
    },
    deactivate: i,
    claimCurrentClick() {
      Se().claimed.add(s.id);
    },
    destroy() {
      St.delete(s), i(), Su();
    }
  };
}
function Tu(t, e = {}) {
  const n = t.filter((u) => !!u), s = n[0]?.ownerDocument ?? (typeof document < "u" ? document : void 0);
  if (!s)
    return () => {
    };
  let i = !1;
  const r = (u) => {
    c();
    const d = u.composedPath();
    n.some((h) => d.includes(h)) && (u.stopPropagation(), u.preventDefault());
  }, o = e.trailingFocus ?? null, a = () => {
    o?.removeEventListener("focus", a), o?.blur();
  }, l = setTimeout(() => c(), e.durationMs ?? 700);
  function c() {
    i || (i = !0, clearTimeout(l), s.removeEventListener("click", r, !0), o?.removeEventListener("focus", a));
  }
  return s.addEventListener("click", r, !0), o?.addEventListener("focus", a), c;
}
const Iu = /* @__PURE__ */ Symbol.for("km-overlay-modal"), Au = `position:fixed;inset:0;z-index:${zl.modalBackdrop};background:var(--km-modal-backdrop-bg,var(--base-overlay-bg,rgba(30,41,59,.5)));`;
function Ou(t, e) {
  let n = !1;
  const s = [];
  let i = null;
  if (e.backdrop instanceof HTMLElement)
    i = e.backdrop;
  else if (e.backdrop === !0 && t.parentNode) {
    i = t.ownerDocument.createElement("div"), i.className = "km-modal-backdrop", i.setAttribute("aria-hidden", "true"), i.style.cssText = Au, t.parentNode.insertBefore(i, t);
    const d = i;
    s.push(() => d.remove());
  }
  if (i && (e.shouldCloseOnBackdropClick ?? !0)) {
    const d = (g) => {
      g.target === i && e.dismissCallback("backdrop");
    }, h = i;
    h.addEventListener("click", d), s.push(() => h.removeEventListener("click", d));
  }
  const r = t.hasAttribute("role"), o = t.getAttribute("aria-modal");
  r || t.setAttribute("role", "dialog"), t.setAttribute("aria-modal", "true"), s.push(() => {
    r || t.removeAttribute("role"), o === null ? t.removeAttribute("aria-modal") : t.setAttribute("aria-modal", o);
  });
  const a = e.shouldCloseOnBack ?? !0, l = iu(t, {
    ...a ? { backCallback: () => e.dismissCallback("back") } : {},
    shouldLockScroll: e.shouldLockScroll,
    // sizes the panel to the visual viewport (inline height / top): right for a full-screen sheet only
    shouldFitToVisibleViewport: e.shouldFitToVisibleViewport ?? !1,
    shouldCheckContainingBlock: e.shouldCheckContainingBlock,
    logSource: e.logSource
  }), c = Lu((d) => {
    n || e.dismissCallback(d === "escape" ? "escape" : d === "parent" ? "parent" : "overlay");
  }, e.group ?? Iu, {
    getElement: () => t,
    shouldCloseOnEscape: e.shouldCloseOnEscape ?? !0,
    ...e.beforeEscapeCallback ? { beforeEscapeCallback: e.beforeEscapeCallback } : {},
    getInsideElements: () => [i]
  });
  e.isOpenedByPointer && s.push(Tu([t, i]));
  const u = fu(t, {
    initialFocus: e.initialFocus,
    // the trigger, else whatever had focus (a null trigger is "unknown", not "nowhere")
    returnFocusTo: e.returnFocusTo !== void 0 ? e.returnFocusTo : e.trigger instanceof HTMLElement ? e.trigger : void 0,
    shouldMakeBackgroundInert: e.shouldMakeBackgroundInert,
    keepInteractive: [i]
  });
  return c.activate({
    trigger: e.trigger ?? null,
    returnFocusTo: null,
    ...e.shouldDismissPageOverlays ?? !0 ? { dismissGroups: [void 0] } : {}
  }), {
    end(d) {
      if (!n) {
        n = !0, c.destroy(), l.end();
        for (const h of s.reverse())
          h();
        u.release(d);
      }
    },
    rearmBack: () => l.rearmBack(),
    get backdrop() {
      return i;
    },
    get isEnded() {
      return n;
    }
  };
}
function I(t, e) {
  return `var(--_km-sheet-${t}, var(--km-sheet-${t}, ${e}))`;
}
const Re = "var(--base-rem, 10px)";
function Fe(t, e) {
  return `calc(var(--base-${t}, ${e}) * ${Re})`;
}
const Ci = 'url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M18 6 6 18%22/%3E%3Cpath d=%22m6 6 12 12%22/%3E%3C/svg%3E")', xi = "var(--base-text-color-1, light-dark(#334155, #f1f5f9))", Ru = "var(--base-border-color, light-dark(oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l - 0.096) c h), oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l + 0.192) c h)))", Ei = I("header-gap", Fe("space-sm", 0.8)), _i = I("header-padding-block", Fe("space-sm", 0.8)), Si = I("header-padding-inline", Fe("space-base", 1.6)), un = I("close-size", "var(--base-touch-target-min, 44px)"), $u = I("close-edge-nudge", Fe("space-sm", 0.8)), Li = I("close-bg-hover", "var(--base-hover-bg, light-dark(color-mix(in oklch, oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l - 0.45) c h) 14%, transparent), color-mix(in oklch, oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l + 0.45) c h) 28%, transparent)))"), Mu = I("drawer-size", "min(320px, 85vw)"), re = I("drawer-border-radius", Fe("border-radius-lg", 0.8)), Nu = I("drawer-duration", "var(--base-duration-medium, 0.25s)"), Pu = I("duration", "var(--base-duration-medium, 0.25s)"), Ti = "var(--base-ease-out, cubic-bezier(0, 0, 0.2, 1))", Ii = "var(--base-ease-in, cubic-bezier(0.4, 0, 1, 1))", Du = `
@layer component {
.km-sheet-header {
  display: flex;
  flex: none;
  align-items: center;
  gap: ${Ei};
  box-sizing: border-box;
  min-height: ${I("header-min-height", `calc(5.6 * ${Re})`)};
  padding: ${_i} ${Si};
  background: ${I("header-bg", "transparent")};
  border-bottom: ${I("header-border", `var(--base-border-width, 1px) solid ${Ru}`)};
}

.km-sheet-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${I("title-color", "inherit")};
  font-size: ${I("title-font-size", Fe("font-size-lg", 1.8))};
  font-weight: ${I("title-font-weight", "var(--base-font-weight-semibold, 600)")};
}

/* A fixed-size chip (round and borderless by default; the bg / border / radius turn it into a
   bordered button), slid toward the trailing edge by the edge nudge. */
.km-sheet-close {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: ${un};
  height: ${un};
  margin-inline-start: auto;
  margin-inline-end: calc(-1 * ${$u});
  padding: 0;
  color: ${I("close-color", "inherit")};
  background: ${I("close-bg", "transparent")};
  border: ${I("close-border", "none")};
  border-radius: ${I("close-border-radius", "50%")};
  font: inherit;
  cursor: pointer;
}

/* The tap target reaches past the chip into the sheet's top-trailing corner (the easiest place
   to hit), without growing the chip or covering the first row below the header. */
.km-sheet-close::after {
  content: "";
  position: absolute;
  inset-block-start: calc(-1 * ${un});
  inset-block-end: calc(-1 * ${_i});
  inset-inline-end: calc(-1 * ${Si});
  inset-inline-start: calc(-1 * ${Ei});
}

.km-sheet-close::before {
  content: "";
  display: block;
  width: ${I("close-icon-size", `calc(2 * ${Re})`)};
  height: ${I("close-icon-size", `calc(2 * ${Re})`)};
  background-color: currentColor;
  -webkit-mask: ${I("close-icon", `var(--base-icon-close, ${Ci})`)} center / contain no-repeat;
  mask: ${I("close-icon", `var(--base-icon-close, ${Ci})`)} center / contain no-repeat;
}

/* Hover only with a real pointer: on touch :hover sticks after a tap, and a sheet opening under a
   resting mouse would show the tint at once. :active is the press feedback on touch. */
@media (hover: hover) {
  .km-sheet-close:hover {
    background: ${Li};
  }
}

.km-sheet-close:active {
  background: ${Li};
}

.km-sheet-close:focus-visible {
  outline: 2px solid ${I("close-focus-color", "var(--base-primary-color, #3b82f6)")};
  outline-offset: -2px;
}

/* ── Drawer preset (SPEC §12.9, B14): a non-anchored panel on one edge of the viewport ──────────────
   The component adds .km-drawer + a side (--start / --end follow the writing direction, --top / --bottom)
   to its panel and runs it through startModalSession(panel, { backdrop: true, dismissCallback }). Closing:
   animateOut(panel, { className: 'km-drawer--closing' }). The modal tier, safe areas, motion tokens. */
.km-drawer {
  position: fixed;
  z-index: var(--base-z-modal, 7000);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: auto;
  overscroll-behavior: contain;
  background: ${I("drawer-bg", "var(--base-elevated-bg, light-dark(oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l - 0.03) c h), oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l + 0.06) c h)))")};
  color: ${I("drawer-color", xi)};
  box-shadow: ${I("drawer-shadow", "0 0 24px var(--base-shadow-color, light-dark(rgba(0, 0, 0, 0.15), rgba(0, 0, 0, 0.4)))")};
  animation: ${Nu} ${Ti} both;
}

.km-drawer--start,
.km-drawer--end {
  inset-block: 0;
  inline-size: ${Mu};
  max-inline-size: 100vw;
  padding-block: env(safe-area-inset-top) env(safe-area-inset-bottom);
}

.km-drawer--start {
  inset-inline-start: 0;
  padding-inline-start: env(safe-area-inset-left);
  border-start-end-radius: ${re};
  border-end-end-radius: ${re};
  animation-name: km-drawer-in-left;
}

.km-drawer--end {
  inset-inline-end: 0;
  padding-inline-end: env(safe-area-inset-right);
  border-start-start-radius: ${re};
  border-end-start-radius: ${re};
  animation-name: km-drawer-in-right;
}

.km-drawer--start:dir(rtl) { animation-name: km-drawer-in-right; }
.km-drawer--end:dir(rtl) { animation-name: km-drawer-in-left; }

.km-drawer--top,
.km-drawer--bottom {
  inset-inline: 0;
  max-block-size: ${I("drawer-max-height", "85dvh")};
  padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
}

.km-drawer--top {
  inset-block-start: 0;
  padding-block-start: env(safe-area-inset-top);
  border-end-start-radius: ${re};
  border-end-end-radius: ${re};
  animation-name: km-drawer-in-top;
}

.km-drawer--bottom {
  inset-block-end: 0;
  padding-block-end: env(safe-area-inset-bottom);
  border-start-start-radius: ${re};
  border-start-end-radius: ${re};
  animation-name: km-drawer-in-bottom;
}

.km-drawer.km-drawer--closing {
  pointer-events: none;
  animation-timing-function: ${Ii};
  animation-direction: reverse;
}

/* A reversed animation only replays when its name changes: the closing state uses twin keyframes. */
.km-drawer--closing.km-drawer--start { animation-name: km-drawer-out-left; }
.km-drawer--closing.km-drawer--end { animation-name: km-drawer-out-right; }
.km-drawer--closing.km-drawer--start:dir(rtl) { animation-name: km-drawer-out-right; }
.km-drawer--closing.km-drawer--end:dir(rtl) { animation-name: km-drawer-out-left; }
.km-drawer--closing.km-drawer--top { animation-name: km-drawer-out-top; }
.km-drawer--closing.km-drawer--bottom { animation-name: km-drawer-out-bottom; }

@keyframes km-drawer-in-left { from { transform: translateX(-100%); } }
@keyframes km-drawer-in-right { from { transform: translateX(100%); } }
@keyframes km-drawer-in-top { from { transform: translateY(-100%); } }
@keyframes km-drawer-in-bottom { from { transform: translateY(100%); } }
@keyframes km-drawer-out-left { from { transform: translateX(-100%); } }
@keyframes km-drawer-out-right { from { transform: translateX(100%); } }
@keyframes km-drawer-out-top { from { transform: translateY(-100%); } }
@keyframes km-drawer-out-bottom { from { transform: translateY(100%); } }

/* ── Full-screen frame (SPEC §12.9, Q8): the phone full-screen sheet panel ──────────────────────────────
   The component adds .km-sheet to its panel (header = createSheetHeader(), then .km-sheet-body — or its own
   scrolling column) and runs it through startModalSession(panel, { dismissCallback, shouldFitToVisibleViewport:
   true }). Pinned by top / inline-start + 100dvw x 100dvh, NOT inset: 0 — the keyboard inset
   (fitToVisibleViewport) writes an inline height / top, which a pinned bottom would defeat. Full-bleed
   background, content padded out of the safe areas, the modal tier, motion tokens. Closing:
   animateOut(panel, { className: 'km-sheet--closing' }). */
.km-sheet {
  position: fixed;
  top: 0;
  inset-inline-start: 0;
  z-index: ${I("z-index", "var(--base-z-modal, 7000)")};
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100dvw;
  height: 100dvh;
  min-width: 0;
  min-height: 0;
  max-width: 100dvw;
  max-height: 100dvh;
  margin: 0;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  overflow: hidden;
  overscroll-behavior: contain;
  border: none;
  border-radius: 0;
  box-shadow: none;
  resize: none;
  background: ${I("bg", "var(--base-elevated-bg, light-dark(oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l - 0.03) c h), oklch(from var(--base-main-bg, light-dark(#ffffff, #1e293b)) calc(l + 0.06) c h)))")};
  color: ${I("color", xi)};
  animation: km-sheet-in ${Pu} ${Ti} both;
}

.km-sheet:focus {
  outline: none;
}

/* The scrolling column under the header (a component with its own list scroller can skip it). */
.km-sheet-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.km-sheet.km-sheet--closing {
  pointer-events: none;
  animation-name: km-sheet-out;
  animation-timing-function: ${Ii};
  animation-direction: reverse;
}

@keyframes km-sheet-in { from { opacity: 0; transform: translateY(${I("enter-offset", `calc(3.2 * ${Re})`)}); } }
@keyframes km-sheet-out { from { opacity: 0; transform: translateY(${I("enter-offset", `calc(3.2 * ${Re})`)}); } }

@media (forced-colors: active) {
  .km-drawer {
    border: 1px solid CanvasText;
  }

  .km-sheet-close::before {
    background-color: ButtonText;
    forced-color-adjust: none;
  }
}
}
`, Ai = /* @__PURE__ */ new Set(["auto", "scroll", "overlay"]), Tt = 1;
function bo() {
  return typeof document < "u" && typeof getComputedStyle == "function";
}
function Oi(t) {
  return t.assignedSlot ?? te(t);
}
function Ku(t, e) {
  return t === e.documentElement || t === e.body || t === e.scrollingElement;
}
function vo(t) {
  return t.ownerDocument?.defaultView ?? null;
}
function dn(t, e, n) {
  return n === "y" ? Ai.has(e.overflowY) && t.scrollHeight > t.clientHeight : Ai.has(e.overflowX) && t.scrollWidth > t.clientWidth;
}
function yo(t, e = {}) {
  if (!bo())
    return null;
  const n = vo(t);
  if (!n)
    return null;
  const s = t.ownerDocument, { stopAt: i = null, axis: r = "y" } = e;
  for (let o = Oi(t); o; o = Oi(o)) {
    if (o === i || Ku(o, s))
      return null;
    if (!(o instanceof n.HTMLElement))
      continue;
    const a = n.getComputedStyle(o);
    if (r === "both" ? dn(o, a, "y") || dn(o, a, "x") : dn(o, a, r))
      return o;
  }
  return null;
}
function B(t, e = 0) {
  const n = parseFloat(t);
  return Number.isFinite(n) ? t.trim().endsWith("%") ? n / 100 * e : n : 0;
}
function It(t, e, n, s, i) {
  switch (t) {
    case "start":
      return e - s;
    case "end":
      return n - i;
    case "center":
      return (e + n) / 2 - (s + i) / 2;
    default: {
      const r = n - e > i - s;
      return e < s && n > i ? 0 : e < s ? r ? n - i : e - s : n > i ? r ? e - s : n - i : 0;
    }
  }
}
function Fu(t, e, n, s, i) {
  const r = t.ownerDocument.documentElement, o = e.getComputedStyle(r), a = r.clientHeight || e.innerHeight, l = r.clientWidth || e.innerWidth, c = t.getBoundingClientRect(), u = e.getComputedStyle(t), d = It(n, c.top - B(u.scrollMarginTop), c.bottom + B(u.scrollMarginBottom), B(o.scrollPaddingTop, a), a - B(o.scrollPaddingBottom, a)), h = o.direction === "rtl", g = It(h && s === "start" ? "end" : h && s === "end" ? "start" : s, c.left - B(u.scrollMarginLeft), c.right + B(u.scrollMarginRight), B(o.scrollPaddingLeft, l), l - B(o.scrollPaddingRight, l));
  if (Math.abs(d) >= Tt || Math.abs(g) >= Tt)
    try {
      e.scrollTo({ top: e.scrollY + d, left: e.scrollX + g, behavior: i });
    } catch {
    }
}
function ju(t, e) {
  const n = t.getBoundingClientRect(), s = t.ownerDocument.documentElement, i = s.clientHeight || e.innerHeight, r = s.clientWidth || e.innerWidth;
  return n.top >= 0 && n.left >= 0 && n.bottom <= i && n.right <= r;
}
function zu(t, e = {}) {
  if (!bo())
    return null;
  const n = vo(t);
  if (!n)
    return null;
  const { block: s = "nearest", inline: i = "nearest", behavior: r = "auto", shouldRevealContainer: o = !1 } = e, a = e.container ?? yo(t, e);
  if (!a)
    return e.stopAt || Fu(t, n, s, i, r), null;
  o && !ju(a, n) && a.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: r });
  const l = a.getBoundingClientRect(), c = n.getComputedStyle(a), u = t.getBoundingClientRect(), d = n.getComputedStyle(t), h = a.clientHeight, g = a.clientWidth, m = l.top + a.clientTop + B(c.scrollPaddingTop, h), k = l.top + a.clientTop + h - B(c.scrollPaddingBottom, h), b = l.left + a.clientLeft + B(c.scrollPaddingLeft, g), v = l.left + a.clientLeft + g - B(c.scrollPaddingRight, g), E = It(s, u.top - B(d.scrollMarginTop), u.bottom + B(d.scrollMarginBottom), m, k), $ = c.direction === "rtl", J = It($ && i === "start" ? "end" : $ && i === "end" ? "start" : i, u.left - B(d.scrollMarginLeft), u.right + B(d.scrollMarginRight), b, v);
  return (Math.abs(E) >= Tt || Math.abs(J) >= Tt) && a.scrollTo({ top: a.scrollTop + E, left: a.scrollLeft + J, behavior: r }), a;
}
const Ri = (t) => "value" in t && typeof t.value == "string" ? t.value : t.textContent ?? "";
function Bu(t, e, n = {}) {
  const { selector: s } = n;
  let i = null, r = null, o = null;
  const a = (u) => {
    if (!s)
      return t;
    const d = u.composedPath()[0], h = d instanceof Element ? d.closest(s) : null;
    return h && t.contains(h) ? h : null;
  }, l = (u) => {
    if (u.isComposing)
      return;
    const d = a(u);
    if (!d)
      return;
    const h = Ri(d);
    if (i !== null && r === d && h === i) {
      i = null;
      return;
    }
    i = null, e(h, u, d);
  }, c = (u) => {
    const d = a(u);
    if (!d)
      return;
    const h = Ri(d);
    i = h, r = d, o && clearTimeout(o), o = setTimeout(() => {
      i = null, o = null;
    }, 0), e(h, u, d);
  };
  return t.addEventListener("input", l), t.addEventListener("compositionend", c), () => {
    t.removeEventListener("input", l), t.removeEventListener("compositionend", c), o && clearTimeout(o);
  };
}
function Vu(t) {
  return t.isComposing || t.keyCode === 229;
}
const Hu = (t) => !!t && (typeof t == "object" || typeof t == "function") && typeof t.then == "function", Uu = (t) => !!t && typeof t == "object" && t.name === "AbortError";
function Wu(t = {}) {
  let e = 0, n, s, i, r = !1, o = !1;
  const a = t.logSource ?? null, l = t.concurrency === "exclusive", c = (m) => {
    m !== r && (r = m, t.loadingChangeCallback && G(() => t.loadingChangeCallback(m), { source: a, message: "async runner loadingChangeCallback threw" }));
  }, u = () => {
    s !== void 0 && clearTimeout(s), i !== void 0 && clearTimeout(i), s = i = void 0, n?.abort(), n = void 0;
  }, d = () => {
    i !== void 0 && clearTimeout(i), i = void 0, n = void 0, o = !1, c(!1);
  }, h = (m) => {
    d(), !Uu(m) && (t.errorCallback ? G(() => t.errorCallback(m), { source: a, message: "async runner errorCallback threw" }) : G(() => {
      throw m;
    }, { source: a, message: "async task failed" }));
  }, g = (m, k, b) => {
    s = void 0;
    const v = new AbortController();
    n = v;
    const E = (_) => {
      d(), G(() => b(_), { source: a, message: "async runner onResult threw" });
    };
    let $;
    try {
      $ = k(v.signal);
    } catch (_) {
      h(_);
      return;
    }
    if (!Hu($)) {
      E($);
      return;
    }
    const J = t.loaderDelayMs ?? 0;
    r || !(J > 0) ? c(!0) : i = setTimeout(() => {
      i = void 0, m === e && c(!0);
    }, J);
    const C = () => m === e && !v.signal.aborted;
    $.then((_) => {
      C() && E(_);
    }, (_) => {
      C() && h(_);
    });
  };
  return {
    run(m, k) {
      if (l && n)
        return !1;
      u();
      const b = ++e;
      o = !0;
      const v = typeof t.debounceMs == "function" ? t.debounceMs() : t.debounceMs ?? 0;
      return v > 0 ? s = setTimeout(() => g(b, m, k), v) : g(b, m, k), !0;
    },
    cancel() {
      u(), e++, o = !1, c(!1);
    },
    get isLoading() {
      return r;
    },
    get isPending() {
      return o;
    }
  };
}
function fn(t, e) {
  return `km-state:${t}:${e}`;
}
function Gu(t, e) {
  const n = t.localName, s = () => x(t, "DATA", "ELEMENT");
  let i = null;
  const r = () => {
    const g = e.getConfig();
    return g.loadStateCallback || g.saveStateCallback ? "host" : "local";
  }, o = (g) => i?.key === g && i.source === r(), a = () => {
    const g = e.getConfig().storageKey;
    return typeof g == "string" && g.length > 0 ? g : null;
  }, l = (g) => e.toContext ? e.toContext(g) : g;
  let c = !1;
  const u = () => {
    const g = e.getConfig(), m = g.loadStateCallback ?? null, k = g.saveStateCallback ?? null;
    return (m || k) && !(m && k) && !c && (c = !0, s().warn(`${m ? "loadStateCallback" : "saveStateCallback"} is set without ${m ? "saveStateCallback" : "loadStateCallback"}: the host keeps the state, so set both (localStorage is not used)`)), m || k ? { load: m, save: k } : null;
  };
  async function d(g) {
    const m = u();
    if (m) {
      const k = m.load;
      if (!k)
        return null;
      try {
        return await k(l({ key: g })) ?? null;
      } catch (b) {
        return s().warn("loadStateCallback threw; starting without saved state", b), null;
      }
    }
    try {
      const k = globalThis.localStorage?.getItem(fn(n, g));
      return k ? JSON.parse(k) : null;
    } catch {
      return null;
    }
  }
  async function h(g, m) {
    const k = u();
    if (k) {
      const b = k.save;
      if (!b)
        return;
      try {
        await b(l({ key: g, state: m }));
      } catch (v) {
        s().warn("saveStateCallback threw; the state stays in memory", v);
      }
      return;
    }
    try {
      globalThis.localStorage?.setItem(fn(n, g), JSON.stringify(m));
    } catch {
    }
  }
  return {
    async load() {
      const g = a();
      if (!g)
        return null;
      if (o(g))
        return i.state;
      const m = await d(g);
      return i = { key: g, source: r(), state: m }, m;
    },
    async save(g) {
      const m = a();
      if (!m)
        return;
      const b = { ...(o(m) ? i.state : await d(m)) ?? {}, ...g };
      i = { key: m, source: r(), state: b }, await h(m, b);
    },
    async clear() {
      const g = a();
      if (g) {
        if (i = { key: g, source: r(), state: null }, u())
          return h(g, {});
        try {
          globalThis.localStorage?.removeItem(fn(n, g));
        } catch {
        }
      }
    }
  };
}
let $i = 0;
function Yu() {
  const t = globalThis.crypto;
  return t?.getRandomValues ? t.getRandomValues(new Uint32Array(1))[0].toString(36) : Math.random().toString(36).slice(2, 9);
}
function Mi(t = "km") {
  return $i += 1, `${t}-${$i.toString(36)}${Yu()}`;
}
function qu(t, e, n) {
  x(n, "UI", "ACTIONS").error(`action item ${t} threw — using the static value`, e);
}
function ae(t, e, n, s) {
  if (typeof t == "function")
    try {
      return t(e);
    } catch (i) {
      qu(n, i, s);
      return;
    }
}
function Ni(t) {
  return t ? (Array.isArray(t) ? t : [t]).flatMap((e) => e.split(/\s+/)).filter(Boolean).join(" ") : "";
}
function Ju(t, e, n = {}, s = e) {
  const i = ae(t.getClassCallback, e, "getClassCallback", s);
  return {
    action: t.action ?? n.action ?? "custom",
    id: t.id ?? n.id,
    text: ae(t.getTextCallback, e, "getTextCallback", s) ?? t.text ?? n.text ?? "",
    icon: ae(t.getIconCallback, e, "getIconCallback", s) ?? t.icon ?? n.icon,
    tooltip: ae(t.getTooltipCallback, e, "getTooltipCallback", s) ?? t.tooltip ?? n.tooltip,
    shortcut: t.shortcut ?? n.shortcut,
    cssClass: Ni(i !== void 0 ? i : t.cssClass ?? n.cssClass),
    isVisible: ae(t.getIsVisibleCallback, e, "getIsVisibleCallback", s) ?? t.isVisible ?? n.isVisible ?? !0,
    isDisabled: ae(t.getIsDisabledCallback, e, "getIsDisabledCallback", s) ?? t.isDisabled ?? n.isDisabled ?? !1,
    isDanger: t.isDanger ?? n.isDanger ?? !1,
    isToggled: ae(t.getIsToggledCallback, e, "getIsToggledCallback", s) ?? t.isToggled ?? n.isToggled ?? !1,
    isToggle: t.isToggled !== void 0 || typeof t.getIsToggledCallback == "function" || n.isToggled !== void 0 || n.isToggle === !0
  };
}
const Xu = {}, Pi = /* @__PURE__ */ new WeakMap(), Ve = /* @__PURE__ */ new Map();
function Qu(t) {
  const e = t.id;
  return typeof e == "string" && e !== "" ? `id:${e}` : t;
}
function Zu(t) {
  const e = t ?? Xu;
  let n = Pi.get(e);
  return n || Pi.set(e, n = /* @__PURE__ */ new Set()), n;
}
function ed(t) {
  const e = t.item;
  return (ae(e.getIsDisabledCallback, t, "getIsDisabledCallback", t) ?? e.isDisabled) === !0;
}
async function td(t) {
  const { detail: e } = t;
  if (ed(e))
    return !1;
  const n = Zu(e.element), s = Qu(e.item);
  if (n.has(s))
    return !1;
  n.add(s), Ve.set(s, (Ve.get(s) ?? 0) + 1);
  const i = e.triggerElement, r = i?.getAttribute("aria-busy") ?? null;
  i?.setAttribute("aria-busy", "true");
  try {
    const o = await Ll(t.beforeActionCallback, e, "beforeActionCallback", e);
    if (o.isRejected)
      return !1;
    if (o.hasValue && o.value !== !0 && x(e, "UI", "ACTIONS").warn("beforeActionCallback can only cancel (return false); a returned value is ignored", o.value), typeof e.item.onClick == "function")
      try {
        await e.item.onClick(e);
      } catch (a) {
        x(e, "UI", "ACTIONS").error("action item onClick threw", a);
      }
    if (t.runBuiltIn)
      try {
        await t.runBuiltIn(e);
      } catch (a) {
        x(e, "UI", "ACTIONS").error(`built-in action "${e.action}" threw`, a);
      }
    try {
      t.dispatchAction(e);
    } catch (a) {
      x(e, "UI", "ACTIONS").error(`action "${e.action}" event handler threw`, a);
    }
    return !0;
  } finally {
    n.delete(s);
    const o = (Ve.get(s) ?? 1) - 1;
    o > 0 ? Ve.set(s, o) : Ve.delete(s), r === null ? i?.removeAttribute("aria-busy") : i?.setAttribute("aria-busy", r);
  }
}
const nd = {
  ctrl: "ctrl",
  control: "ctrl",
  shift: "shift",
  alt: "alt",
  option: "alt",
  meta: "meta",
  cmd: "meta",
  command: "meta",
  mod: "mod"
}, Di = {
  plus: "+",
  space: " ",
  esc: "escape",
  del: "delete",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright"
}, ps = (t) => t?.isApple ?? $e().isApple;
function sd(t) {
  if (!t.includes("+") && /^(mod|ctrl|control|shift|alt|option|meta|cmd|command)-/i.test(t)) {
    const e = t.split("-");
    return e.at(-1) === "" && e.at(-2) === "" ? [...e.slice(0, -2), "-"] : e;
  }
  return t.endsWith("++") ? [...t.slice(0, -2).split("+"), "+"] : t === "+" ? ["+"] : t.split("+");
}
function id(t, e) {
  const n = { key: "", ctrl: !1, shift: !1, alt: !1, meta: !1 };
  for (const s of sd(t.trim())) {
    const i = s.trim();
    if (!i)
      continue;
    const r = nd[i.toLowerCase()];
    if (r === "mod")
      n[ps(e) ? "meta" : "ctrl"] = !0;
    else if (r)
      n[r] = !0;
    else {
      const o = i.toLowerCase();
      if (i.length > 1 && !Di[o] && !/^[a-z][a-z0-9]*$/i.test(i))
        return null;
      n.key = Di[o] ?? o;
    }
  }
  return n.key ? n : null;
}
function Ht(t, e) {
  if (!t?.trim())
    return [];
  const n = t.trim().split(/\s+/).map((s) => id(s, e));
  return n.every(Boolean) ? n : [];
}
function rd(t) {
  if (/^[a-z]$/.test(t))
    return `Key${t.toUpperCase()}`;
  if (/^[0-9]$/.test(t))
    return `Digit${t}`;
}
function ko(t, e) {
  if (t.ctrlKey !== e.ctrl || t.altKey !== e.alt || t.metaKey !== e.meta)
    return !1;
  const n = e.key.length === 1, s = !e.ctrl && !e.alt && !e.meta && !e.shift;
  if (!(n && s) && t.shiftKey !== e.shift)
    return !1;
  if (t.key.toLowerCase() === e.key)
    return !0;
  const i = rd(e.key);
  return !!i && t.code === i;
}
function od(t, e, n) {
  const s = typeof e == "string" || e === void 0 ? Ht(e, n) : e;
  return s.length === 1 && ko(t, s[0]);
}
const ad = {
  escape: ["Esc", "Esc"],
  delete: ["Del", "⌦"],
  backspace: ["Backspace", "⌫"],
  enter: ["Enter", "↩"],
  tab: ["Tab", "⇥"],
  " ": ["Space", "Space"],
  arrowup: ["↑", "↑"],
  arrowdown: ["↓", "↓"],
  arrowleft: ["←", "←"],
  arrowright: ["→", "→"],
  pageup: ["PgUp", "PgUp"],
  pagedown: ["PgDn", "PgDn"],
  home: ["Home", "Home"],
  end: ["End", "End"]
};
function cd(t, e) {
  const n = ad[t];
  return n ? n[e ? 1 : 0] : t.length === 1 ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1);
}
function wo(t, e) {
  const n = ps(e);
  return Ht(t, e).map((s) => {
    const i = [];
    return n ? (s.ctrl && i.push("⌃"), s.alt && i.push("⌥"), s.shift && i.push("⇧"), s.meta && i.push("⌘")) : (s.ctrl && i.push("Ctrl"), s.meta && i.push("Win"), s.alt && i.push("Alt"), s.shift && i.push("Shift")), i.push(cd(s.key, n)), i;
  });
}
function ld(t, e) {
  const n = wo(t, e);
  if (!n.length)
    return t ?? "";
  const s = ps(e);
  return n.map((i) => i.join(s ? "" : "+")).join(" ");
}
function ud(t) {
  const e = t.composedPath?.()[0] ?? t.target;
  return e instanceof Element ? e instanceof HTMLInputElement ? !["button", "checkbox", "radio", "range", "color", "file", "image", "reset", "submit"].includes(e.type) : e instanceof HTMLTextAreaElement || e instanceof HTMLSelectElement || e.isContentEditable === !0 : !1;
}
function Ki(t, e, n = {}) {
  const s = n.sequenceTimeoutMs ?? 1e3;
  let i = [], r;
  const o = () => {
    i = [], r && clearTimeout(r), r = void 0;
  }, a = (l) => {
    const c = l;
    if (c.defaultPrevented || c.isComposing || ["Control", "Shift", "Alt", "Meta"].includes(c.key))
      return;
    const u = ud(c), d = (typeof e == "function" ? e() : e).map((m) => ({ b: m, chords: Ht(m.shortcut, n) })).filter(({ chords: m }) => m.length), h = [...i, c];
    let g = !1;
    for (const { b: m, chords: k } of d) {
      if (k.length < h.length || !h.every((E, $) => ko(E, k[$])))
        continue;
      const b = k[0], v = !b.ctrl && !b.alt && !b.meta;
      if (!(u && v && !m.shouldFireWhileTyping) && !(m.isEnabled && !m.isEnabled(c))) {
        if (k.length > h.length) {
          g = !0;
          continue;
        }
        o(), m.run(c) !== !1 && c.preventDefault();
        return;
      }
    }
    if (g) {
      i = h, r && clearTimeout(r), r = setTimeout(o, s), c.preventDefault();
      return;
    }
    o();
  };
  return t.addEventListener("keydown", a, n.shouldCapture ?? !1), () => {
    o(), t.removeEventListener("keydown", a, n.shouldCapture ?? !1);
  };
}
const Fi = {
  ł: "l",
  ø: "o",
  đ: "d",
  ð: "d",
  ħ: "h",
  ı: "i",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ς: "σ",
  ŧ: "t",
  þ: "th",
  ĳ: "ij",
  ŀ: "l"
}, dd = /[łøđðħıßæœςŧþĳŀ]/g, ji = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u, zi = new RegExp("\\p{M}", "u");
function fd(t, e, n) {
  if (e === "exact")
    return [t, n];
  if (e === "case-insensitive") {
    if (zi.test(t))
      return [t === "̇" && n ? "" : t, n];
    let o = t.toLowerCase();
    return o === "i̇" ? o = "i" : o === "ς" ? o = "σ" : o === "ß" && (o = "ss"), [o, ji.test(t)];
  }
  const s = Fi[t.toLowerCase()];
  if (s !== void 0)
    return [s, !0];
  let i = "", r = n;
  for (const o of t.normalize("NFKD")) {
    if (zi.test(o)) {
      r || (i += o);
      continue;
    }
    r = ji.test(o), i += o;
  }
  return [i.toLowerCase().replace(dd, (o) => Fi[o] ?? o), r];
}
function Co(t, e) {
  let n = "";
  const s = [], i = [];
  let r = !1;
  const o = e === "exact";
  for (let a = 0; a < t.length; ) {
    const l = t.charCodeAt(a);
    if (l < 128) {
      const h = t[a];
      n += o ? h : h.toLowerCase(), s.push(a), i.push(a + 1), r = l >= 65 && l <= 90 || l >= 97 && l <= 122, a += 1;
      continue;
    }
    const c = String.fromCodePoint(t.codePointAt(a)), [u, d] = fd(c, e, r);
    r = d;
    for (let h = 0; h < u.length; h++)
      s.push(a), i.push(a + c.length);
    n += u, a += c.length;
  }
  return { folded: n, start: s, end: i };
}
const hd = /^[\x00-\x7f]*$/;
function xo(t, e = "normalized") {
  if (hd.test(t))
    return e === "exact" ? t : t.toLowerCase();
  const n = t.normalize("NFC");
  return e === "exact" ? n : Co(n, e).folded;
}
const Eo = /[\p{L}\p{N}\p{M}]/u;
function pd(t, e) {
  const n = t.charCodeAt(e - 1);
  return n >= 56320 && n <= 57343 && e >= 2 ? t.slice(e - 2, e) : t.slice(e - 1, e);
}
function gd(t, e) {
  return e === 0 || !Eo.test(pd(t, e));
}
function md(t, e) {
  return e === t.length || !Eo.test(String.fromCodePoint(t.codePointAt(e)));
}
function _o(t, e, n) {
  if (!e)
    return [];
  switch (n) {
    case "equals":
      return t === e ? [[0, t.length]] : [];
    case "starts-with":
      return t.startsWith(e) ? [[0, e.length]] : [];
    case "ends-with":
      return t.endsWith(e) ? [[t.length - e.length, t.length]] : [];
    default: {
      const s = [];
      for (let i = t.indexOf(e); i !== -1; i = t.indexOf(e, i + 1)) {
        const r = i + e.length;
        if (n === "word-starts-with" && !gd(t, i) || n === "word-ends-with" && !md(t, r))
          continue;
        const o = s[s.length - 1];
        o && i < o[1] || s.push([i, r]);
      }
      return s;
    }
  }
}
function bd(t, e, n) {
  switch (n) {
    case "equals":
      return t === e;
    case "starts-with":
      return t.startsWith(e);
    case "ends-with":
      return t.endsWith(e);
    case "word-starts-with":
    case "word-ends-with":
      return !e || _o(t, e, n).length > 0;
    default:
      return t.includes(e);
  }
}
const Bi = (t) => t >= 55296 && t <= 56319, Vi = (t) => t >= 56320 && t <= 57343;
function vd(t, e) {
  const n = new RegExp(e.source, e.flags.includes("g") ? e.flags : e.flags + "g"), s = [];
  for (const i of t.matchAll(n)) {
    if (i[0].length === 0)
      continue;
    let r = i.index, o = i.index + i[0].length;
    r > 0 && Vi(t.charCodeAt(r)) && Bi(t.charCodeAt(r - 1)) && r--, o < t.length && Bi(t.charCodeAt(o - 1)) && Vi(t.charCodeAt(o)) && o++;
    const a = s[s.length - 1];
    a && r < a[1] ? a[1] = Math.max(a[1], o) : s.push([r, o]);
  }
  return s;
}
function yd(t) {
  return /[gy]/.test(t.flags) ? new RegExp(t.source, t.flags.replace(/[gy]/g, "")) : t;
}
const Ye = Object.freeze({ kind: "none" });
function So() {
  let t = null;
  return {
    compile(e) {
      try {
        t = new RegExp(e);
      } catch {
      }
      return t;
    },
    reset() {
      t = null;
    }
  };
}
function kd(t, e) {
  if (e.getSearchTermCallback) {
    const s = e.getSearchTermCallback(t);
    return s instanceof RegExp ? { kind: "regex", re: yd(s) } : s == null || s === "" ? Ye : typeof s != "string" ? (e.objectTermCallback?.(s), Ye) : e.match === "regex" ? Hi(e.regex, s) : { kind: "text", text: s };
  }
  const n = t.trim();
  return n ? e.match === "regex" ? Hi(e.regex, n) : { kind: "text", text: xo(n, e.behavior) } : Ye;
}
function Hi(t, e) {
  const n = t.compile(e);
  return n ? { kind: "regex", re: n } : Ye;
}
function wd(t, e, n, s) {
  if (t.kind === "none")
    return !0;
  if (t.kind === "regex")
    return t.re.test(typeof s == "function" ? s() : s);
  const i = typeof n == "function" ? n() : n;
  return bd(i, t.text, e === "regex" ? "contains" : e);
}
function Cd(t, e, n) {
  if (e.kind === "none" || !t)
    return { text: t, ranges: [] };
  if (e.kind === "regex")
    return { text: t, ranges: vd(t, e.re) };
  const s = t.normalize("NFC"), { folded: i, start: r, end: o } = Co(s, n.behavior), a = n.match === "regex" ? "contains" : n.match, l = [];
  for (const [c, u] of _o(i, e.text, a)) {
    const d = u < i.length ? r[u] : s.length, h = [r[c], Math.max(o[u - 1], d)], g = l[l.length - 1];
    g && h[0] < g[1] ? g[1] = Math.max(g[1], h[1]) : l.push(h);
  }
  return { text: s, ranges: l };
}
function xd(t, e, n = {}) {
  const { open: s = "<mark>", close: i = "</mark>", escape: r = R } = n;
  let o = "", a = 0;
  for (const [l, c] of e) {
    const u = Math.max(l, a);
    c <= u || (o += r(t.slice(a, u)) + s + r(t.slice(u, c)) + i, a = c);
  }
  return o + r(t.slice(a));
}
const Ed = "en-US";
function hn(t, e) {
  if (typeof t != "string" || t === "" || t === "auto")
    return null;
  try {
    return Intl.getCanonicalLocales(t)[0] ?? null;
  } catch {
    return x(e ?? null, "INIT", "ELEMENT").warn(`invalid locale "${t}" — ignored`), null;
  }
}
function Lo(t, e) {
  return hn(t, e) ?? hn(jt()?.locale, null) ?? hn(typeof navigator < "u" ? navigator.language : void 0, null) ?? Ed;
}
const _d = /* @__PURE__ */ new Set(["US", "CA", "MX", "BR", "JP", "KR", "TW", "HK", "IL", "PH", "IN", "ZA", "AU", "SA", "PE", "CO", "GT", "DO", "VE", "TH"]), Sd = /* @__PURE__ */ new Set(["AE", "AF", "BH", "DZ", "EG", "IQ", "IR", "JO", "KW", "LY", "OM", "QA", "SY", "SD"]), Ld = { ja: "JP", ko: "KR", he: "IL", en: "US", fa: "IR", ar: "EG" };
function Td(t) {
  try {
    const e = new Intl.Locale(t), n = (typeof e.getWeekInfo == "function" ? e.getWeekInfo() : e.weekInfo)?.firstDay;
    if (typeof n == "number" && n >= 1 && n <= 7)
      return n % 7;
    const s = e.maximize?.().region ?? e.region ?? Ld[e.language];
    if (s && _d.has(s))
      return 0;
    if (s && Sd.has(s))
      return 6;
  } catch {
  }
  return 1;
}
function Id(t) {
  try {
    const e = new Intl.DateTimeFormat(t, { hour: "numeric" }).resolvedOptions().hourCycle;
    return e ? e === "h11" || e === "h12" ? "12h" : "24h" : new Intl.DateTimeFormat(t, { hour: "numeric" }).resolvedOptions().hour12 ? "12h" : "24h";
  } catch {
    return "24h";
  }
}
function Ad(t) {
  try {
    return new Intl.DateTimeFormat(t, { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(2026, 10, 17)).map((n) => n.type === "year" ? "YYYY" : n.type === "month" ? "MM" : n.type === "day" ? "DD" : n.type === "literal" ? n.value : "").join("");
  } catch {
    return "YYYY-MM-DD";
  }
}
function Od(t) {
  let e = ".", n = ",";
  try {
    for (const s of new Intl.NumberFormat(t).formatToParts(12345675e-1))
      s.type === "decimal" ? e = s.value : s.type === "group" && (n = s.value);
  } catch {
  }
  return { decimalSeparator: e, thousandsSeparator: n };
}
const Rd = (t) => typeof t == "number" && Number.isInteger(t) && t >= 0 && t <= 6, $d = (t) => t === "12h" || t === "24h", Ui = (t) => typeof t == "string" && t !== "", Md = (t) => typeof t == "string";
function Nd(t = {}, e) {
  const n = jt() ?? {}, s = Lo(t.locale, e), i = (a, l, c) => l(t[a]) ? t[a] : l(n[a]) ? n[a] : c();
  let r;
  const o = () => r ??= Od(s);
  return {
    locale: s,
    dateFormat: i("dateFormat", Ui, () => Ad(s)),
    timeFormat: i("timeFormat", $d, () => Id(s)),
    weekStartDay: i("weekStartDay", Rd, () => Td(s)),
    decimalSeparator: i("decimalSeparator", Ui, () => o().decimalSeparator),
    thousandsSeparator: i("thousandsSeparator", Md, () => o().thousandsSeparator)
  };
}
function Pd(t, e = {}) {
  if (typeof t != "number" || !Number.isFinite(t))
    return "";
  const { minimumFractionDigits: n, maximumFractionDigits: s, shouldGroup: i = !0, ...r } = e, o = Nd(r);
  return new Intl.NumberFormat(o.locale, { minimumFractionDigits: n, maximumFractionDigits: s, useGrouping: i }).formatToParts(t).map((l) => l.type === "decimal" ? o.decimalSeparator : l.type === "group" ? o.thousandsSeparator : l.value).join("");
}
function Dd(t) {
  return Object.freeze({
    text: (e, n, s) => t.text(e, n, s),
    html: (e, n, s) => t.html(e, n, s)
  });
}
const Kd = (t, e) => t !== null && (typeof t == "object" || typeof t == "function") && Object.prototype.hasOwnProperty.call(t, e);
function Fd(t, e, n = String) {
  return e ? t.replace(/\{(\w+(?:\.\w+)*)\}/g, (s, i) => {
    let r = e;
    for (const o of i.split(".")) {
      if (!Kd(r, o))
        return s;
      r = r[o];
    }
    return r == null ? "" : n(r);
  }) : t;
}
const jd = (t) => {
  if (Array.isArray(t))
    return !0;
  if (t === null || typeof t != "object")
    return !1;
  const e = Object.getPrototypeOf(t);
  return e === Object.prototype || e === null;
};
function zd(t) {
  const e = /* @__PURE__ */ new WeakMap(), n = (s) => {
    if (typeof s == "string")
      return R(s);
    if (!jd(s))
      return s;
    const i = e.get(s);
    if (i)
      return i;
    const r = Array.isArray(s) ? [] : {};
    e.set(s, r);
    for (const [o, a] of Object.entries(s))
      r[o] = n(a);
    return r;
  };
  return n(t);
}
const Bd = {
  ariaLabels: ["buttons", "labels", "headers", "messages", "menuItems", "tooltips"],
  tooltips: ["buttons", "labels", "menuItems", "ariaLabels"]
};
function To(t) {
  const e = t.indexOf(".");
  if (e < 0)
    return [];
  const n = Bd[t.slice(0, e)];
  return n ? n.map((s) => `${s}${t.slice(e)}`) : [];
}
function Vd(t, e, n) {
  if (typeof n == "string")
    return n;
  const s = t[e];
  return typeof s == "string" ? s : e;
}
function $n(t, e, n, s, i) {
  const r = `${t}.${s}`, o = n?.[s] ?? n?.[r];
  if (typeof o == "string")
    return { template: o, source: "instance" };
  const a = jt()?.labels?.[r];
  return typeof a == "string" ? { template: a, source: "page" } : { template: Vd(e, s, i), source: "default" };
}
const Io = (t, e) => Object.prototype.hasOwnProperty.call(t, e);
function Hd(t, e, n, s) {
  const i = $n(t, e, n, s);
  if (i.source !== "default")
    return i.template;
  for (const r of To(s)) {
    if (!Io(e, r))
      continue;
    const o = $n(t, e, n, r);
    if (o.source !== "default")
      return o.template;
  }
  return i.template;
}
function Ud(t) {
  if (!t.includes("<") && !t.includes("&"))
    return t;
  if (typeof document > "u")
    return t.replace(/<[^>]*>/g, "");
  const e = document.createElement("template");
  return e.innerHTML = t, e.content.textContent ?? "";
}
function Wd(t, e, n, s = {}) {
  const i = s.tag ?? t?.localName ?? "", r = () => {
    const c = n();
    return c && typeof c == "object" ? c : null;
  }, o = (c) => Hd(i, e, r(), c), a = (c, u, d) => {
    const h = $n(i, e, r(), c, d);
    if (h.source === "instance")
      return h;
    const m = [
      [s.getTranslateCallback ? s.getTranslateCallback() : t?.translateCallback, "translateCallback"],
      [jt()?.translateCallback, "window.components.locale.translateCallback"]
    ];
    for (const [k, b] of m) {
      if (typeof k != "function")
        continue;
      const v = G(() => k({ component: i, key: `${i}.${c}`, template: h.template, params: u ?? {}, locale: Lo(s.getLocale?.(), t ?? void 0) }), { source: t, message: `${b} threw for "${i}.${c}" — the next rule decides` });
      if (v.isOk && typeof v.value == "string")
        return { template: h.template, text: v.value, source: "callback" };
    }
    return h;
  }, l = (c, u, d, h) => {
    const g = d && Vc()?.shouldEscapeLabels === !0, m = u && d && !g ? zd(u) : u;
    let k = a(c, m, h), b = !1;
    if (k.source === "default")
      for (const E of To(c)) {
        if (!Io(e, E))
          continue;
        const $ = a(E, m);
        if ($.source !== "default") {
          k = $, b = !0;
          break;
        }
      }
    let v = k.text;
    return v === void 0 && (v = Fd(k.template, m, (E) => typeof E == "number" && Number.isFinite(E) ? Pd(E, { locale: s.getLocale?.() ?? void 0 }) : String(E))), b && !d && (v = Ud(v)), g ? R(v) : v;
  };
  return {
    template: o,
    text: (c, u, d) => l(c, u, !1, d?.fallback),
    html: (c, u, d) => l(c, u, !0, d?.fallback),
    all: () => {
      const c = {};
      for (const u of Object.keys(e))
        c[u] = o(u);
      return c;
    }
  };
}
const Gd = {
  "placeholders.idle": "Type / for commands, : to search, or just start typing…",
  "placeholders.filter": "Type to filter…",
  "headers.favorites": "Favorites",
  "headers.recent": "Recent",
  "headers.commands": "Commands",
  "headers.search": "Search",
  "headers.fullscreen": "Search",
  "headers.done": "Done",
  "labels.scopeCommands": "Commands",
  "labels.scopeContexts": "Search contexts",
  "labels.scopeSearchingIn": "Searching in {ctx.name}",
  "labels.scopeFavorites": "Favorites",
  "labels.scopeRecent": "Recent",
  "labels.pageOf": "Page {ctx.page} of {ctx.total} · Results: {ctx.count}",
  "labels.lastUsed": "Last used",
  "labels.navigate": "Navigate",
  "labels.pages": "Pages",
  "labels.next": "Next",
  "labels.run": "Run",
  "labels.select": "Select",
  "labels.back": "Back",
  "labels.close": "Close",
  "labels.addFavorite": "Add to favorites",
  "labels.removeFavorite": "Remove from favorites",
  "buttons.showAll": "+{ctx.count}",
  "tooltips.addFavorite": "Add to favorites",
  "tooltips.removeFavorite": "Remove from favorites",
  "ariaLabels.dialog": "Command palette",
  "ariaLabels.input": "Command palette",
  "ariaLabels.close": "Close",
  "ariaLabels.removeToken": "Remove {ctx.name}",
  "ariaLabels.addFavorite": "Add to favorites",
  "ariaLabels.removeFavorite": "Remove from favorites",
  "ariaLabels.resultsCount": "Results: {ctx.count}",
  "ariaLabels.done": "Done",
  "messages.noResults": "No results found",
  "messages.searching": "Searching…",
  "messages.typeToSearch": "Type to search {ctx.name}",
  "messages.noFavorites": "No favorites yet — star a row with {ctx.key}",
  "messages.noRecent": "Nothing used yet"
}, L = Object.freeze({
  display: "inline",
  pageSize: 8,
  openKey: "k",
  searchDebounce: 150,
  searchBehavior: "normalized",
  searchMatch: "contains",
  feedbackDuration: 1500,
  usageStorage: "local",
  storageKey: "web-commandpalette:usage",
  maxFavoriteCount: 3,
  maxRecentCount: 3,
  favoriteKey: "d",
  favoritesKey: "f",
  recentKey: "r",
  favoritesHotkey: "g f",
  presentation: "auto",
  locale: null
}), Ao = {
  favorite: L.favoriteKey,
  favorites: L.favoritesKey,
  recent: L.recentKey
}, Oo = Object.freeze({
  behavior: L.searchBehavior,
  match: L.searchMatch
}), Yd = Object.freeze({ ...Oo, term: Ye });
function qd(t, e = Oo, n = So()) {
  return { behavior: e.behavior, match: e.match, term: kd(t, { behavior: e.behavior, match: e.match, regex: n }) };
}
const Jd = (t) => t == null ? "" : String(t);
function Xe(t, e) {
  return e.term.kind === "none" ? !0 : t.some((n) => {
    const s = Jd(n);
    return s !== "" && wd(e.term, e.match, () => xo(s, e.behavior), s);
  });
}
function Xd(t) {
  return [t.text, t.trigger, ...t.aliases ?? [], t.description];
}
function Qd(t) {
  return [t.text, t.trigger, ...t.aliases ?? [], t.description];
}
function Zd(t) {
  const e = typeof t.value == "string" || typeof t.value == "number" ? t.value : null;
  return [t.text, e, t.description];
}
function ef(t, e) {
  return t.filter((n) => Xe(Xd(n), e));
}
function tf(t, e) {
  return t.filter((n) => Xe(Qd(n), e));
}
function nf(t, e) {
  return t.filter((n) => Xe(Zd(n), e));
}
function Wi(t, e) {
  return e.term.kind === "none" ? [] : t.filter((n) => Xe([n.text, n.trigger, ...n.aliases ?? []], e));
}
function Gi(t, e) {
  const n = e.toLowerCase();
  return t.find((s) => [s.trigger, ...s.aliases ?? []].some((i) => i.toLowerCase() === n));
}
const Yi = 50, sf = 14, rf = 1440 * 60 * 1e3, of = (t) => !t || t === "global" ? "global" : t.contextId;
function Le(t) {
  switch (t.kind) {
    case "command":
      return `command:${t.commandId}`;
    case "context":
      return `context:${t.contextId}`;
    case "result":
      return `result:${of(t.scope)}:${t.result?.id}`;
    case "run":
      return `run:${t.commandId}:${JSON.stringify((t.selections ?? []).map((e) => [e.stepId, e.optionId ?? e.value]))}`;
  }
}
function st(t, e = Date.now()) {
  const n = Math.max(0, e - t.lastUsed) / rf;
  return t.count * Math.pow(0.5, n / sf);
}
const af = (t) => !!t && typeof t == "object" && typeof t.key == "string" && typeof t.kind == "string";
class cf {
  #e = /* @__PURE__ */ new Map();
  #s;
  #a;
  #r;
  #o = 0;
  constructor(e, n, s = () => {
  }) {
    this.#s = e, this.#a = n, this.#r = s;
  }
  /** (Re)load from persistence. A superseded load's late result is dropped. */
  load() {
    const e = ++this.#o, n = (i) => {
      e === this.#o && (this.#e = new Map((Array.isArray(i) ? i : []).filter(af).map((r) => [r.key, { ...r }])), this.#a());
    };
    let s;
    try {
      s = this.#s?.load();
    } catch (i) {
      return this.#r(i), n([]);
    }
    s && typeof s.then == "function" ? s.then(n, (i) => {
      this.#r(i), n([]);
    }) : n(s);
  }
  get(e) {
    return this.#e.get(e);
  }
  isFavorite(e) {
    return this.#e.get(e)?.isFavorite ?? !1;
  }
  /** A use: count it and refresh its label/payload. */
  record(e, n = Date.now()) {
    const s = Le(e), i = this.#e.get(s), r = { ...qi(e), key: s, count: (i?.count ?? 0) + 1, lastUsed: n, isFavorite: i?.isFavorite ?? !1 };
    return this.#c(r), r;
  }
  /** Star / unstar. Returns the new state. */
  toggleFavorite(e, n = Date.now()) {
    const s = Le(e), i = this.#e.get(s), r = i ? { ...i, isFavorite: !i.isFavorite } : { ...qi(e), key: s, count: 0, lastUsed: n, isFavorite: !0 };
    return this.#c(r), r.isFavorite;
  }
  /** Starred entries, most recently starred/used first. */
  favorites() {
    return [...this.#e.values()].filter((e) => e.isFavorite).sort((e, n) => n.lastUsed - e.lastUsed);
  }
  /** Used, non-favorite entries by frecency. */
  recent(e, n = Date.now()) {
    return e <= 0 ? [] : [...this.#e.values()].filter((s) => !s.isFavorite && s.count > 0).sort((s, i) => st(i, n) - st(s, n) || i.lastUsed - s.lastUsed).slice(0, e);
  }
  all() {
    return [...this.#e.values()];
  }
  #c(e) {
    this.#e.set(e.key, e), this.#u(), this.#a();
    try {
      const n = this.#s?.save(e, this.all());
      n && typeof n.then == "function" && n.catch(this.#r);
    } catch (n) {
      this.#r(n);
    }
  }
  #u() {
    const e = [...this.#e.values()].filter((s) => !s.isFavorite);
    if (e.length <= Yi) return;
    const n = Date.now();
    e.sort((s, i) => st(i, n) - st(s, n) || i.lastUsed - s.lastUsed);
    for (const s of e.slice(Yi)) this.#e.delete(s.key);
  }
}
function qi(t) {
  const e = {};
  for (const [n, s] of Object.entries(t)) s !== void 0 && (e[n] = s);
  return e;
}
function lf(t) {
  return {
    load: async () => (await t.load())?.entries ?? [],
    save: (e, n) => t.save({ entries: [...n] })
  };
}
const He = (t) => t.map((e) => ({ ...e })), pn = (t) => JSON.parse(JSON.stringify(t)), gs = (t) => t ? `Mod+${t}` : "", Ut = (t) => ld(gs(t)), Mn = (t) => Ht(t ?? void 0).length > 1;
function Ji(t) {
  const e = () => !t.isOpen(), s = Ki(document, () => [
    // Commands first: the first full match wins, so a command beats a built-in on the same keys.
    ...t.commands().filter((r) => Mn(r.shortcut)).map((r) => ({ shortcut: r.shortcut, run: (o) => t.runCommand(r, o), isEnabled: e })),
    ...Array.from(t.sequences?.() ?? [], ([r, o]) => ({ shortcut: r, run: () => o(), isEnabled: e }))
  ]), i = Ki(document, () => [
    { shortcut: gs(t.openKey()), run: () => t.toggle() }
  ]);
  return () => {
    s(), i();
  };
}
function uf(t, e, n, s = Ao, i = !1) {
  if (Vu(t)) return !1;
  const r = (c) => od(t, gs(c));
  if (r(s.favorite))
    return e.toggleFavorite(), t.preventDefault(), !0;
  if (r(s.favorites))
    return e.showUsage("favorites"), t.preventDefault(), !0;
  if (r(s.recent))
    return e.showUsage("recent"), t.preventDefault(), !0;
  const o = n.selectionStart ?? 0, a = n.selectionEnd ?? 0, l = () => (t.preventDefault(), !0);
  switch (t.key) {
    case "ArrowDown":
      return e.move("down"), l();
    case "ArrowUp":
      return e.move("up"), l();
    case "PageDown":
      return e.move("pageDown"), l();
    case "PageUp":
      return e.move("pageUp"), l();
    case "Home":
      return e.move("home"), l();
    case "End":
      return e.move("end"), l();
    case "Enter":
      return e.commit(), l();
    case "Tab":
      return t.shiftKey ? (e.canStepBack && e.back(), l()) : (e.select(), l());
    case "Escape":
      return e.back(), l();
    case "ArrowLeft":
    case "ArrowRight":
      return t.key === "ArrowLeft" !== i ? e.isPaginated && o === a && o <= e.lockedLength ? (e.turnPage(-1), l()) : e.lockedLength && o === a && o <= e.lockedLength ? l() : !1 : e.isPaginated && o === a && a === n.value.length ? (e.turnPage(1), l()) : !1;
    case "Backspace":
      return e.canStepBack ? o === a && o <= e.lockedLength ? (e.back(), l()) : o < e.lockedLength ? l() : !1 : !1;
  }
  return !1;
}
const df = ["INIT", "DATA", "UI", "INTERACTION"], ms = fr("COMMANDPALETTE", df), { enableLogging: Bf, disableLogging: Vf, resetLogging: Hf, setLogLevel: Uf, setCategoryLevel: Wf, LOGGING_CATEGORIES: Gf } = ms;
function Xi(t) {
  return { id: t.id, name: t.text, trigger: t.trigger };
}
const Qi = 8, Nn = Object.freeze({
  commands: Object.freeze([]),
  contexts: Object.freeze([]),
  searchCallback: null,
  getStepOptionsCallback: null,
  display: L.display,
  pageSize: L.pageSize,
  searchDebounce: L.searchDebounce,
  searchBehavior: L.searchBehavior,
  searchMatch: L.searchMatch,
  labels: null,
  translateCallback: null,
  locale: L.locale,
  usage: null,
  maxRecentCount: L.maxRecentCount,
  maxFavoriteCount: L.maxFavoriteCount,
  favoriteKey: L.favoriteKey
});
function Zi(t, e, n) {
  const s = t;
  for (const [i, r] of Object.entries(e)) {
    if (!(i in Nn)) {
      n?.(i);
      continue;
    }
    s[i] = r === void 0 ? Nn[i] : r;
  }
  return t;
}
const ff = (t) => {
  const e = wo(t).flat();
  return e.length ? e : [t];
};
function qe(t) {
  const e = { title: t.text, icon: t.icon };
  return t.tooltip && (e.tooltip = t.tooltip), t.cssClass && (e.cssClass = t.cssClass), t.isDisabled && (e.isDisabled = !0), t.isDanger && (e.isDanger = !0), e;
}
function hf(t, e, n) {
  return {
    kind: "command",
    ...qe(e),
    meta: t.description,
    keys: n && t.shortcut ? ff(t.shortcut) : [t.trigger],
    section: n,
    key: Le({ kind: "command", label: t.text, commandId: t.id }),
    ref: t
  };
}
function er(t, e) {
  return {
    kind: "context",
    title: t.text,
    meta: t.description,
    icon: t.icon,
    keys: [t.trigger],
    section: e,
    key: Le({ kind: "context", label: t.text, contextId: t.id }),
    ref: t
  };
}
function tr(t, e, n) {
  const s = Le(t === "command" ? { kind: t, label: e.text, commandId: e.id } : { kind: t, label: e.text, contextId: e.id }), i = { kind: t, title: e.text, meta: e.description, icon: e.icon, badge: e.trigger, key: s, ref: e };
  return n ? { ...i, ...qe(n) } : i;
}
function Ue(t) {
  return { kind: "option", title: t.text, meta: t.description, icon: t.icon, ref: t };
}
function pf(t, e) {
  return {
    kind: "result",
    title: t.title,
    meta: t.subtitle,
    icon: t.icon,
    badge: t.badge,
    badgeVariant: t.badgeVariant,
    group: typeof t.group == "string" && t.group ? t.group : void 0,
    scope: e,
    key: Le({ kind: "result", label: t.title, result: t, scope: e }),
    ref: t
  };
}
function gf(t) {
  if (!t.some((s) => s.group)) return t;
  const e = [], n = /* @__PURE__ */ new Map();
  for (const s of t) {
    const i = s.group ?? "";
    let r = n.get(i);
    r || (n.set(i, r = []), e.push(i)), r.push(s);
  }
  return e.flatMap((s) => n.get(s));
}
const nr = (t, e) => e.optionId != null ? t.id === e.optionId : t.text === e.label;
function Ro(t, e) {
  return Object.defineProperty(t, "signal", { value: e, enumerable: !1, configurable: !0 });
}
const mf = Object.freeze([]);
function bf(t, e) {
  return Object.defineProperty(Ro(t, e), "entries", { value: mf, enumerable: !1, configurable: !0 });
}
const vf = (t) => !!t && (typeof t == "object" || typeof t == "function") && typeof t.then == "function";
class yf {
  #e;
  // ── public, read-only view state ──────────────────────────────────────────
  mode = "idle";
  /** The input's text, as the machine wants it displayed. */
  input = "";
  /** Characters at the start of `input` the user can't edit (the locked prefix). */
  lockedLength = 0;
  /** Rows on the current page. */
  items = [];
  activeIndex = -1;
  /** Bumped whenever `items` is replaced (vs. just the active row moving). */
  listVersion = 0;
  isLoading = !1;
  /** The empty-state label when `items` is empty and nothing is loading (resolved when drawn). */
  emptyLabel = null;
  /** The query to `<mark>` in titles (as typed, trimmed). */
  highlight = "";
  page = 1;
  totalPages = 1;
  totalResults = 0;
  /** Home screen: favorites / recent rows not shown (beyond the limits). */
  homeMore = { favorites: 0, recent: 0 };
  // ── wizard / context state ────────────────────────────────────────────────
  command = null;
  stepIndex = -1;
  selections = [];
  context = null;
  /** The running command's step list with chosen options' branch steps spliced in. */
  #s = [];
  /** Branch steps carried by each selection's option, parallel to `selections`. */
  #a = [];
  /** Remembered answers of a replayed run (offered first; Enter accepts the rest). */
  #r = null;
  /** All search hits (every page) in a search mode. */
  #o = [];
  /** A static step's full option set (null = not loaded yet). */
  #c = null;
  #u = "";
  /**
   * Every provider call (search, live / static step options) goes through core's one "latest request wins"
   * runner (SPEC §12.22): debounce, AbortSignal supersede, late answers dropped, and the loader only while an
   * ASYNC task runs — a synchronous answer applies with no loader flash. `#debounce` is set per run.
   */
  #w;
  #C = 0;
  /** The latest run's "failed" handler (the runner reports errors of the latest run only). */
  #h = null;
  /**
   * The palette's labels resolver (core `createLabels`) over the host's `labels` +
   * `translateCallback` — the engine's own texts go through it; a UI resolves its chrome
   * strings (`ariaLabels.*`, `headers.*`, …) through it too, under the same rules.
   */
  labels;
  /** What a render ctx carries as `ctx.labels` (core `createLabelsView` over {@link labels} — the whole chain, read live). */
  labelsView;
  /** The merged settings (defaults ← constructor options ← every `setOptions`). */
  #t;
  /**
   * @param host    the hooks (`changed`, `effect`, optional `context` / `element` / `error`) — not settings.
   * @param options the settings; a missing (or `undefined`) key takes the element's default.
   */
  constructor(e, n = {}) {
    this.#e = e, this.#t = Zi({ ...Nn }, n), this.labels = Wd(e.element?.() ?? null, Gd, () => this.#t.labels, {
      tag: "web-command-palette",
      getTranslateCallback: () => this.#t.translateCallback,
      getLocale: () => this.#t.locale
    }), this.labelsView = Dd(this.labels), this.#w = Wu({
      debounceMs: () => this.#C,
      loadingChangeCallback: (s) => {
        this.isLoading = s, s && this.#n();
      },
      errorCallback: (s) => {
        this.#e.error?.("provider failed", s), this.#h?.();
      }
    }), this.#f();
  }
  // ── options ───────────────────────────────────────────────────────────────
  /** The merged settings, read-only (the live object — change them through {@link setOptions}). */
  getOptions() {
    return this.#t;
  }
  /**
   * Merge `partial` into the current settings and apply what it names: `commands` / `contexts` / the home
   * limits rebuild the current list, `search-behavior` / `search-match` re-run the current search, `page-size`
   * re-pages, `display` re-lays the wizard step, `usage` re-reads the favorites / recents. A key set to
   * `undefined` goes back to its default. Every named key counts as changed (the same array passed again
   * after an in-place edit refreshes too); callbacks and `search-debounce` apply on their next use. A key that
   * is not an option is ignored with a warning (`COMMANDPALETTE:INIT`).
   */
  setOptions(e) {
    const n = (i) => i in e;
    Zi(
      this.#t,
      e,
      (i) => (this.#e.log?.().INIT ?? ms.loggers.INIT).warn(`CommandPaletteEngine.setOptions(): "${i}" is not an option — ignored`)
    );
    let s = !1;
    (n("commands") || n("contexts") || n("maxRecentCount") || n("maxFavoriteCount") || n("favoriteKey")) && (this.#ie(), s = !0), n("usage") && (this.usageChanged(), s = !0), n("display") && (this.#O(), s = !0), n("pageSize") && (this.#E(), s = !0), (n("searchBehavior") || n("searchMatch")) && (this.#ve(), s = !0), !s && (n("labels") || n("translateCallback") || n("locale")) && this.labelsChanged();
  }
  // ── host helpers ──────────────────────────────────────────────────────────
  /** A callback ctx with the component context attached (when the host supplies it). */
  #x(e) {
    return this.#e.context ? this.#e.context(e) : e;
  }
  /** A render ctx (`PaletteRenderContext`): the component context + `labels` (non-enumerable — the ctx stays plain JSON). */
  #b(e) {
    return Object.defineProperty(e, "labels", { value: this.labelsView, enumerable: !1, configurable: !0 }), this.#x(e);
  }
  /** Resolve a command's action-item fields (`get*Callback` wins) against the render-time ctx. */
  #p(e) {
    return Ju(e, this.#b({ selections: [] }));
  }
  /** The commands to offer: the host's list minus hidden ones (`isVisible` / `getIsVisibleCallback`). */
  #I() {
    return this.#t.commands.filter((e) => this.#p(e).isVisible);
  }
  /** Command rows (resolved) for a list of commands. */
  #v(e, n) {
    return e.map((s) => hf(s, this.#p(s), n));
  }
  /** Whether `command` may run right now (visible and not disabled). */
  isCommandEnabled(e) {
    const n = this.#p(e);
    return n.isVisible && !n.isDisabled;
  }
  // ── derived view ──────────────────────────────────────────────────────────
  get step() {
    return this.#s[this.stepIndex] ?? null;
  }
  /** The editable part of the input (after the locked prefix) — the search term. */
  get term() {
    return this.input.slice(this.lockedLength);
  }
  get isPaginated() {
    return (this.mode === "context-search" || this.mode === "global-search") && this.totalPages > 1;
  }
  /** Esc/Backspace step back (rather than close) in these modes. */
  get canStepBack() {
    return this.mode === "command-step" || this.mode === "context-search" || this.usageView !== null;
  }
  /** The full favorites/recent list being shown, or null. */
  get usageView() {
    return this.mode === "favorites-list" ? "favorites" : this.mode === "recent-list" ? "recent" : null;
  }
  /** Enter would accept the remembered answers still ahead (a replayed run). */
  get canRun() {
    return this.mode === "command-step" && !!this.#r;
  }
  /** The active row's star state; `undefined` when it can't be starred. */
  get activeFavorite() {
    return this.items[this.activeIndex]?.favorite;
  }
  /** Text of the context pill, or null when hidden. */
  get contextText() {
    const e = this.labels;
    switch (this.mode) {
      case "command-list":
        return e.text("labels.scopeCommands");
      case "context-list":
        return e.text("labels.scopeContexts");
      case "command-step":
        return this.command ? this.#p(this.command).text : null;
      case "context-search":
        return this.context ? e.text("labels.scopeSearchingIn", { ctx: Xi(this.context) }) : null;
      case "favorites-list":
        return e.text("labels.scopeFavorites");
      case "recent-list":
        return e.text("labels.scopeRecent");
      default:
        return null;
    }
  }
  get placeholder() {
    const e = this.labels;
    return this.mode === "command-step" ? this.step?.placeholder || e.text("placeholders.filter") : this.usageView ? e.text("placeholders.filter") : e.text("placeholders.idle");
  }
  /** Tokens-display fragments, or null when the tokens row is not in use. */
  get tokens() {
    if (this.mode !== "command-step" || this.#t.display !== "tokens" || !this.command) return null;
    const e = [{ type: "command", label: this.command.trigger }];
    this.selections.forEach((s, i) => {
      const r = this.#$(s.stepId)?.prompt?.trim();
      r && e.push({ type: "prompt", label: r }), e.push({ type: "selection", label: s.label, index: i });
    });
    const n = this.step?.prompt?.trim();
    return n && e.push({ type: "prompt", label: n }), e;
  }
  /**
   * The running/just-finished command's answers as prompt + answer fragments
   * (`to` `Staging` `branch` `main`) — what the confirmation panel shows.
   */
  get answerParts() {
    const e = [];
    return this.selections.forEach((n, s) => {
      const i = this.#$(n.stepId)?.prompt?.trim();
      i && e.push({ type: "prompt", label: i }), e.push({ type: "selection", label: n.label, index: s });
    }), e;
  }
  /** `"/deploy to Staging branch main"` — the command and its answers so far. */
  get sentence() {
    return this.#k();
  }
  /** The empty-state text (`emptyLabel` resolved as plain text), or null. */
  get emptyText() {
    return this.emptyLabel ? this.labels.text(this.emptyLabel.key, this.emptyLabel.params) : null;
  }
  /** The pagination row's label (`labels.pageOf`; raw numbers — core `createLabels` formats them for display), or null on a single page. */
  get pageLabel() {
    return this.totalPages <= 1 ? null : {
      key: "labels.pageOf",
      params: { ctx: { page: this.page, total: this.totalPages, count: this.totalResults } }
      // numbers: core formats them
    };
  }
  /** The pagination row as plain text, or null on a single page. */
  get pageText() {
    const e = this.pageLabel;
    return e ? this.labels.text(e.key, e.params) : null;
  }
  // ── lifecycle ─────────────────────────────────────────────────────────────
  /** Back to the idle home screen, dropping all wizard/search state. */
  reset() {
    this.#d(), this.#g(), this.context = null, this.input = "", this.#f(), this.#n();
  }
  /** Stop timers and in-flight requests (on close / disconnect). */
  dispose() {
    this.#d();
  }
  // ── search rules (core /search, SPEC §12.11) ─────────────────────────────
  /** Compiles `search-match="regex"` terms, keeping this palette's last valid pattern. */
  #y = So();
  #H = null;
  /** `search-debounce` (default 150 ms). */
  #se() {
    return this.#t.searchDebounce;
  }
  #U() {
    return {
      behavior: this.#t.searchBehavior,
      match: this.#t.searchMatch
    };
  }
  /** A typed needle prepared under the current `search-behavior` / `search-match`. */
  #A(e) {
    return qd(e, this.#U(), this.#y);
  }
  /** {@link highlight} prepared for `<mark>`ing titles — same rules as the filter. */
  get highlightQuery() {
    const { behavior: e, match: n } = this.#U(), s = `${e}|${n}|${this.highlight}`;
    return this.#H?.key !== s && (this.#H = { key: s, query: this.#A(this.highlight) }), this.#H.query;
  }
  /** `search-behavior` / `search-match` changed — re-run the current search under the new rules. */
  #ve() {
    this.#y.reset(), this.#H = null, this.mode === "idle" ? this.#n() : this.setInput(this.input);
  }
  /** commands / contexts / the home limits changed — refresh views derived from them. */
  #ie() {
    this.mode === "idle" ? (this.#f(), this.#n()) : (this.mode === "command-list" || this.mode === "context-list") && this.setInput(this.input);
  }
  /** Favorites/recents changed — rebuild the home screen, or re-sync the stars on the current list. */
  usageChanged() {
    if (this.#ye()) {
      this.#n();
      return;
    }
    const e = this.#t.usage;
    for (const n of this.#o)
      n.favorite !== void 0 && n.key && (n.favorite = e?.isFavorite(n.key) ?? !1);
    this.listVersion++, this.#n();
  }
  /**
   * A value the render ctx carries changed (`labels` / `locale` / `translateCallback`, the page-wide locale — the
   * element calls this from `localeChanged()`): re-run the shown command rows' `get*Callback`s IN PLACE — the mode,
   * the query, the wizard answers and the active row are kept; no provider is called again.
   */
  labelsChanged() {
    if (!this.#ye()) {
      for (const e of /* @__PURE__ */ new Set([...this.items, ...this.#o]))
        e.kind === "command" && (delete e.tooltip, delete e.cssClass, delete e.isDisabled, delete e.isDanger, Object.assign(e, qe(this.#p(e.ref))));
      this.listVersion++;
    }
    this.#n();
  }
  /** The home screen / a full favorites-recent list: rebuilt (the command rows re-resolved), the active row kept.
   *  False in any other mode. */
  #ye() {
    const e = this.usageView;
    if (this.mode === "idle" || e) {
      const n = this.items[this.activeIndex];
      if (e ? this.#_(e, this.input) : this.#f(), n) {
        const s = this.items.findIndex((r) => r.key === n.key && r.section === n.section), i = s >= 0 ? s : this.items.findIndex((r) => r.key === n.key);
        i >= 0 && (this.activeIndex = i);
      }
      return !0;
    }
    return !1;
  }
  /**
   * `page-size` changed — re-page the current search results client-side, keeping the
   * first visible row on screen. Other modes don't paginate; a pending provider call
   * pages its results with the new size when it lands.
   */
  #E() {
    if (this.mode !== "context-search" && this.mode !== "global-search") return;
    const e = Math.max(1, this.#t.pageSize), n = this.items.length ? this.#o.indexOf(this.items[0]) : 0;
    this.totalPages = Math.max(1, Math.ceil(this.#o.length / e)), this.#me(Math.floor(Math.max(0, n) / e) + 1), this.#n();
  }
  /** `display` changed — re-lay the current step's input/tokens, keeping the typed query. */
  #O() {
    this.mode === "command-step" && (this.#ce(this.#u), this.#n());
  }
  // ── input ─────────────────────────────────────────────────────────────────
  /** The input's value changed (user typing, or a programmatic `openWith`). */
  setInput(e) {
    if (this.input = e, this.mode === "command-step" && this.command) {
      if (this.#t.display === "inline") {
        const s = this.#ae();
        if (!e.startsWith(s)) return this.#W(e);
        this.#X(e.slice(s.length));
      } else
        this.#X(e);
      return;
    }
    if (this.mode === "context-search" && this.context) {
      const s = this.context.trigger + " ";
      if (!e.startsWith(s)) return this.#W(e);
      this.#Z(e.slice(s.length));
      return;
    }
    const n = this.usageView;
    if (n) {
      this.#_(n, e), this.#n();
      return;
    }
    this.#G(e);
  }
  /** The locked prefix was broken (e.g. select-all + type): drop the mode and re-route. */
  #W(e) {
    this.#d(), this.#g(), this.context = null, this.lockedLength = 0, this.#G(e);
  }
  #g() {
    this.command = null, this.stepIndex = -1, this.selections = [], this.#a = [], this.#s = [], this.#r = null, this.#c = null;
  }
  #G(e) {
    this.#d(), this.lockedLength = 0;
    const n = e.trimStart();
    n ? n.startsWith("/") ? this.#q(n) : n.startsWith(":") ? this.#ue(n) : this.#de(n.trim()) : this.#f(), this.#n();
  }
  #f() {
    this.mode = "idle", this.lockedLength = 0, this.highlight = "", this.isLoading = !1, this.emptyLabel = null;
    const e = this.#t.usage ?? null, n = (i, r) => {
      const o = this.#Y(i, !0);
      return this.homeMore[i] = Math.max(0, o.length - r), o.slice(0, r);
    };
    this.homeMore = { favorites: 0, recent: 0 };
    const s = (i) => e && i.key ? { ...i, favorite: e.isFavorite(i.key) } : i;
    this.#L([
      ...e ? n("favorites", this.#t.maxFavoriteCount) : [],
      ...e ? n("recent", this.#t.maxRecentCount) : [],
      ...this.#v(this.#I(), "commands").map(s),
      ...this.#t.contexts.map((i) => s(er(i, "contexts")))
    ]);
  }
  /** Rows for every visible favorite / recent entry. `compact` = one-line home rows (no meta). */
  #Y(e, n) {
    const s = this.#t.usage;
    return s ? (e === "favorites" ? s.favorites() : s.recent(Number.MAX_SAFE_INTEGER)).map((r) => this.#re(r, e, n)).filter((r) => !!r) : [];
  }
  /** A remembered entry as a row — or null when it points at a command/context this user no longer has. */
  #re(e, n, s) {
    const i = { kind: "usage", section: n, favorite: e.isFavorite, key: e.key, ref: e }, r = (o) => s ? void 0 : o;
    switch (e.kind) {
      case "command": {
        const o = this.#I().find((a) => a.id === e.commandId);
        return o ? { ...i, ...qe(this.#p(o)), meta: r(o.description), keys: [o.trigger] } : null;
      }
      case "run": {
        const o = this.#I().find((l) => l.id === e.commandId);
        if (!o) return null;
        const a = this.#p(o);
        return { ...i, ...qe(a), title: e.label, meta: r(a.text) };
      }
      case "context": {
        const o = this.#t.contexts.find((a) => a.id === e.contextId);
        return o ? { ...i, title: o.text, meta: r(o.description), icon: o.icon, keys: [o.trigger] } : null;
      }
      case "result":
        return e.result ? { ...i, title: e.result.title, meta: r(e.result.subtitle), icon: e.result.icon } : null;
    }
    return null;
  }
  /**
   * Show every favorite / recent item (Ctrl/⌘+F / R, `g f`). Typing filters; Esc or
   * Backspace on an empty input goes home. Asking for the view already shown goes
   * home too, so the shortcut toggles. No-op when favorites are off.
   */
  showUsage(e) {
    if (this.#t.usage) {
      if (this.usageView === e) {
        this.reset();
        return;
      }
      this.#d(), this.#g(), this.context = null, this.lockedLength = 0, this.#_(e, ""), this.#n();
    }
  }
  #_(e, n) {
    this.mode = e === "favorites" ? "favorites-list" : "recent-list", this.input = n;
    const s = n.trim();
    this.highlight = s, this.isLoading = !1;
    const i = this.#Y(e, !1);
    this.emptyLabel = i.length ? { key: "messages.noResults" } : e === "favorites" ? { key: "messages.noFavorites", params: { ctx: { key: Ut(this.#t.favoriteKey) } } } : { key: "messages.noRecent" }, this.#L(s ? i.filter((r) => Xe([r.title, r.meta], this.#A(s))) : i);
  }
  // ── favorites ─────────────────────────────────────────────────────────────
  /** Star / unstar row `index` (default: the active row). No-op for rows that can't be starred. */
  toggleFavorite(e = this.activeIndex) {
    const n = this.items[e], s = this.#t.usage;
    if (!n || n.favorite === void 0 || !s) return;
    const i = this.#oe(n);
    i && (this.mode === "idle" && (this.activeIndex = e), s.toggleFavorite(i));
  }
  #oe(e) {
    switch (e.kind) {
      case "usage":
        return e.ref;
      case "command": {
        const n = e.ref;
        return { kind: "command", label: n.text, commandId: n.id };
      }
      case "context": {
        const n = e.ref;
        return { kind: "context", label: n.text, contextId: n.id };
      }
      case "result": {
        const n = e.ref;
        return { kind: "result", label: n.title, result: pn(n), scope: e.scope ?? "global" };
      }
      default:
        return null;
    }
  }
  #pe(e) {
    this.#t.usage?.record(e);
  }
  // ── commands ──────────────────────────────────────────────────────────────
  #q(e) {
    const n = e.indexOf(" ");
    if (n >= 0) {
      const i = Gi(this.#I(), e.slice(0, n));
      if (i && (this.#K(i, e.slice(n + 1).trimStart()) || this.command === i)) return;
    }
    const s = e.slice(1).trim();
    this.mode = "command-list", this.highlight = s, this.isLoading = !1, this.emptyLabel = { key: "messages.noResults" }, this.#L(this.#R(this.#v(ef(this.#I(), this.#A(s)))));
  }
  /** Mark starrable rows with their current star state (only when favorites are on). */
  #R(e) {
    const n = this.#t.usage;
    if (!n) return e;
    for (const s of e) s.key && (s.favorite = n.isFavorite(s.key));
    return e;
  }
  /**
   * Enter a command: instant commands fire immediately; otherwise start the wizard.
   * `replay` = remembered answers to offer first (a recent run).
   */
  enterCommand(e, n = "", s) {
    this.#K(e, n, s), this.#n();
  }
  /** Returns true when the command ran (a terminal effect fired). A disabled / hidden command does nothing. */
  #K(e, n, s) {
    if (!this.isCommandEnabled(e)) return !1;
    if (!e.steps?.length)
      return this.#F(
        { type: "action", command: e, selections: [] },
        { kind: "command", label: e.text, commandId: e.id }
      );
    this.#d(), this.context = null, this.#g(), this.command = e, this.#s = [...e.steps], this.#r = s?.length ? He(s) : null;
    const i = this.#l(-1);
    return i < 0 ? this.#F({ type: "action", command: e, selections: [] }, null, () => {
      this.command === e && this.mode !== "command-step" && this.#g();
    }) : (this.mode = "command-step", this.stepIndex = i, this.#M(n), !1);
  }
  /**
   * Report a terminal effect to the host. Records `target` once the host accepts
   * it; runs `onVeto` when it vetoes (`false`, now or later). Returns true — the
   * flow is over either way (a veto has already restored the state).
   */
  #F(e, n, s) {
    const i = () => {
      n && this.#pe(n);
    }, r = () => {
      s?.(), this.#n();
    };
    let o;
    try {
      o = this.#e.effect(e);
    } catch (a) {
      return this.#e.error?.("effect failed", a), r(), !0;
    }
    return o === !1 ? r() : vf(o) ? o.then(
      (a) => a === !1 ? r() : i(),
      (a) => {
        this.#e.error?.("effect failed", a), r();
      }
    ) : i(), !0;
  }
  #$(e) {
    return this.#s.find((n) => n.id === e);
  }
  /** Drop answers from `index` on and rebuild the plan from the branches that remain. */
  #j(e) {
    this.selections = this.selections.slice(0, e), this.#a = this.#a.slice(0, e);
    const n = [...this.command?.steps ?? []];
    this.selections.forEach((s, i) => {
      const r = this.#a[i];
      r?.length && n.splice(n.findIndex((o) => o.id === s.stepId) + 1, 0, ...r);
    }), this.#s = n;
  }
  /** Index of the next step after `from` whose `getIsVisibleCallback` passes, or -1. */
  #l(e) {
    const n = this.#s;
    for (let s = e + 1; s < n.length; s++) {
      const i = n[s];
      if (typeof i.getIsVisibleCallback != "function") return s;
      const r = this.#b({ commandId: this.command?.id ?? "", stepId: i.id, selections: He(this.selections) });
      let o = !0;
      try {
        o = i.getIsVisibleCallback(r) !== !1;
      } catch (a) {
        this.#e.error?.("getIsVisibleCallback failed", a);
      }
      if (o) return s;
    }
    return -1;
  }
  /** `"/assign iPad Air to "` — everything before the current step's editable text. */
  #ae() {
    return this.command ? this.#k() + (this.step?.prompt ?? " ") : "";
  }
  /** `"/assign iPad Air to John"` — the command and its answers so far. */
  #k() {
    let e = this.command?.trigger ?? "";
    for (const n of this.selections) e += (this.#$(n.stepId)?.prompt ?? " ") + n.label;
    return e;
  }
  #ce(e) {
    if (this.#t.display === "inline") {
      const n = this.#ae();
      this.input = n + e, this.lockedLength = n.length;
    } else
      this.input = e, this.lockedLength = 0;
  }
  #le(e) {
    return e ? this.#r?.find((n) => n.stepId === e.id) : void 0;
  }
  /** Option rows for the current step; on an empty query a remembered answer goes first. */
  #J(e) {
    const n = this.#le(this.step);
    if (!n || this.#u.trim()) return e.map(Ue);
    const s = this.labels.text("labels.lastUsed"), i = e.findIndex((o) => nr(o, n));
    if (i >= 0) {
      const o = e.filter((a, l) => l !== i);
      return [{ ...Ue(e[i]), isDefault: !0, badge: s }, ...o.map(Ue)];
    }
    const r = { text: n.label, value: n.value };
    return n.optionId != null && (r.id = n.optionId), [{ ...Ue(r), isDefault: !0, badge: s, selection: n }, ...e.map(Ue)];
  }
  #M(e) {
    this.#d(), this.#c = null, this.#u = e, this.highlight = e.trim(), this.#ce(e), this.emptyLabel = null, this.#L(this.#J([]));
    const n = this.step;
    n.isLiveSearch ? this.#B(e, !0) : n.options ? (this.#c = n.options, this.#z()) : this.#B("", !1);
  }
  #X(e) {
    if (this.#u = e, this.highlight = e.trim(), this.step?.isLiveSearch) {
      this.#B(e, !0, this.#se()), this.#n();
      return;
    }
    this.#c && this.#z(), this.#n();
  }
  #z() {
    const e = nf(this.#c ?? [], this.#A(this.#u));
    this.isLoading = !1, this.emptyLabel = { key: "messages.noResults" }, this.#L(this.#J(e));
  }
  /** `isLive`: the result IS the list (search step); else it's the full set to filter. */
  #B(e, n, s = 0) {
    const i = this.step, r = i.getOptionsCallback ?? this.#t.getStepOptionsCallback, o = this.command;
    if (!r) {
      this.#c = [], this.#z();
      return;
    }
    this.#fe(
      (a) => r(this.#b(Ro({ commandId: o.id, stepId: i.id, term: e, selections: He(this.selections) }, a))),
      (a) => {
        const l = a ?? [];
        n ? (this.isLoading = !1, this.emptyLabel = { key: "messages.noResults" }, this.#L(this.#J(l))) : (this.#c = l, this.#z());
      },
      s
    );
  }
  /** Record an answer and advance (or complete). Returns true when the command completed. */
  #N(e, n) {
    this.selections = [...this.selections, e], this.#a = [...this.#a, n], n?.length && this.#s.splice(this.stepIndex + 1, 0, ...n);
    const s = this.#l(this.stepIndex);
    if (s < 0) {
      this.#d();
      const i = this.command, r = He(this.selections), o = r.length;
      return this.#F(
        { type: "action", command: i, selections: He(r) },
        { kind: "run", label: this.#k(), commandId: i.id, selections: r },
        // Vetoed: step back to the last answer so the user can change it.
        () => {
          if (this.command !== i || this.mode !== "command-step" || this.selections.length !== o) return;
          const a = this.selections[o - 1];
          this.#j(o - 1), this.stepIndex = this.#s.findIndex((l) => l.id === a.stepId), this.#M("");
        }
      );
    }
    return this.stepIndex = s, this.#M(""), !1;
  }
  /**
   * Replay: accept remembered answers from the current step on, until one is
   * missing or a forking answer's option isn't known yet (its list still loading)
   * — then stop there and let the user continue.
   */
  #Q() {
    const e = this.#r;
    if (e)
      for (; this.mode === "command-step"; ) {
        const n = this.step, s = this.#le(n);
        if (!n || !s) return;
        const i = this.#S(n, s);
        if (i === void 0 && this.#ge(s, e) || this.#N({ ...s }, i?.steps)) return;
      }
  }
  /** The option a remembered answer picked: found, `null` (free text / gone), or `undefined` (list unknown). */
  #S(e, n) {
    if (n.isFreeText) return null;
    const s = e.options ?? (e === this.step ? this.#c : null);
    if (s)
      return s.find((i) => nr(i, n)) ?? null;
  }
  /** Did the remembered run continue with a step that isn't a later sibling (i.e. a branch)? */
  #ge(e, n) {
    const s = n[n.indexOf(e) + 1];
    return s ? !this.#s.slice(this.stepIndex + 1).some((i) => i.id === s.stepId) : !1;
  }
  /** Tokens display: drop a recorded answer (and everything after it) and re-ask that step. */
  removeToken(e) {
    if (this.mode !== "command-step" || !this.command || e < 0 || e >= this.selections.length) return;
    const n = this.selections[e];
    this.#j(e), this.stepIndex = this.#s.findIndex((s) => s.id === n.stepId), this.#M(""), this.#n();
  }
  // ── contexts ──────────────────────────────────────────────────────────────
  #ue(e) {
    const n = e.indexOf(" ");
    if (n >= 0) {
      const i = Gi(this.#t.contexts, e.slice(0, n));
      if (i) return this.#P(i, e.slice(n + 1).trimStart());
    }
    const s = e.slice(1).trim();
    this.mode = "context-list", this.highlight = s, this.isLoading = !1, this.emptyLabel = { key: "messages.noResults" }, this.#L(this.#R(tf(this.#t.contexts, this.#A(s)).map((i) => er(i))));
  }
  /** Enter scoped search: the input becomes `"<shortcut> "` (locked) + `query`. */
  enterContext(e, n = "") {
    this.#P(e, n), this.#n();
  }
  #P(e, n) {
    this.#d(), this.#g(), this.mode = "context-search", this.context = e;
    const s = e.trigger + " ";
    this.input = s + n, this.lockedLength = s.length, this.#Z(n, !0), this.#pe({ kind: "context", label: e.text, contextId: e.id });
  }
  #Z(e, n = !1) {
    this.#d();
    const s = e.trim();
    if (this.highlight = s, !s) {
      this.isLoading = !1, this.emptyLabel = { key: "messages.typeToSearch", params: { ctx: Xi(this.context) } }, this.#T([]), n || this.#n();
      return;
    }
    this.#V({ contextId: this.context.id }, s, [], n);
  }
  // ── global search ─────────────────────────────────────────────────────────
  #de(e) {
    this.mode = "global-search", this.highlight = e;
    const n = this.#A(e), s = this.#R([
      ...Wi(this.#I(), n).map((i) => tr("command", i, this.#p(i))),
      ...Wi(this.#t.contexts, n).map((i) => tr("context", i))
    ]);
    if (!this.#t.searchCallback) {
      this.isLoading = !1, this.emptyLabel = { key: "messages.noResults" }, this.#T(s);
      return;
    }
    this.#V("global", e, s, !0);
  }
  // ── search plumbing ───────────────────────────────────────────────────────
  /** The provider for `scope`: the context's own `search`, else `searchCallback`. */
  #ke(e, n) {
    const i = (e !== "global" ? this.#t.contexts.find((r) => r.id === e.contextId)?.searchCallback : void 0) ?? this.#t.searchCallback;
    return i ? (r) => i(this.#x(bf({ scope: e, term: n }, r))) : null;
  }
  /**
   * Show `prefix` now; call the provider (read when the debounce ends — no provider = just the prefix) after
   * the debounce. The loader shows only while an async answer is on its way.
   */
  #V(e, n, s, i) {
    this.emptyLabel = null, this.#T(s), this.#fe(
      (r) => this.#ke(e, n)?.(r) ?? null,
      (r) => {
        this.isLoading = !1, this.emptyLabel = { key: "messages.noResults" }, this.#T([...s, ...this.#R((r ?? []).map((o) => pf(o, e)))]);
      },
      this.#se()
    ), i || this.#n();
  }
  /**
   * Run a provider through the runner (after `debounceMs`), superseding any request pending or in flight:
   * only the latest run's answer reaches `receive` (a failure → `receive(null)`, logged through `host.error`).
   */
  #fe(e, n, s = 0) {
    const i = (r) => {
      this.#h = null, n(r), this.#n();
    };
    this.#h = () => i(null), this.#C = s, this.#w.run(e, i);
  }
  /** Drop the pending / running provider call (its answer is ignored) and the loader. */
  #d() {
    this.#w.cancel(), this.#h = null, this.isLoading = !1;
  }
  /** A provider call is waiting for its debounce or its answer. */
  get isPending() {
    return this.#w.isPending;
  }
  // ── list / pagination ─────────────────────────────────────────────────────
  #L(e) {
    this.#o = e, this.page = 1, this.totalPages = 1, this.totalResults = e.length, this.items = e, this.activeIndex = e.length ? 0 : -1, this.listVersion++;
  }
  #T(e) {
    this.#o = gf(e), this.totalResults = e.length, this.totalPages = Math.max(1, Math.ceil(e.length / Math.max(1, this.#t.pageSize))), this.#me(1);
  }
  #me(e) {
    const n = Math.max(1, this.#t.pageSize);
    this.page = Math.min(Math.max(1, e), this.totalPages), this.items = this.#o.slice((this.page - 1) * n, this.page * n), this.activeIndex = this.items.length ? 0 : -1, this.listVersion++;
  }
  /** ←/→ in a paginated search mode. Returns whether the page changed. Client-side only. */
  turnPage(e) {
    if (!this.isPaginated) return !1;
    const n = Math.min(Math.max(1, this.page + e), this.totalPages);
    return n === this.page ? !1 : (this.#me(n), this.#n(), !0);
  }
  /** Move the active row. Pure client-side; never touches a provider. Arrows wrap, the rest clamp. */
  move(e) {
    const n = this.items.length;
    if (!n) return;
    const s = this.activeIndex, i = s < 0 ? 0 : s;
    switch (e) {
      case "down":
        this.activeIndex = s >= n - 1 ? 0 : s + 1;
        break;
      case "up":
        this.activeIndex = s <= 0 ? n - 1 : s - 1;
        break;
      case "pageDown":
        this.activeIndex = Math.min(n - 1, i + Qi);
        break;
      case "pageUp":
        this.activeIndex = Math.max(0, i - Qi);
        break;
      case "home":
        this.activeIndex = 0;
        break;
      case "end":
        this.activeIndex = n - 1;
        break;
    }
    this.#n();
  }
  /** Point the active row at `index` (e.g. pointer hover). */
  setActive(e) {
    e < 0 || e >= this.items.length || e === this.activeIndex || (this.activeIndex = e, this.#n());
  }
  // ── selection ─────────────────────────────────────────────────────────────
  /** Tab/click: act on row `index` (default: the active row), or submit free text. One step at a time. */
  select(e = this.activeIndex) {
    this.#ee(e), this.#n();
  }
  /**
   * Enter: like `select`, then — in a replayed run — accept the remaining
   * remembered answers and finish (Tab, Tab, … steps through them one by one).
   */
  commit() {
    const e = this.mode === "command-step", n = this.#ee(this.activeIndex);
    e && !n && this.#Q(), this.#n();
  }
  /** Returns true when a terminal effect fired. */
  #ee(e) {
    const n = this.items[e];
    if (!n) {
      const s = this.step, i = this.#u.trim();
      return this.mode === "command-step" && s?.isFreeTextAllowed && i ? this.#N({ stepId: s.id, label: i, value: i, isFreeText: !0 }) : !1;
    }
    switch (n.kind) {
      case "command":
        return this.#K(n.ref, "");
      case "context":
        return this.#P(n.ref, ""), !1;
      case "option": {
        if (n.selection) return this.#N({ ...n.selection });
        const s = n.ref, i = { stepId: this.step.id, label: s.text, value: s.value ?? s.text, isFreeText: !1 };
        return s.id != null && (i.optionId = s.id), this.#N(i, s.steps);
      }
      case "result": {
        const s = n.ref, i = n.scope ?? (this.mode === "context-search" && this.context ? { contextId: this.context.id } : "global");
        return this.#d(), this.#F({ type: "select", result: s, scope: i }, { kind: "result", label: s.title, result: pn(s), scope: i });
      }
      case "usage":
        return this.#Le(n.ref);
    }
  }
  #Le(e) {
    switch (e.kind) {
      case "command":
      case "run": {
        const n = this.#I().find((s) => s.id === e.commandId);
        return n ? this.#K(n, "", e.kind === "run" ? e.selections : void 0) : !1;
      }
      case "context": {
        const n = this.#t.contexts.find((s) => s.id === e.contextId);
        return n && this.#P(n, ""), !1;
      }
      case "result": {
        if (!e.result) return !1;
        const n = e.scope ?? "global";
        return this.#d(), this.#F({ type: "select", result: pn(e.result), scope: n }, { kind: "result", label: e.result.title, result: e.result, scope: n });
      }
    }
    return !1;
  }
  /**
   * Esc / Backspace-at-the-prefix: previous step → command list, context search →
   * context list. Anywhere else, ask the host to close. Returns whether it stepped back.
   */
  back() {
    if (this.mode === "command-step" && this.command) {
      if (!this.selections.length)
        this.#be("/");
      else {
        const e = this.selections[this.selections.length - 1];
        this.#j(this.selections.length - 1), this.stepIndex = this.#s.findIndex((n) => n.id === e.stepId), this.#M("");
      }
      return this.#n(), !0;
    }
    return this.mode === "context-search" ? (this.#be(":"), this.#n(), !0) : this.usageView ? (this.reset(), !0) : (this.#e.effect({ type: "close" }), !1);
  }
  #be(e) {
    this.#d(), this.#g(), this.context = null, this.input = e, this.lockedLength = 0, e === "/" ? this.#q("/") : this.#ue(":");
  }
  #n() {
    this.#e.changed();
  }
}
const kf = (t) => t.getAttribute("aria-disabled") === "true";
function wf(t, e, n) {
  const { getItems: s, activateCallback: i, activeChangeCallback: r, isWrapping: o = !1, isSkipped: a = kf, hasHomeEnd: l = !1, pageSize: c = 10, shouldScroll: u = !0, shouldHandleKeys: d = !0 } = n;
  let h = null, g = "";
  t.getRootNode() !== e.getRootNode() && x(t, "UI", "ELEMENT").warn("createActiveDescendant: the input and the listbox are in different roots — aria-activedescendant cannot reach across a shadow boundary"), t === e || (e.id || (e.id = Mi("km-listbox")), t.setAttribute("aria-controls", e.id), e.hasAttribute("tabindex") || (e.tabIndex = -1));
  const k = () => s(), b = (C) => {
    const _ = e.scrollHeight > e.clientHeight ? e : yo(e);
    _ && zu(C, { block: "nearest", container: _ });
  }, v = (C, _, P = !1) => {
    !P && C === h && (!C || t.getAttribute("aria-activedescendant") === C.id) || (h = C, C ? (C.id || (C.id = Mi("km-option")), g = C.id, t.setAttribute("aria-activedescendant", C.id), u && b(C)) : (g = "", t.removeAttribute("aria-activedescendant")), r && G(() => r(C, C ? _.indexOf(C) : -1), { source: t, message: "activeChangeCallback threw" }));
  }, E = (C, _, P, je) => {
    const V = C.length;
    for (let Y = 0, w = _; Y < V; Y++) {
      if (w += P, w < 0 || w >= V) {
        if (!je)
          return -1;
        w = (w + V) % V;
      }
      if (!a(C[w]))
        return w;
    }
    return -1;
  }, $ = (C) => {
    const _ = k();
    if (!_.length)
      return v(null, _);
    const P = h ? _.indexOf(h) : -1;
    if (P === -1) {
      const Y = C > 0 ? E(_, -1, 1, !1) : E(_, _.length, -1, !1);
      return v(Y === -1 ? null : _[Y], _);
    }
    const je = C > 0 ? 1 : -1;
    let V = P;
    for (let Y = 0; Y < Math.abs(C); Y++) {
      const w = E(_, V, je, o && Math.abs(C) === 1);
      if (w === -1)
        break;
      V = w;
    }
    v(_[V], _);
  }, J = (C) => {
    if (C.defaultPrevented || C.isComposing || C.altKey || C.ctrlKey || C.metaKey)
      return;
    const _ = k();
    switch (C.key) {
      case "ArrowDown":
        $(1);
        break;
      case "ArrowUp":
        $(-1);
        break;
      case "PageDown":
        if (!c)
          return;
        $(c);
        break;
      case "PageUp":
        if (!c)
          return;
        $(-c);
        break;
      case "Home":
      case "End": {
        if (!l || !_.length)
          return;
        const P = C.key === "Home" ? E(_, -1, 1, !1) : E(_, _.length, -1, !1);
        v(P === -1 ? null : _[P], _);
        break;
      }
      case "Enter": {
        if (!h || !_.includes(h) || !i)
          return;
        const P = h;
        G(() => i(P, _.indexOf(P), C), { source: t, message: "activateCallback threw" });
        break;
      }
      default:
        return;
    }
    C.preventDefault();
  };
  return d && t.addEventListener("keydown", J), {
    get active() {
      return h && k().includes(h) ? h : null;
    },
    get activeIndex() {
      return h ? k().indexOf(h) : -1;
    },
    setActive(C) {
      const _ = k(), P = typeof C == "number" ? _[C] ?? null : C && _.includes(C) ? C : null;
      v(P, _);
    },
    move: $,
    refresh() {
      const C = k();
      if (h && C.includes(h)) {
        t.getAttribute("aria-activedescendant") !== h.id && v(h, C);
        return;
      }
      const _ = g ? C.find((P) => P.id === g) ?? null : null;
      v(_, C, !0);
    },
    destroy() {
      t.removeEventListener("keydown", J), t.removeAttribute("aria-activedescendant"), h = null;
    }
  };
}
const $o = Object.freeze({
  star: it("star"),
  starFilled: it("star-filled"),
  removeToken: it("remove"),
  done: it("check")
}), Yf = Object.freeze(Object.keys($o));
function it(t) {
  return `<span class="km-icon cp__icon cp__icon--${t}" aria-hidden="true"></span>`;
}
const Cf = "cp-results", Pn = (t) => `cp-item-${t}`;
function xf() {
  const t = document.createElement("div");
  t.className = "cp", t.setAttribute("part", "palette"), t.innerHTML = `
    <div class="cp__backdrop" part="backdrop"></div>
    <div class="cp__container" part="container" role="dialog" aria-modal="true">
      <div class="cp__fullscreen-bar km-sheet-header">
        <span class="cp__fullscreen-title km-sheet-title"></span>
        <button type="button" class="cp__close km-sheet-close"></button>
      </div>
      <div class="cp__search">
        <div class="cp__tokens"></div>
        <div class="cp__input-wrapper">
          <input type="text" class="cp__input" part="input" autocomplete="off" spellcheck="false"
            role="combobox" aria-autocomplete="list" aria-expanded="true">
          <div class="cp__context" aria-live="polite" dir="auto"></div>
        </div>
      </div>
      <div class="cp__results" part="results" id="${Cf}" role="listbox"></div>
      <div class="cp__footer" part="footer"></div>
      <div class="cp__confirm" role="status" tabindex="-1" hidden></div>
    </div>`;
  const e = (n) => t.querySelector(n);
  return {
    root: t,
    backdrop: e(".cp__backdrop"),
    container: e(".cp__container"),
    closeButton: e(".cp__close"),
    fullscreenTitle: e(".cp__fullscreen-title"),
    tokens: e(".cp__tokens"),
    input: e(".cp__input"),
    context: e(".cp__context"),
    results: e(".cp__results"),
    footer: e(".cp__footer"),
    confirm: e(".cp__confirm")
  };
}
function Ef(t, e) {
  if (e.term.kind === "none" || !t) return R(t);
  const { text: n, ranges: s } = Cd(t, e.term, e);
  return xd(n, s);
}
function _f(t) {
  return t?.length ? `<div class="cp__shortcut">${t.map((e) => `<span class="cp__key"><bdi>${R(e)}</bdi></span>`).join(" ")}</div>` : "";
}
function Dn(t, e, n) {
  n ? t.setAttribute(e, n) : t.removeAttribute(e);
}
function At(t, e) {
  return qr(t, { prefix: "cp", host: e, defaults: $o });
}
function Sf(t, e, n) {
  if (t.favorite === void 0) return "";
  const s = t.favorite, i = n.labels.text(s ? "ariaLabels.removeFavorite" : "ariaLabels.addFavorite"), r = n.labels.text(s ? "tooltips.removeFavorite" : "tooltips.addFavorite"), o = Ut(n.keys.favorite);
  return `<button type="button" class="cp__star${s ? " cp__star--on" : ""}" tabindex="-1" data-star="${e}" aria-pressed="${s}"${i ? ` aria-label="${R(i)}"` : ""}${r || o ? ` title="${R(r && o ? `${r} (${o})` : r || o)}"` : ""}>${At(s ? "starFilled" : "star", n.host)}</button>`;
}
function Mo(t, e, n, s, i) {
  const r = qr(t.icon, { prefix: "cp", host: i.host, context: { item: t.ref, kind: t.kind } }), o = t.isDefault ? i.labels.text("labels.lastUsed") : t.badge, a = o ? `<span class="cp__badge${t.badgeVariant ? ` cp__badge--${R(t.badgeVariant)}` : ""}"><bdi>${R(o)}</bdi></span>` : "";
  return `<div class="cp__item${n ? " cp__item--active" : ""}${t.isDefault ? " cp__item--default" : ""}${t.isDisabled ? " cp__item--disabled" : ""}${t.isDanger ? " cp__item--danger" : ""}${t.cssClass ? ` ${R(t.cssClass)}` : ""}" id="${Pn(e)}" data-index="${e}" role="option" aria-selected="${n}"${t.isDisabled ? ' aria-disabled="true"' : ""}${t.tooltip ? ` title="${R(t.tooltip)}"` : ""}>` + (r ? `<div class="cp__item-icon" aria-hidden="true">${r}</div>` : "") + `<div class="cp__item-content"><div class="cp__item-title"><bdi>${Ef(t.title ?? "", s)}</bdi></div>` + (t.meta ? `<div class="cp__item-meta"><bdi>${R(t.meta)}</bdi></div>` : "") + "</div>" + a + _f(t.keys) + Sf(t, e, i) + "</div>";
}
const Lf = (t) => ({ text: t, html: R(t) }), rt = (t, e) => ({
  text: t.text(e),
  html: t.html(e)
});
function No(t, e, n = "") {
  return `<div class="cp__home-section" role="group"${t.text ? ` aria-label="${R(t.text)}"` : ""}>` + (t.html || n ? `<div class="cp__home-heading cp__heading">${t.html ? `<span aria-hidden="true">${t.html}</span>` : ""}${n}</div>` : "") + `${e}</div>`;
}
function Tf(t, e, n, s) {
  const i = Ut(t === "favorites" ? s.keys.favorites : s.keys.recent), r = e > 0 ? s.labels.html("buttons.showAll", { ctx: { count: e, view: t } }) : "";
  return !r && !i ? "" : `<button type="button" class="cp__more" tabindex="-1" data-view="${t}" aria-label="${R(n)}${i ? ` (${R(i)})` : ""}">` + (r ? `<span>${r}</span>` : "") + (i ? `<span class="cp__key">${R(i)}</span>` : "") + "</button>";
}
function If(t, e) {
  const { labels: n } = e, s = {
    favorites: rt(n, "headers.favorites"),
    recent: rt(n, "headers.recent"),
    commands: rt(n, "headers.commands"),
    contexts: rt(n, "headers.search")
  }, i = (r) => {
    const o = t.items.map((l, c) => l.section === r ? Mo(l, c, c === t.activeIndex, Yd, e) : "").join("");
    if (!o) return "";
    const a = r === "favorites" || r === "recent" ? Tf(r, t.homeMore[r], s[r].text, e) : "";
    return No(s[r], o, a);
  };
  return `<div class="cp__home">${["favorites", "recent", "commands", "contexts"].map(i).join("")}</div>`;
}
function Af(t, e) {
  let n = "", s, i = "";
  const r = () => {
    n += s ? No(Lf(s), i) : i, i = "";
  };
  return t.items.forEach((o, a) => {
    o.group !== s && (r(), s = o.group), i += Mo(o, a, a === t.activeIndex, t.highlightQuery, e);
  }), r(), n;
}
function Of(t, e, n) {
  return t ? t.map((s) => {
    switch (s.type) {
      case "command":
        return `<span class="cp__badge cp__badge--primary"><bdi>${R(s.label)}</bdi></span>`;
      case "prompt":
        return `<span class="cp__token-prompt">${R(s.label)}</span>`;
      case "selection":
        return `<span class="cp__badge"><bdi>${R(s.label)}</bdi><button type="button" class="cp__badge-remove" data-token="${s.index}" aria-label="${R(e.text("ariaLabels.removeToken", { ctx: { name: s.label, index: s.index } }))}">${At("removeToken", n)}</button></span>`;
    }
  }).join("") : "";
}
function Rf(t, e) {
  const { labels: n } = e, s = (a, l) => {
    const c = n.html(l);
    return c ? `<div class="cp__hint"><span class="cp__key">${R(a)}</span><span>${c}</span></div>` : "";
  }, i = t.mode === "command-step", r = t.activeFavorite, o = Ut(e.keys.favorite);
  return [
    s("↑↓", "labels.navigate"),
    t.isPaginated ? s("←→", "labels.pages") : "",
    i ? s("Tab", "labels.next") : "",
    s("↵", t.canRun ? "labels.run" : "labels.select"),
    t.canStepBack ? s("⌫", "labels.back") : "",
    s("Esc", t.canStepBack ? "labels.back" : "labels.close"),
    r !== void 0 && o ? s(o, r ? "labels.removeFavorite" : "labels.addFavorite") : ""
  ].join("");
}
function $f(t) {
  return t.parts.length ? [
    t.trigger ? `<span class="cp__confirm-command">${R(t.trigger)}</span>` : "",
    ...t.parts.map(
      (e) => e.type === "selection" ? `<strong class="cp__confirm-answer">${R(e.label)}</strong>` : `<span class="cp__confirm-prompt">${R(e.label)}</span>`
    )
  ].filter(Boolean).join(" ") : `<strong class="cp__confirm-answer">${R(t.text)}</strong>`;
}
function Mf(t, e, n, s, i = !0) {
  return t.innerHTML = `<span class="cp__confirm-check" aria-hidden="true">${n}</span><span class="cp__confirm-body" dir="auto"></span><span class="cp__confirm-title">${e}</span>` + (i ? `<span class="cp__confirm-progress" style="animation-duration: ${Math.max(0, s)}ms"></span>` : ""), t.querySelector(".cp__confirm-body");
}
class Nf {
  #e;
  #s = -1;
  #a = "";
  #r = "";
  #o = "";
  #c = "";
  /** The component host — `renderLoader()` reads its `renderLoadingCallback` (SPEC §12.14). */
  #u;
  /** remove() of the loader drawn into the results list, if any. */
  #w = null;
  /**
   * `aria-activedescendant`, `aria-controls` and the in-list scroll (core SPEC §12.25). ARIA only:
   * the palette engine owns the keys and the active index; the render drives `setActive()`.
   */
  #C;
  /** The Ctrl/⌘ shortcuts, for keycaps (set by the element; call `invalidate()` after changing). */
  keys = Ao;
  constructor(e, n) {
    this.#e = e, this.#u = n ?? null, this.#C = wf(e.input, e.results, {
      getItems: () => [...e.results.querySelectorAll('[role="option"]')],
      shouldHandleKeys: !1
    });
  }
  /** Remove the results loader (runs a render hook's cleanup). Idempotent. */
  clearLoader() {
    const e = this.#w;
    this.#w = null, e?.();
  }
  /**
   * Draw the searching loader into the slot the results HTML left
   * (`[data-cp-loader]`) through core `renderLoader()`: instance
   * `renderLoadingCallback` > page-wide `window.components.renderLoadingCallback` >
   * the default `.cp__loader`. The slot gets `role="status"` + `aria-label` = the visible
   * `messages.searching` text (aria-hidden next to it, so it is heard once).
   */
  #h(e) {
    const n = this.#e.results.querySelector("[data-cp-loader]");
    if (!n) return;
    const s = this.#t();
    this.#w = $l(s, n, n.dataset.cpLoader || "search", {
      prefix: "cp",
      label: e.text("messages.searching")
      // the visible loader text names the status (one text, one key)
    });
  }
  /** The component host (`renderLoader` / `renderIcon` read its callbacks). */
  #t() {
    return this.#u ?? this.#e.root.getRootNode().host ?? this.#e.root;
  }
  /** Force the next render to rebuild everything (labels/data changed). */
  invalidate() {
    this.#s = -1, this.#a = "", this.#r = "", this.#o = "";
  }
  render(e, n) {
    const s = this.#e;
    if (s.input.value !== e.input) {
      s.input.value = e.input;
      const c = e.input.length;
      try {
        s.input.setSelectionRange(c, c);
      } catch {
      }
    }
    s.input.placeholder = e.placeholder, Dn(s.input, "aria-label", n.text("ariaLabels.input"));
    const i = e.contextText;
    s.context.textContent = i ?? "", s.context.classList.toggle("cp__context--visible", !!i);
    const r = Of(e.tokens, n, this.#t());
    r !== this.#o && (this.#o = r, s.tokens.innerHTML = r);
    const o = `${e.mode}|${e.isLoading}|${e.emptyText}|${e.pageText}|${e.highlight}`;
    e.listVersion !== this.#s || o !== this.#a ? (this.#s = e.listVersion, this.#a = o, this.clearLoader(), s.results.innerHTML = this.#x(e, { labels: n, keys: this.keys, host: this.#t() }), this.#h(n), s.results.classList.toggle("cp__results--loading", e.isLoading && e.items.length > 0)) : this.#b(e.activeIndex), this.#p(e.activeIndex);
    const a = Rf(e, { labels: n, keys: this.keys, host: this.#t() });
    a !== this.#r && (this.#r = a, s.footer.innerHTML = a);
    const l = e.mode === "idle" || e.isLoading || e.isPending ? "" : e.items.length ? n.text("ariaLabels.resultsCount", { ctx: { count: e.totalResults } }) : e.emptyText ?? "";
    l !== this.#c && (this.#c = l, ao(l));
  }
  #x(e, n) {
    const { labels: s } = n;
    if (e.mode === "idle") return If(e, n);
    if (e.items.length) {
      const r = Af(e, n), o = e.pageLabel, a = o ? `<div class="cp__pagination">${s.html(o.key, o.params)}</div>` : "";
      return r + a;
    }
    if (e.isLoading)
      return (
        // The slot carries role="status" + aria-label (renderLoader), so the text is aria-hidden.
        `<div class="cp__loading"><span class="cp__loader-slot" data-cp-loader="search"></span><span aria-hidden="true">${s.html("messages.searching")}</span></div>`
      );
    const i = e.emptyLabel ? s.html(e.emptyLabel.key, e.emptyLabel.params) : "";
    return i ? `<div class="cp__empty">${i}</div>` : "";
  }
  #b(e) {
    const n = this.#e.results.querySelector(".cp__item--active"), s = e >= 0 ? this.#e.results.querySelector(`#${Pn(e)}`) : null;
    n !== s && (n && (n.classList.remove("cp__item--active"), n.setAttribute("aria-selected", "false")), s && (s.classList.add("cp__item--active"), s.setAttribute("aria-selected", "true")));
  }
  /**
   * Point core's active descendant at row `index` (by element: the home sections render rows out of
   * index order). Core sets `aria-activedescendant` and scrolls the row into the results list only.
   */
  #p(e) {
    const n = e >= 0 ? this.#e.results.querySelector(`#${Pn(e)}`) : null;
    this.#C.setActive(n);
  }
  /** Release the active descendant (element `destroy()`). */
  destroy() {
    this.#C.destroy();
  }
}
const Pf = `@layer variables,component,overrides;@layer variables{:host{display:block;--cp-rem: var(--base-rem, 10px);--cp-accent-color: var(--base-primary-color, #3b82f6);--cp-accent-color-light: var(--base-primary-bg-subtle, light-dark(color-mix(in srgb, var(--cp-accent-color) 10%, transparent), color-mix(in srgb, var(--cp-accent-color) 20%, transparent)));--cp-accent-color-light-hover: var(--base-primary-bg-subtle-hover, light-dark(color-mix(in srgb, var(--cp-accent-color) 15%, transparent), color-mix(in srgb, var(--cp-accent-color) 30%, transparent)));--cp-text-color-on-accent: var(--base-on-primary-text-color, color(from color(from var(--cp-accent-color) srgb calc(.21*r*r*(.4 + r*(.82 - (.22*r))) + .72*g*g*(.4 + g*(.82 - (.22*g))) + .07*b*b*(.4 + b*(.82 - (.22*b)))) 0 0) srgb clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1)));--cp-text-color-1: var(--base-text-color-1, light-dark(#334155, #f1f5f9));--cp-text-color-2: var(--base-text-color-2, color-mix(in srgb, var(--cp-text-color-1) 75%, var(--cp-bg)));--cp-text-color-3: var(--base-text-color-3, color-mix(in srgb, var(--cp-text-color-1) 55%, var(--cp-bg)));--cp-page-bg: var(--base-page-bg, light-dark(#f8f9fa, #0f172a));--cp-bg: var(--base-main-bg, light-dark(#ffffff, #1e293b));--cp-subtle-bg: var(--base-subtle-bg, light-dark(oklch(from var(--cp-page-bg) calc(l - .024) c h), oklch(from var(--cp-page-bg) calc(l + .048) c h)));--cp-hover-bg: var(--base-hover-bg, light-dark(color-mix(in oklch, oklch(from var(--cp-bg) calc(l - .45) c h) 14%, transparent), color-mix(in oklch, oklch(from var(--cp-bg) calc(l + .45) c h) 28%, transparent)));--cp-border-width: var(--base-border-width, 1px);--cp-border-color: var(--base-border-color, light-dark(oklch(from var(--cp-bg) calc(l - .096) c h), oklch(from var(--cp-bg) calc(l + .192) c h)));--cp-border: var(--cp-border-width) solid var(--cp-border-color);--cp-shadow-color: var(--base-shadow-color, light-dark(rgba(0, 0, 0, .15), rgba(0, 0, 0, .4)));--cp-font-family: var(--base-font-family, inherit);--cp-font-size-2xs: calc(var(--base-font-size-2xs, 1) * var(--cp-rem));--cp-font-size-xs: calc(var(--base-font-size-xs, 1.2) * var(--cp-rem));--cp-font-size-sm: calc(var(--base-font-size-sm, 1.4) * var(--cp-rem));--cp-font-size-base: calc(var(--base-font-size-base, 1.6) * var(--cp-rem));--cp-font-size-lg: calc(var(--base-font-size-lg, 1.8) * var(--cp-rem));--cp-font-weight-medium: var(--base-font-weight-medium, 500);--cp-font-weight-semibold: var(--base-font-weight-semibold, 600);--cp-space-xs: calc(var(--base-space-xs, .4) * var(--cp-rem));--cp-space-sm: calc(var(--base-space-sm, .8) * var(--cp-rem));--cp-space-base: calc(var(--base-space-base, 1.6) * var(--cp-rem));--cp-space-xl: calc(var(--base-space-xl, 3.2) * var(--cp-rem));--cp-space-2xl: calc(var(--base-space-2xl, 4.8) * var(--cp-rem));--cp-border-radius-sm: calc(var(--base-border-radius-sm, .4) * var(--cp-rem));--cp-border-radius-md: calc(var(--base-border-radius-md, .6) * var(--cp-rem));--cp-transition-fast: var(--base-duration-fast, .1s);--cp-transition-normal: var(--base-duration-normal, .15s);--cp-transition-medium: var(--base-duration-medium, .25s);--cp-easing: var(--base-ease-standard, cubic-bezier(.4, 0, .2, 1));--cp-easing-out: var(--base-ease-out, cubic-bezier(0, 0, .2, 1));--cp-easing-in: var(--base-ease-in, cubic-bezier(.4, 0, 1, 1));--cp-z-index: var(--base-z-modal, 7000);--cp-width: calc(60.8 * var(--cp-rem));--cp-results-max-height: calc(38.4 * var(--cp-rem));--cp-offset-top: calc(12.8 * var(--cp-rem));--cp-container-bg: var(--cp-bg);--cp-container-box-shadow: 0 calc(1.6 * var(--cp-rem)) calc(4.8 * var(--cp-rem)) var(--cp-shadow-color);--cp-backdrop-bg: var(--base-overlay-bg, rgba(30, 41, 59, .5));--cp-backdrop-filter: blur(4px);--cp-input-height: calc(var(--base-input-size-lg-height, 3.8) * var(--cp-rem));--cp-input-padding-h: var(--cp-space-sm);--cp-input-bg: var(--base-input-bg, var(--cp-bg));--cp-input-color: var(--base-input-text-color, var(--cp-text-color-1));--cp-input-border-color: var(--base-input-border-color, light-dark(color-mix(in srgb, var(--cp-text-color-1) 45%, var(--cp-bg)), color-mix(in srgb, var(--cp-text-color-1) 35%, var(--cp-bg))));--cp-input-border: var(--base-input-border, var(--cp-border-width) solid var(--cp-input-border-color));--cp-input-border-focus: var(--base-input-border-focus, var(--cp-border-width) solid var(--cp-accent-color));--cp-input-box-shadow-focus: var(--base-input-box-shadow-focus, 0 0 0 3px var(--base-input-shadow-color-focus, color-mix(in srgb, var(--cp-accent-color) 5%, transparent)));--cp-input-placeholder-color: var(--base-input-placeholder-color, var(--cp-text-color-3));--cp-item-hover-bg: var(--cp-hover-bg);--cp-item-active-bg: var(--base-focused-bg, transparent);--cp-item-active-color: var(--base-focused-text-color, currentColor);--cp-item-active-outline: var(--base-focused-outline, var(--cp-outline-width) solid var(--cp-accent-color));--cp-outline-width: var(--base-outline-width, 1px);--cp-disabled-opacity: var(--base-disabled-opacity, .65);--cp-item-disabled-opacity: var(--cp-disabled-opacity);--cp-item-danger-color: var(--base-danger-text-color, light-dark(#721c24, #f87171));--cp-item-icon-bg: var(--cp-accent-color-light);--cp-item-icon-color: var(--cp-accent-color);--cp-highlight-bg: var(--cp-accent-color-light-hover);--cp-highlight-text: var(--cp-accent-color);--cp-loading-veil-bg: color-mix(in srgb, var(--cp-bg) 70%, transparent);--cp-loader-icon: var(--base-loader-icon, url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M21 12a9 9 0 1 1-6.219-8.56%22/%3E%3C/svg%3E"));--cp-loader-rotate: var(--base-loader-rotate, 1turn);--cp-loader-duration: var(--base-loader-duration, .8s);--cp-loader-size: var(--base-loader-size, 1.25em);--cp-loader-color: var(--cp-accent-color);--cp-scrollbar-width: 8px;--cp-scrollbar-track-bg: transparent;--cp-scrollbar-thumb-bg: var(--cp-border-color);--cp-scrollbar-thumb-bg-hover: var(--cp-text-color-2);--cp-scrollbar-thumb-border-radius: var(--cp-border-radius-sm);--cp-key-bg: var(--cp-subtle-bg);--cp-key-text: var(--cp-text-color-1);--cp-key-font-family: var(--cp-font-family);--cp-key-font-size: var(--cp-font-size-xs);--cp-key-font-weight: var(--cp-font-weight-semibold);--cp-badge-border-radius: var(--cp-border-radius-md);--cp-badge-bg: var(--base-secondary-color, #6c757d);--cp-badge-color: var(--base-on-secondary-text-color, color(from color(from var(--cp-badge-bg) srgb calc(.21*r*r*(.4 + r*(.82 - (.22*r))) + .72*g*g*(.4 + g*(.82 - (.22*g))) + .07*b*b*(.4 + b*(.82 - (.22*b)))) 0 0) srgb clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1)));--cp-badge-primary-bg: var(--cp-accent-color);--cp-badge-primary-color: var(--cp-text-color-on-accent);--cp-badge-success-bg: var(--base-success-color, #10b981);--cp-badge-success-color: var(--base-on-success-text-color, color(from color(from var(--cp-badge-success-bg) srgb calc(.21*r*r*(.4 + r*(.82 - (.22*r))) + .72*g*g*(.4 + g*(.82 - (.22*g))) + .07*b*b*(.4 + b*(.82 - (.22*b)))) 0 0) srgb clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1)));--cp-badge-warning-bg: var(--base-warning-color, #f59e0b);--cp-badge-warning-color: var(--base-on-warning-text-color, color(from color(from var(--cp-badge-warning-bg) srgb calc(.21*r*r*(.4 + r*(.82 - (.22*r))) + .72*g*g*(.4 + g*(.82 - (.22*g))) + .07*b*b*(.4 + b*(.82 - (.22*b)))) 0 0) srgb clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1)));--cp-badge-danger-bg: var(--base-danger-color, #dc2626);--cp-badge-danger-color: var(--base-on-danger-text-color, color(from color(from var(--cp-badge-danger-bg) srgb calc(.21*r*r*(.4 + r*(.82 - (.22*r))) + .72*g*g*(.4 + g*(.82 - (.22*g))) + .07*b*b*(.4 + b*(.82 - (.22*b)))) 0 0) srgb clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1)));--cp-badge-info-bg: var(--base-info-color, #06b6d4);--cp-badge-info-color: var(--base-on-info-text-color, color(from color(from var(--cp-badge-info-bg) srgb calc(.21*r*r*(.4 + r*(.82 - (.22*r))) + .72*g*g*(.4 + g*(.82 - (.22*g))) + .07*b*b*(.4 + b*(.82 - (.22*b)))) 0 0) srgb clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1) clamp(0, (.34 - r) * 1e9, 1)));--cp-confirm-min-height: calc(16 * var(--cp-rem));--cp-icon-size: 1em;--cp-icon-close: var(--base-icon-close, url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M18 6 6 18'/><path d='m6 6 12 12'/></svg>"));--cp-icon-remove: var(--base-icon-remove, var(--cp-icon-close));--cp-icon-check: var(--base-icon-check, url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>"));--cp-icon-star: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'/></svg>");--cp-icon-star-filled: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'/></svg>");--_km-sheet-header-gap: var(--cp-sheet-header-gap);--_km-sheet-header-padding-block: var(--cp-sheet-header-padding-block);--_km-sheet-header-padding-inline: var(--cp-sheet-header-padding-inline);--_km-sheet-header-min-height: var(--cp-sheet-header-min-height);--_km-sheet-header-bg: var(--cp-sheet-header-bg);--_km-sheet-header-border: var(--cp-sheet-header-border);--_km-sheet-title-color: var(--cp-sheet-title-color);--_km-sheet-title-font-size: var(--cp-sheet-title-font-size);--_km-sheet-title-font-weight: var(--cp-sheet-title-font-weight);--_km-sheet-close-size: var(--cp-sheet-close-size);--_km-sheet-close-icon-size: var(--cp-sheet-close-icon-size);--_km-sheet-close-icon: var(--cp-sheet-close-icon);--_km-sheet-close-color: var(--cp-sheet-close-color);--_km-sheet-close-bg: var(--cp-sheet-close-bg);--_km-sheet-close-bg-hover: var(--cp-sheet-close-bg-hover);--_km-sheet-close-border: var(--cp-sheet-close-border);--_km-sheet-close-border-radius: var(--cp-sheet-close-border-radius);--_km-sheet-close-edge-nudge: var(--cp-sheet-close-edge-nudge);--_km-sheet-close-focus-color: var(--cp-sheet-close-focus-color)}}@layer component{*,*:before,*:after{box-sizing:border-box}[hidden]{display:none!important}.cp{font-family:var(--cp-font-family)}.cp input,.cp button{font-family:inherit}.cp__icon{flex:none;line-height:1}.km-icon.cp__icon{inline-size:var(--cp-icon-size);block-size:var(--cp-icon-size)}.cp__icon--remove{--_km-icon: var(--cp-icon-remove)}.cp__icon--check{--_km-icon: var(--cp-icon-check)}.cp__icon--star{--_km-icon: var(--cp-icon-star)}.cp__icon--star-filled{--_km-icon: var(--cp-icon-star-filled)}.cp__item-icon svg{inline-size:1em;block-size:1em}.cp__input,.cp__input::placeholder{unicode-bidi:plaintext}}@layer component;@layer component;@layer component;@layer component{.cp{position:fixed;inset:0;z-index:var(--cp-z-index);display:none;align-items:flex-start;justify-content:center;padding-top:var(--cp-offset-top)}.cp--active{display:flex}.cp--sm{--cp-width: calc(48 * var(--cp-rem));--cp-results-max-height: calc(28.8 * var(--cp-rem))}.cp--lg{--cp-width: calc(76.8 * var(--cp-rem));--cp-results-max-height: calc(51.2 * var(--cp-rem))}.cp--xl{--cp-width: calc(89.6 * var(--cp-rem));--cp-results-max-height: calc(64 * var(--cp-rem))}.cp__backdrop{position:absolute;inset:0;background-color:var(--cp-backdrop-bg);-webkit-backdrop-filter:var(--cp-backdrop-filter);backdrop-filter:var(--cp-backdrop-filter);animation:cp-fade-in var(--cp-transition-normal) var(--cp-easing)}.cp__container{position:relative;width:100%;max-width:var(--cp-width);background-color:var(--cp-container-bg);color:var(--cp-text-color-1);border-radius:var(--cp-border-radius-md);box-shadow:var(--cp-container-box-shadow);animation:cp-slide-down var(--cp-transition-normal) var(--cp-easing);overflow:hidden}.cp__backdrop--closing{animation:cp-fade-out var(--cp-transition-normal) var(--cp-easing-in) forwards}.cp__container--closing{animation:cp-slide-up var(--cp-transition-normal) var(--cp-easing-in) forwards}@media(max-width:768px){.cp{padding-top:var(--cp-space-base)}.cp__container{max-width:calc(100% - var(--cp-space-xl))}}.cp .cp__fullscreen-bar{display:none}.cp--fullscreen{padding:0;align-items:stretch;justify-content:stretch}.cp--fullscreen .cp__backdrop{display:none}.cp--fullscreen .cp__container{position:fixed;top:0;inset-inline-start:0;box-sizing:border-box;width:100dvw;max-width:100dvw;height:100dvh;max-height:100dvh;padding-top:env(safe-area-inset-top);padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);border-radius:0;box-shadow:none;animation:none;display:flex;flex-direction:column}.cp--fullscreen .cp__fullscreen-bar{display:flex}.cp--fullscreen .cp__search{flex:0 0 auto}.cp--fullscreen .cp__results{flex:1 1 0;min-height:0;max-height:none}.cp--fullscreen .cp__footer{flex:0 0 auto;padding-bottom:calc(var(--cp-space-sm) + env(safe-area-inset-bottom))}}@layer component{.cp__search{position:relative;border-bottom:var(--cp-border);padding:var(--cp-space-sm)}.cp__tokens{display:flex;flex-wrap:wrap;gap:var(--cp-space-xs);align-items:center;margin-bottom:var(--cp-space-sm)}.cp__tokens:empty{display:none;margin-bottom:0}.cp__tokens .cp__badge{display:inline-flex;align-items:center;margin:0}.cp__tokens .cp__badge-remove{margin-inline-start:var(--cp-space-xs);padding:0 var(--cp-space-xs);border:none;background:transparent;color:inherit;cursor:pointer;font-size:1.2em;line-height:1;opacity:.7;transition:opacity var(--cp-transition-fast) var(--cp-easing)}.cp__tokens .cp__badge-remove:hover{opacity:1}.cp__token-prompt{font-size:var(--cp-font-size-xs);color:var(--cp-text-color-2);font-style:italic}.cp__input-wrapper{position:relative}.cp__input{width:100%;height:var(--cp-input-height);padding:0 var(--cp-input-padding-h);font-size:var(--cp-font-size-base);border:var(--cp-input-border);border-radius:var(--cp-border-radius-md);background-color:var(--cp-input-bg);color:var(--cp-input-color);outline:none;transition:border-color var(--cp-transition-fast) var(--cp-easing-out),box-shadow var(--cp-transition-fast) var(--cp-easing-out)}.cp__input:focus{border:var(--cp-input-border-focus);box-shadow:var(--cp-input-box-shadow-focus)}.cp__input::placeholder{color:var(--cp-input-placeholder-color);opacity:1}.cp__context{position:absolute;inset-inline-end:var(--cp-space-sm);top:50%;transform:translateY(-50%);font-size:var(--cp-font-size-xs);color:var(--cp-accent-color);font-weight:var(--cp-font-weight-medium);padding:var(--cp-space-xs) var(--cp-space-sm);background-color:var(--cp-accent-color-light);border-radius:var(--cp-border-radius-sm);opacity:0;transition:opacity var(--cp-transition-fast) var(--cp-easing)}.cp__context--visible{opacity:1}}@layer component{.cp__results{max-height:min(var(--cp-results-max-height),max(calc(16 * var(--cp-rem)),100dvh - var(--cp-offset-top) - calc(12 * var(--cp-rem))));overflow-y:auto;overscroll-behavior:contain;padding:var(--cp-space-sm) 0;position:relative;scrollbar-width:thin;scrollbar-color:var(--cp-scrollbar-thumb-bg) var(--cp-scrollbar-track-bg)}.cp__results::-webkit-scrollbar{width:var(--cp-scrollbar-width)}.cp__results::-webkit-scrollbar-track{background:var(--cp-scrollbar-track-bg)}.cp__results::-webkit-scrollbar-thumb{background:var(--cp-scrollbar-thumb-bg);border-radius:var(--cp-scrollbar-thumb-border-radius)}.cp__results::-webkit-scrollbar-thumb:hover{background:var(--cp-scrollbar-thumb-bg-hover)}.cp__results--loading:after{content:"";position:absolute;inset:0;background-color:var(--cp-loading-veil-bg);pointer-events:none;z-index:1}.cp__home{padding:var(--cp-space-sm) 0}.cp__home-section:not(:first-child){border-top:var(--cp-border);margin-top:var(--cp-space-xs);padding-top:var(--cp-space-xs)}.cp__home-heading{padding:var(--cp-space-xs) var(--cp-space-sm);font-size:var(--cp-font-size-2xs);font-weight:var(--cp-font-weight-semibold);color:var(--cp-text-color-2);text-transform:uppercase;letter-spacing:.05em}.cp__heading{display:flex;align-items:center;justify-content:space-between;gap:.5em}.cp__more{display:inline-flex;align-items:center;gap:.4em;padding:0;border:0;background:none;font:inherit;color:inherit;text-transform:none;letter-spacing:normal;cursor:pointer;opacity:.8}.cp__more:hover{opacity:1;color:var(--cp-accent-color)}.cp__empty{padding:var(--cp-space-2xl) var(--cp-space-sm);text-align:center;color:var(--cp-text-color-2);font-size:var(--cp-font-size-sm)}.cp__loading{padding:var(--cp-space-2xl) var(--cp-space-sm);display:flex;align-items:center;justify-content:center;gap:var(--cp-space-sm);color:var(--cp-text-color-2);font-size:var(--cp-font-size-sm)}.cp__loader-slot{display:inline-flex;align-items:center;color:var(--cp-loader-color)}.cp__item{padding:var(--cp-space-sm);cursor:pointer;transition:background-color var(--cp-transition-fast) var(--cp-easing);display:flex;align-items:center;gap:var(--cp-space-sm)}.cp__item:hover{background-color:var(--cp-item-hover-bg)}.cp__item--active{background-color:var(--cp-item-active-bg);outline:var(--cp-item-active-outline);outline-offset:calc(-1 * var(--cp-outline-width))}.cp__item--active:hover{background-color:var(--cp-item-hover-bg)}.cp__item--disabled{opacity:var(--cp-item-disabled-opacity);cursor:default}.cp__item--danger .cp__item-title{color:var(--cp-item-danger-color)}.cp__item--active .cp__item-title{color:var(--cp-item-active-color)}.cp__item-icon{flex-shrink:0;width:calc(3.2 * var(--cp-rem));height:calc(3.2 * var(--cp-rem));display:flex;align-items:center;justify-content:center;background-color:var(--cp-item-icon-bg);color:var(--cp-item-icon-color);border-radius:var(--cp-border-radius-sm);font-size:var(--cp-font-size-sm)}.cp__item-icon svg{width:calc(1.8 * var(--cp-rem));height:calc(1.8 * var(--cp-rem))}.cp__item-icon .cp__icon{--cp-icon-size: calc(1.8 * var(--cp-rem))}.cp__item-icon i{font-size:var(--cp-font-size-lg);line-height:1}.cp__item-content{flex:1;min-width:0}.cp__item-title{font-size:var(--cp-font-size-sm);font-weight:var(--cp-font-weight-medium);color:var(--cp-text-color-1);margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cp__item-title mark{background-color:var(--cp-highlight-bg);color:var(--cp-highlight-text);font-weight:var(--cp-font-weight-semibold);padding:0 2px;border-radius:var(--cp-border-radius-sm)}.cp__item-meta{font-size:var(--cp-font-size-xs);color:var(--cp-text-color-2);margin:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cp__shortcut{display:flex;align-items:center;gap:var(--cp-space-xs);flex-shrink:0}.cp__star{flex-shrink:0;margin-inline-start:.4em;padding:0 .2em;border:0;background:none;font:inherit;font-size:1.1em;line-height:0;color:var(--cp-text-color-3);cursor:pointer;opacity:0}.cp__item:hover .cp__star,.cp__item--active .cp__star,.cp__star:focus-visible{opacity:.6}.cp__star--on,.cp__item:hover .cp__star--on,.cp__item--active .cp__star--on{color:var(--cp-accent-color);opacity:1}.cp__star:hover{opacity:1}@media(hover:none){.cp__star{opacity:.5}}@media(max-width:768px){.cp__results{max-height:60dvh}}.cp__pagination{padding:var(--cp-space-xs) var(--cp-space-sm);text-align:center;font-size:var(--cp-font-size-xs);color:var(--cp-text-color-2);border-top:var(--cp-border)}}@layer component{.cp__footer{border-top:var(--cp-border);padding:var(--cp-space-sm);display:flex;gap:var(--cp-space-base);font-size:var(--cp-font-size-xs);color:var(--cp-text-color-2)}.cp__hint{display:flex;align-items:center;gap:var(--cp-space-xs)}.cp__key{padding:2px var(--cp-space-xs);background-color:var(--cp-key-bg);color:var(--cp-key-text);border:var(--cp-border);border-radius:var(--cp-border-radius-sm);font-family:var(--cp-key-font-family);font-weight:var(--cp-key-font-weight);font-size:var(--cp-key-font-size);line-height:1}}@layer component{.cp__badge{display:inline-flex;align-items:center;gap:var(--cp-space-xs);padding:var(--cp-space-xs) var(--cp-space-sm);background-color:var(--cp-badge-bg);color:var(--cp-badge-color);font-size:var(--cp-font-size-xs);line-height:1;text-align:center;white-space:nowrap;vertical-align:baseline;border-radius:var(--cp-badge-border-radius);border:var(--cp-border-width) solid transparent;transition:background-color var(--cp-transition-fast) var(--cp-easing-out),color var(--cp-transition-fast) var(--cp-easing-out)}.cp__badge--secondary{background-color:var(--cp-badge-bg);color:var(--cp-badge-color)}.cp__badge--primary{background-color:var(--cp-badge-primary-bg);color:var(--cp-badge-primary-color)}.cp__badge--success{background-color:var(--cp-badge-success-bg);color:var(--cp-badge-success-color)}.cp__badge--warning{background-color:var(--cp-badge-warning-bg);color:var(--cp-badge-warning-color)}.cp__badge--danger{background-color:var(--cp-badge-danger-bg);color:var(--cp-badge-danger-color)}.cp__badge--info{background-color:var(--cp-badge-info-bg);color:var(--cp-badge-info-color)}}@layer component{.cp--confirming .cp__fullscreen-bar,.cp--confirming .cp__search,.cp--confirming .cp__results,.cp--confirming .cp__footer{display:none}.cp--confirming .cp__container{display:flex;flex-direction:column;overflow:hidden;transition:height var(--cp-transition-medium) var(--cp-easing)}.cp__confirm{position:relative;display:flex;flex:1;align-items:center;justify-content:flex-start;gap:calc(1 * var(--cp-rem));min-block-size:var(--cp-confirm-min-height);padding:var(--cp-space-sm) calc(2.4 * var(--cp-rem));overflow:hidden;color:var(--cp-text-color-1);font-size:var(--cp-font-size-base);cursor:pointer;outline:none}.cp__confirm[hidden]{display:none}.cp__confirm-check{--cp-icon-size: 1.1em;display:inline-flex;flex:none;align-items:center;color:var(--cp-accent-color)}.cp__confirm-body{flex:0 1 auto;min-inline-size:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cp__confirm-command,.cp__confirm-prompt{color:var(--cp-text-color-2)}.cp__confirm-answer{font-weight:var(--cp-font-weight-semibold)}.cp__confirm-title{flex-shrink:0;color:var(--cp-text-color-2)}.cp__confirm-progress{position:absolute;inset-inline-start:0;inset-block-end:0;block-size:2px;inline-size:100%;background:var(--cp-accent-color);opacity:.4;animation:cp-confirm-countdown linear forwards}}@layer component{@keyframes cp-fade-in{0%{opacity:0}to{opacity:1}}@keyframes cp-slide-down{0%{opacity:0;transform:translateY(-20px)}to{opacity:1;transform:translateY(0)}}@keyframes cp-fade-out{0%{opacity:1}to{opacity:0}}@keyframes cp-slide-up{0%{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-20px)}}@keyframes cp-loader-spin{to{transform:rotate(var(--cp-loader-rotate))}}@keyframes cp-confirm-countdown{0%{inline-size:100%}to{inline-size:0}}.cp__loader{display:inline-block;inline-size:var(--cp-loader-size);block-size:var(--cp-loader-size);-webkit-mask:var(--cp-loader-icon) center / contain no-repeat;mask:var(--cp-loader-icon) center / contain no-repeat;background:currentColor;animation:cp-loader-spin var(--cp-loader-duration) linear infinite}}@layer overrides{:host([data-context-theme="dark"]){color-scheme:dark}:host([data-context-theme="light"]){color-scheme:light}:host([data-theme="dark"]){color-scheme:dark}:host([data-theme="light"]){color-scheme:light}}`, Df = (t) => typeof t == "object" && t !== null && !Array.isArray(t), Kf = [
  // ── Data (property-only) ─────────────────────────────────────────────────
  {
    configKey: "commands",
    converter: Cs(),
    on: "update",
    type: "Command[]",
    description: "Commands, listed on the home screen and under `/` — core action items: `{ id, trigger, text, aliases?, shortcut?, description?, icon?, steps?, tooltip?, cssClass?, isVisible?, isDisabled?, isDanger?, get*Callback(ctx)?, onClick(detail)? }`. Running one fires the `action` event (`id` = the command id) — immediately without `steps`, after the last answer with them."
  },
  {
    configKey: "contexts",
    converter: Cs(),
    on: "update",
    type: "Context[]",
    description: 'Search contexts, listed on the home screen and under `:`. `{ id, trigger, text, aliases?, description?, icon?, searchCallback? }`. Entering one locks the input to `"<trigger> "` and searches via `searchCallback({ scope: { contextId }, term, signal, entries })`.'
  },
  {
    configKey: "labels",
    attribute: "labels",
    converter: xs({ validate: Df }),
    on: "update",
    type: "Partial<CommandPaletteLabels>",
    description: "UI strings (core `/locale`), flat `<elementType>.<name>` keys (`placeholders.filter`, `ariaLabels.dialog`, `headers.fullscreen`, …). Partial, per key: these (short or full `web-command-palette.<key>` keys) → the page-wide flat `window.components.locale.labels['web-command-palette.<key>']` → English; an empty string renders nothing. Property (object) or JSON attribute (`labels='{\"placeholders.idle\":\"Hledat…\"}'`). Content labels (headings, hints, empty / loading / page text) are HTML templates with escaped `{…}` values; attribute / placeholder / announcement labels are plain text. Dynamic labels read the spot context through `{ctx.*}` placeholders (`{ctx.name}`, `{ctx.count}`, `{ctx.page}`, `{ctx.total}`, `{ctx.key}`; numbers locale-formatted; a translateCallback gets it as `params.ctx`); el.translateCallback, then the page-wide `translateCallback`, translate every label `labels` did not set."
  },
  {
    configKey: "locale",
    attribute: "locale",
    converter: X({ isNullable: !0 }),
    default: L.locale,
    on: "update",
    description: 'BCP-47 locale for the numbers in labels (`{ctx.count}` / `{ctx.page}` / `{ctx.total}` — the results count, the pagination row, the "show all" count), or unset (the page-wide `window.components.locale`, else the browser language). Also the `ctx.locale` of `translateCallback`. A change re-renders the labels in place. UI strings are `labels`.'
  },
  // ── Callbacks (property-only, read live on every call) ───────────────────
  {
    configKey: "searchCallback",
    converter: U(),
    on: "update",
    type: "(ctx: SearchContext) => Result[] | Promise<Result[]>",
    description: "Context + global search. `ctx` = core's shared `SearchCallbackContext` (`{ term, signal, entries }`, the same shape as every Keenmate component; `entries` is always empty — the palette has no client-side records behind a search) + `scope` (`'global'` or `{ contextId }`) + `controller` / `element`. Called only for NON-EMPTY terms, debounced; a superseded call's `signal` is aborted and its late result ignored. A context's own `searchCallback` wins for that context."
  },
  {
    configKey: "getStepOptionsCallback",
    converter: U(),
    on: "update",
    type: "(ctx: StepOptionsContext) => Option[] | Promise<Option[]>",
    description: 'Options for a command step; `ctx = { commandId, stepId, term, selections, signal }` + `controller` / `element` + `labels` (`ctx.labels.text(key, params)`). A static step is fetched ONCE on entry (term `""`) and filtered client-side; an `isLiveSearch: true` step is called per debounced keystroke. A step with its own `getOptionsCallback` uses that instead.'
  },
  {
    configKey: "beforeActionCallback",
    converter: U(),
    on: "none",
    type: "(detail: ActionEventDetail) => unknown",
    description: "Runs before a command fires `action`, with the same detail. Return `false` (async OK) to cancel: no `onClick`, no event, nothing recorded; a wizard steps back to its last answer and the palette stays open."
  },
  {
    configKey: "beforeResultSelectCallback",
    converter: U(),
    on: "none",
    type: "(ctx: ResultSelectEventDetail) => unknown",
    description: "Runs before a search result fires `result-select` (`ctx = { result, scope }`). Return `false` (async OK) to cancel: no event, nothing recorded, the palette stays open. Other return values continue."
  },
  {
    configKey: "loadUsageCallback",
    converter: U(),
    on: "update",
    type: "(ctx: PaletteContext) => UsageEntry[] | Promise<UsageEntry[]>",
    description: "Per-entry host API for favorites/recents (e.g. per user, from the server): returns the whole list. Set → the palette uses it and `saveUsageCallback` instead of the state store (`storage-key`, `loadStateCallback` / `saveStateCallback`). Called on connect and when this or `storage-key` changes."
  },
  {
    configKey: "renderFeedbackCallback",
    converter: U(),
    on: "none",
    type: "(ctx: FeedbackContext) => string | Node | null | false",
    description: 'Render the text of the one-line feedback shown after a command ran (the ✓, "Done" and countdown stay). `ctx = { type, commandId?, commandText?, selections?, sentence, result?, scope?, duration }` + `controller` / `element` + `labels` (`ctx.labels.text(key, params)` / `.html()`); `type` is `action` or `select`. Re-run in place while the line shows when `labels` / `locale` / `translateCallback` / the page-wide locale change. Read by core `renderSlot`: a string = HTML, a Node (element, fragment) = mounted, `null` / `undefined` = the built-in line, `false` = hidden (no feedback this time, the palette closes right away). Search-result selections (`type: "select"`) have no built-in line, so they get feedback only when this returns content.'
  },
  {
    configKey: "renderLoadingCallback",
    converter: U(),
    on: "none",
    type: "(ctx: LoaderRenderContext) => void | (() => void)",
    description: 'Draw the searching loader yourself (shared loader, core SPEC §12.14). `ctx = { component, context, containerElement, element, label }`; `context` is `search` (a search / step-options request in flight, label = the `messages.searching` text). Fill `containerElement` (already `role="status"` + `aria-label`); optionally return a cleanup. Beats the page-wide `window.components.renderLoadingCallback`; unset = the default `.cp__loader` (`--cp-loader-*` tokens).'
  },
  {
    configKey: "renderIconCallback",
    converter: U(),
    on: "update",
    type: "(name: string, ctx: IconRenderContext) => string | null | undefined",
    description: "Map an item `icon` name to markup for this palette (core `renderIcon`, SPEC §12.33). `ctx = { component, element, prefix: 'cp', item, kind }` — `item` = the row's own `Command` / `Context` / `Option` / `Result` / usage entry, `kind` = `'command' | 'context' | 'option' | 'result' | 'usage'`. Asked after a built-in name (`search`, `check`, … — those always draw the masked `--base-icon-<name>` glyph and never reach a hook) and before the page-wide `window.components.renderIconCallback`. A string is used as is (`''` = no icon); `null` / `undefined` = not mine (the page-wide hook, then the icon-font `<i class=\"cp__icon …\">` / text rule decide). Changing it re-renders the rows."
  },
  {
    configKey: "icons",
    attribute: "icons",
    converter: xs({ validate: Wc }),
    on: "update",
    type: "CommandPaletteIcons",
    description: "Icon overrides by name (core `renderIcon`, SPEC §12.33) — like `labels`, for icons. The palette's own icon names: `star` / `starFilled` (a row's favorite toggle, off / on), `removeToken` (the ✕ on a wizard answer token), `done` (the ✓ on the feedback line). A value is an icon string: markup, a built-in name (`check`), icon-font classes (`fa-solid fa-star`) or text; the map also applies to item `icon` names. Order: markup → this map → page-wide `window.components.icons` (`web-command-palette.<name>` before `<name>`) → built-in → `renderIconCallback` → the page hook → the palette's own glyphs (masked from the `--cp-icon-*` tokens). Partial; property (object) or JSON attribute (`icons='{\"star\":\"fa-regular fa-star\"}'`). A change repaints the icons in place (mode, query, active row kept)."
  },
  {
    configKey: "translateCallback",
    converter: U(),
    on: "update",
    type: "TranslateCallback",
    description: "Translate this palette's labels (core `/locale`, SPEC §12.24): `(ctx) => string | null | undefined`, `ctx = { component, key, template, params, locale }` — `key` is the FULL `web-command-palette.<elementType>.<name>` key, `params` the raw values (numbers unformatted). Asked for every label key this instance's `labels` did not set, before the page-wide `window.components.locale.translateCallback`; a string is the finished label, `null` / `undefined` = not mine (the page-wide hook, then the page dictionary / English template). Changing it re-renders every label."
  },
  {
    configKey: "saveUsageCallback",
    converter: U(),
    on: "none",
    type: "(ctx: { entry: UsageEntry }) => void | Promise<void>",
    description: "Upsert one favorite/recent entry (`ctx.entry`, by `entry.key`) — called on every use and every star toggle when `loadUsageCallback` is set."
  },
  {
    configKey: "loadStateCallback",
    converter: U(),
    on: "update",
    type: "LoadStateCallback<PaletteUsageState>",
    description: "Persisted state source (core SPEC §12.17): `(ctx) => { entries } | null | Promise<…>`, `ctx = { key }` + `controller` / `element`. Set both callbacks; either one alone switches `localStorage` off. `loadUsageCallback` (per entry) wins when set."
  },
  {
    configKey: "saveStateCallback",
    converter: U(),
    on: "none",
    type: "SaveStateCallback<PaletteUsageState>",
    description: "Persisted state sink (core SPEC §12.17): `ctx = { key, state }` + `controller` / `element`, `state` = the WHOLE `{ entries }` on every use / star toggle. Set both callbacks; either one alone switches `localStorage` off."
  },
  // ── Custom CSS (core createCustomStyles, rulebook C-CA-15) ───────────────
  {
    configKey: "customStyles",
    attribute: "custom-styles",
    converter: X({ isNullable: !0 }),
    on: "update",
    type: "string | null",
    description: "Extra CSS for this palette's shadow root, after the component CSS and after the page-wide `window.components['web-command-palette'].customStyles`, so it overrides both. `@import`s are also linked once in the document head (fonts work). `getCustomStylesCallback` wins when both are set."
  },
  {
    configKey: "getCustomStylesCallback",
    converter: U(),
    on: "update",
    type: "(ctx: PaletteRenderContext) => string | null | undefined",
    description: "Computed custom CSS for this palette (`ctx` = `controller` / `element` + the presentation flags + `labels`); wins over `custom-styles`. Re-run on every build, when this or `custom-styles` changes, and when `labels` / `locale` / `translateCallback` / the page-wide locale change."
  },
  // ── Attributes ───────────────────────────────────────────────────────────
  {
    configKey: "display",
    attribute: "display",
    converter: Te(["inline", "tokens"], { default: L.display }),
    shouldReflect: !0,
    on: "update",
    description: "Wizard display: `inline` keeps the accumulated sentence in the input (`/assign iPad to `, prefix locked); `tokens` shows prior answers as removable badges above an empty input."
  },
  {
    configKey: "isOpen",
    attribute: "open",
    converter: ws("default-false"),
    shouldReflect: !0,
    on: "update",
    getLiveValue: (t) => Po(t),
    description: 'Whether the palette is open. Reflected as `open` (`open="true"` while open, removed while closed — `[open]` matches; also when the user opens / closes it). Setting it — the `open` attribute in markup, `el.isOpen = true`, `removeAttribute("open")` — opens / closes the palette like `open()` / `close()` (the `open` / `close` events fire). Reading it returns the live state.'
  },
  {
    configKey: "size",
    attribute: "size",
    converter: Te(["sm", "lg", "xl"], { isNullable: !0 }),
    shouldReflect: !0,
    on: "update",
    description: "Width/height preset (`sm` | `lg` | `xl`). Unset = default. For arbitrary sizes set `--cp-width` / `--cp-results-max-height`."
  },
  {
    configKey: "pageSize",
    attribute: "page-size",
    converter: ze({ min: 1, default: L.pageSize }),
    on: "update",
    description: "Search results per page (←/→ to page). Default 8."
  },
  {
    configKey: "openKey",
    attribute: "open-key",
    converter: X({ default: L.openKey, isEmptyAllowed: !0 }),
    on: "none",
    description: "Key that toggles the palette together with Ctrl/⌘. Default `k`. Set `''` to disable the global hotkey."
  },
  {
    configKey: "searchDebounce",
    attribute: "search-debounce",
    converter: ze({ min: 0, default: L.searchDebounce }),
    on: "update",
    description: "Debounce (ms) before a provider call in global search, context search and `isLiveSearch` steps. Static lists never call a provider."
  },
  {
    configKey: "searchBehavior",
    attribute: "search-behavior",
    converter: Te(["normalized", "case-insensitive", "exact"], { default: L.searchBehavior }),
    on: "update",
    description: "How the built-in filter (the `/` and `:` lists, static steps, favorites/recent, the commands/contexts prepended to global search) and the `<mark>` highlight normalize text: `normalized` (default) ignores case and diacritics (`ces` finds `Český`), `case-insensitive` ignores case only, `exact` matches both. Live: re-runs the current search. Not applied to `searchCallback` / `getStepOptionsCallback` (they get the term as typed) or `regex` matching."
  },
  {
    configKey: "searchMatch",
    attribute: "search-match",
    converter: Te(["contains", "equals", "starts-with", "word-starts-with", "ends-with", "word-ends-with", "regex"], { default: L.searchMatch }),
    on: "update",
    description: "Where the built-in filter looks for the term in each text field: `contains` (default), `equals` (the whole value), `starts-with` / `ends-with` (whole value), `word-starts-with` / `word-ends-with` (any word), or `regex` (tested against the raw value; an invalid pattern keeps the last valid result). Live: re-runs the current search."
  },
  {
    configKey: "isFeedbackShown",
    attribute: "show-feedback",
    converter: ws("default-true"),
    on: "none",
    description: 'After a command ran, collapse the dialog to one line for `feedback-duration` ms showing what ran (✓ `/deploy to Staging branch main` · Done) instead of vanishing. The `action` event fires first; `close` follows when it goes. Any key or click dismisses it. `show-feedback="false"` turns it off.'
  },
  {
    configKey: "feedbackDuration",
    attribute: "feedback-duration",
    converter: ze({ min: 0, default: L.feedbackDuration }),
    on: "none",
    description: "How long the feedback stays (ms). Default 1500; `0` turns it off."
  },
  {
    configKey: "usageStorage",
    attribute: "usage-storage",
    converter: Te(["local", "none"], { default: L.usageStorage }),
    shouldReflect: !0,
    on: "update",
    description: "Favorites + recents. `local` (default) keeps them under `storage-key` (core state store: `localStorage` `km-state:web-command-palette:<storage-key>`, or `loadStateCallback` / `saveStateCallback`) — or in the host per entry, via `loadUsageCallback` / `saveUsageCallback`, when those are set; `none` turns stars and the Favorites/Recent sections off."
  },
  {
    configKey: "storageKey",
    attribute: "storage-key",
    converter: X({ default: L.storageKey }),
    on: "update",
    description: 'Key of the persisted favorites/recents (core SPEC §12.17): `localStorage` `km-state:web-command-palette:<storage-key>`, or `ctx.key` of `loadStateCallback` / `saveStateCallback`. Put the user id in it (`cp:usage:42`) so users sharing a browser never see each other’s. `usage-storage="none"` turns persistence off.'
  },
  {
    configKey: "maxFavoriteCount",
    attribute: "max-favorite-count",
    converter: ze({ min: 0, default: L.maxFavoriteCount }),
    on: "update",
    description: "How many favorites the home screen shows (one-line rows). The heading shows how many more there are; all of them are behind `favorites-key` / `favorites-hotkey`. `0` hides the section."
  },
  {
    configKey: "maxRecentCount",
    attribute: "max-recent-count",
    converter: ze({ min: 0, default: L.maxRecentCount }),
    on: "update",
    description: "How many recently/frequently used items the home screen shows (one-line rows). All of them are behind `recent-key` / `recent-hotkey`. `0` hides the section."
  },
  {
    configKey: "favoriteKey",
    attribute: "favorite-key",
    converter: X({ default: L.favoriteKey, isEmptyAllowed: !0 }),
    on: "update",
    description: "Ctrl/⌘ + this key stars/unstars the active row while the palette is open. Default `d`; `''` disables."
  },
  {
    configKey: "favoritesKey",
    attribute: "favorites-key",
    converter: X({ default: L.favoritesKey, isEmptyAllowed: !0 }),
    on: "update",
    description: "Ctrl/⌘ + this key shows all favorites (again: back home) while the palette is open. Default `f`; `''` disables."
  },
  {
    configKey: "recentKey",
    attribute: "recent-key",
    converter: X({ default: L.recentKey, isEmptyAllowed: !0 }),
    on: "update",
    description: "Ctrl/⌘ + this key shows all recently used items while the palette is open. Default `r`; `''` disables."
  },
  {
    configKey: "favoritesHotkey",
    attribute: "favorites-hotkey",
    converter: X({ default: L.favoritesHotkey, isEmptyAllowed: !0 }),
    on: "none",
    description: "`g <letter>` sequence that opens the palette on the favorites list from anywhere (while closed, not typing). Default `g f`; `''` disables. A command with the same `shortcut` wins."
  },
  {
    configKey: "recentHotkey",
    attribute: "recent-hotkey",
    converter: X({ isNullable: !0 }),
    on: "none",
    description: "`g <letter>` sequence that opens the palette on the recent list. Off by default (e.g. `g h`)."
  },
  {
    configKey: "presentation",
    attribute: "presentation",
    converter: Te(["auto", "floating", "fullscreen"], { default: L.presentation }),
    shouldReflect: !0,
    on: "update",
    description: "`auto` (default) opens a fullscreen sheet on touch phones and the floating dialog elsewhere (a narrow desktop window stays floating); `floating` / `fullscreen` force one."
  },
  // ── Reserved bridge hooks (wired by @keenmate/keen-web-commandpalette) ─────
  {
    configKey: "searchEvent",
    attribute: "data-search-event",
    converter: X({ isNullable: !0 }),
    on: "none",
    description: "Reserved for the Phoenix LiveView bridge: the LiveView event that answers `searchCallback` via `{:reply, %{results: …}}` (pushed with the ctx data `{ scope, term }`). Read by the bridge hook, not by this element."
  },
  {
    configKey: "stepOptionsEvent",
    attribute: "data-step-options-event",
    converter: X({ isNullable: !0 }),
    on: "none",
    description: "Reserved for the Phoenix LiveView bridge: the LiveView event that answers `getStepOptionsCallback` (pushed with the ctx data `{ commandId, stepId, term, selections }`). Read by the bridge hook, not by this element."
  }
], Ff = [
  { name: "open", description: "The palette opened. Twin: `onOpen(detail)`." },
  { name: "close", description: "The palette closed (also after a command ran / a result was chosen). Twin: `onClose(detail)`." },
  { name: "result-select", description: "A search result was chosen. `detail = { result, scope }` (`scope` is `'global'` or `{ contextId }`). Perform the effect (navigate…); the palette closes itself. Veto with `beforeResultSelectCallback`. Twin: `onResultSelect(detail)`." },
  { name: "action", description: "A command ran — immediately (no `steps`) or after the wizard's last answer. `detail = { action: 'custom', id, item, source: 'palette', selections, sourceEvent, triggerElement, dataset }` — `id` is the command id, `item` the command, each selection `{ stepId, label, value, optionId?, isFreeText }`. The command's `onClick(detail)` runs first; veto with `beforeActionCallback`. The palette closes itself. Twin: `onAction(detail)`." },
  { name: "ready", description: "The palette was built for the first time (once per element lifetime; fired by core `BlissElement`) — at first connect, or when the `defer` gate is released (`el.release()` / removing `defer`). The host then also has the `ready` attribute and matches `:state(ready)`; `el.whenReady()` resolves. Twin: `onReady(detail)`." }
], jf = [
  "open",
  "close",
  "toggle",
  "reset",
  "openWith",
  "openFavorites",
  "openRecent"
];
let Po = () => !1, Ae = null;
var ye, O, j, S, Ne, ke, ue, z, we, de, ne, Pe, W, Ce, xe, Ee, ee, p, Do, Ge, Fn, Ko, dt, ge, jn, ft, Fo, jo, zo, zn, me, Bo, Bn, Vn, Vo, Hn, Ho, Uo, Ot, Un, Wo, Go, Wn, Yo, Gn, Yn, qn, Jn, qo, Xn, Qn;
class Kn extends us {
  constructor() {
    super();
    K(this, p);
    K(this, ye);
    K(this, O);
    K(this, j);
    K(this, S);
    K(this, Ne);
    /** Unbinds the document-level keys while this palette owns them (core `bindShortcuts`). */
    K(this, ke, null);
    K(this, ue, null);
    K(this, z, !1);
    /** `connect()` ran once (the markup `open` is honoured only then). */
    K(this, we, !1);
    K(this, de, !1);
    /** The open dialog's core modal session (SPEC §12.19): trap, inert page, backdrop, Escape, Back, scroll lock. */
    K(this, ne, null);
    /** What had focus when the palette opened (focus returns there on close). */
    K(this, Pe, null);
    /** Set while the one-line feedback is showing. */
    K(this, W, null);
    /** The feedback line on screen: what it shows + its callback ctx (re-run in place on a labels change). */
    K(this, Ce, null);
    /** The closing animation in flight (core `animateOut`); the dialog leaves the DOM when it ends. */
    K(this, xe, null);
    /** The event / row behind the engine call in progress (for the `action` detail). */
    K(this, Ee, null);
    /** Page + instance custom CSS (core `createCustomStyles`), created on the first build. */
    K(this, ee, null);
    /**
     * Persisted favorites/recents (core SPEC §12.17, rulebook C-CA-17): `storage-key` +
     * `loadStateCallback` / `saveStateCallback`, default `localStorage['km-state:web-command-palette:<key>']`.
     */
    K(this, Ot, Gu(this, {
      getConfig: () => this.config,
      toContext: (n) => y(this, p, ge).call(this, n)
    }));
    A(this, ye, this.attachShadow({ mode: "open" })), kt(f(this, ye), Pf, Du, nl), A(this, O, xf()), f(this, ye).appendChild(f(this, O).root), A(this, j, new Nf(f(this, O), this)), A(this, S, new yf(y(this, p, Ko).call(this), y(this, p, dt).call(this))), A(this, Ne, {
      isOpen: () => f(this, z),
      toggle: () => this.toggle(),
      openKey: () => this.config.openKey ?? L.openKey,
      // Hidden / disabled commands don't claim their sequence.
      commands: () => y(this, p, Fn).call(this).filter((n) => f(this, S).isCommandEnabled(n)),
      runCommand: (n, s) => {
        this.open(), y(this, p, ft).call(this, { event: s }, () => f(this, S).enterCommand(n));
      },
      sequences: () => y(this, p, Do).call(this)
    }), y(this, p, Go).call(this);
  }
  // ── core lifecycle hooks ──────────────────────────────────────────────────
  reinit() {
    f(this, S).setOptions(y(this, p, dt).call(this)), y(this, p, Gn).call(this), y(this, p, Yn).call(this), y(this, p, Un).call(this), f(this, j).keys = y(this, p, Ge).call(this), y(this, p, Yo).call(this), f(this, j).invalidate(), y(this, p, me).call(this);
  }
  update(n) {
    if ("isOpen" in n && (n.isOpen && !f(this, z) ? this.open() : !n.isOpen && f(this, z) && this.close(), Object.keys(n).length === 1))
      return;
    const s = y(this, p, dt).call(this, n);
    Object.keys(s).length && f(this, S).setOptions(s), ("labels" in n || "translateCallback" in n || "locale" in n) && y(this, p, Hn).call(this), "renderIconCallback" in n && (y(this, p, Wn).call(this), f(this, j).invalidate()), "size" in n && y(this, p, Yn).call(this), ("customStyles" in n || "getCustomStylesCallback" in n) && f(this, ee)?.refresh(), "presentation" in n && y(this, p, qn).call(this, $e()), ("searchBehavior" in n || "searchMatch" in n) && f(this, j).invalidate(), ("usageStorage" in n || "storageKey" in n || "loadUsageCallback" in n || "loadStateCallback" in n) && y(this, p, Un).call(this), ("favoriteKey" in n || "favoritesKey" in n || "recentKey" in n) && (f(this, j).keys = y(this, p, Ge).call(this), f(this, j).invalidate()), y(this, p, me).call(this);
  }
  /** The page-wide `window.components.locale` changed (core `/locale`): re-resolve every label and
   *  locale-formatted count in place — the open palette keeps its mode, query and wizard answers. */
  localeChanged() {
    f(this, S).labelsChanged(), y(this, p, Hn).call(this), y(this, p, me).call(this);
  }
  /** The page-wide `window.components.renderIconCallback` / `window.components.icons` or this palette's `icons` map
   *  changed (core, rulebook C-CA-40 / C-CA-42): repaint the item icons and the palette's own icons in place — the open
   *  palette keeps its mode, query, active row and list scroll. */
  iconsChanged() {
    const { results: n } = f(this, O), s = n.scrollTop;
    y(this, p, Wn).call(this), f(this, j).invalidate(), y(this, p, me).call(this), n.scrollTop = s;
  }
  connect() {
    Ae ? Ae !== this && this.log.INIT.warn("more than one <web-command-palette> is connected; only the first owns the global hotkeys") : (Ae = this, A(this, ke, Ji(f(this, Ne)))), f(this, we) || (A(this, we, !0), this.config.isOpen && !f(this, z) && this.open());
  }
  disconnect() {
    var n;
    if (Ae === this) {
      (n = f(this, ke)) == null || n.call(this), A(this, ke, null), Ae = null;
      const s = Fr(this.localName).find(
        (i) => i !== this && ks(we, i) && f(i, we)
      );
      s && (Ae = s, A(s, ke, Ji(f(s, Ne))));
    }
    this.close(), y(this, p, Qn).call(this);
  }
  destroyCallback() {
    f(this, j).destroy(), f(this, ee)?.destroy(), A(this, ee, null);
  }
  environmentChanged(n) {
    y(this, p, qn).call(this, n);
  }
  /** The public facade (`el.controller`): the imperative methods below, never the engine. */
  createController() {
    return Il(() => this, {
      methods: jf,
      // State = the same-named property on element and controller (no set*() duplicates).
      state: { isOpen: !1 },
      writable: ["commands", "contexts"]
    });
  }
  /** Presentation flags on every event detail and callback ctx (the palette is a popup). */
  eventContext() {
    return Hl(f(this, de) ? "fullscreen" : "floating");
  }
  // ── public API (also on `el.controller`) ──────────────────────────────────
  /** Open on the home screen. No-op when already open. */
  open() {
    f(this, W) && this.close(), y(this, p, Qn).call(this), !f(this, z) && (this.flush(), A(this, z, !0), A(this, Pe, Me()), f(this, S).reset(), f(this, O).root.classList.add("cp--active"), this.setProperties({ isOpen: !0 }), f(this, j).invalidate(), y(this, p, me).call(this), y(this, p, Jn).call(this, !0), this.log.UI.debug("open"), this.emit("open"));
  }
  /**
   * Close and reset. No-op when already closed. The palette is closed at once — `isOpen`, the
   * `open` attribute, scroll lock, focus return and the `close` event all happen now; only the
   * dialog's exit animation (backdrop fade, dialog slide-up, timed by `--cp-transition-normal`)
   * plays after, then it leaves the DOM. Motion off / reduced motion: it leaves at once.
   */
  close() {
    f(this, z) && (y(this, p, Ho).call(this), A(this, z, !1), f(this, j).clearLoader(), f(this, S).dispose(), f(this, S).reset(), this.setProperties({ isOpen: !1 }), f(this, O).input.blur(), f(this, ne)?.end(), A(this, ne, null), A(this, Pe, null), y(this, p, qo).call(this), this.log.UI.debug("close"), this.emit("close"));
  }
  /** Open when closed, close when open. */
  toggle() {
    f(this, z) && !f(this, W) ? this.close() : this.open();
  }
  /** Back to the home screen (stays open). */
  reset() {
    this.flush(), f(this, S).reset();
  }
  /** Open pre-filled with `term` (e.g. `'/deploy'`, `':products laptop'`), run through the normal input pipeline. */
  openWith(n) {
    this.open(), f(this, S).setInput(n ?? "");
  }
  /** Open on the full favorites list (what `g f` does). No-op list when favorites are off. */
  openFavorites() {
    this.open(), f(this, S).usageView !== "favorites" && f(this, S).showUsage("favorites");
  }
  /** Open on the full recently-used list. */
  openRecent() {
    this.open(), f(this, S).usageView !== "recent" && f(this, S).showUsage("recent");
  }
}
ye = new WeakMap(), O = new WeakMap(), j = new WeakMap(), S = new WeakMap(), Ne = new WeakMap(), ke = new WeakMap(), ue = new WeakMap(), z = new WeakMap(), we = new WeakMap(), de = new WeakMap(), ne = new WeakMap(), Pe = new WeakMap(), W = new WeakMap(), Ce = new WeakMap(), xe = new WeakMap(), Ee = new WeakMap(), ee = new WeakMap(), p = new WeakSet(), /** Built-in sequences (`'g f'`): favorites / recent lists (only while favorites are on). */
Do = function() {
  const n = /* @__PURE__ */ new Map();
  if (!f(this, ue)) return n;
  const s = this.config.favoritesHotkey, i = this.config.recentHotkey;
  return s && Mn(s) && n.set(s, () => this.openFavorites()), i && Mn(i) && !n.has(i) && n.set(i, () => this.openRecent()), n;
}, /** The Ctrl/⌘ shortcuts inside the palette. */
Ge = function() {
  const n = (s, i) => {
    const r = this.config[s];
    return typeof r == "string" ? r : i;
  };
  return { favorite: n("favoriteKey", L.favoriteKey), favorites: n("favoritesKey", L.favoritesKey), recent: n("recentKey", L.recentKey) };
}, // ── engine wiring ─────────────────────────────────────────────────────────
Fn = function() {
  return this.config.commands ?? [];
}, /** The engine's hooks (not settings — those go through `setOptions`, {@link #engineOptions}). */
Ko = function() {
  return {
    context: (n) => this.withContext(n),
    element: () => this,
    changed: () => y(this, p, me).call(this),
    effect: (n) => y(this, p, Fo).call(this, n),
    error: (n, s) => this.log.DATA.error(n, s),
    log: () => ({ INIT: this.log.INIT })
  };
}, /**
 * The engine options from this element's inputs (all of them, or the ones `partial` names). Same names and
 * defaults (`ENGINE_DEFAULTS`); `undefined` = the engine's default. UI strings (core `/locale`, rulebook D-NC-24):
 * the engine owns the one resolver (`#engine.labels`) — instance `labels` → `translateCallback` → the page-wide
 * one → page-wide flat `window.components.locale.labels['web-command-palette.<key>']` → English.
 */
dt = function(n) {
  const s = this.config, i = {
    commands: y(this, p, Fn).call(this),
    contexts: s.contexts ?? [],
    searchCallback: s.searchCallback ?? null,
    getStepOptionsCallback: s.getStepOptionsCallback ?? null,
    display: s.display,
    pageSize: s.pageSize,
    searchDebounce: s.searchDebounce,
    searchBehavior: s.searchBehavior,
    searchMatch: s.searchMatch,
    labels: s.labels ?? null,
    translateCallback: s.translateCallback ?? null,
    locale: s.locale,
    maxRecentCount: s.maxRecentCount,
    maxFavoriteCount: s.maxFavoriteCount,
    favoriteKey: y(this, p, Ge).call(this).favorite
  };
  if (!n) return i;
  const r = Object.keys(n);
  return Object.fromEntries(r.filter((o) => o in i).map((o) => [o, i[o]]));
}, /** `withContext` typed for the palette: `controller` / `element` + the presentation flags. */
ge = function(n) {
  return this.withContext(n);
}, /** A render ctx (`PaletteRenderContext`): {@link #ctx} + `labels` (non-enumerable, the engine's `labelsView`). */
jn = function(n) {
  return Object.defineProperty(n, "labels", { value: f(this, S).labelsView, enumerable: !1, configurable: !0 }), y(this, p, ge).call(this, n);
}, /** Run an engine call with the event / row that caused it on record (for the `action` detail). */
ft = function(n, s) {
  const i = f(this, Ee);
  A(this, Ee, n);
  try {
    s();
  } finally {
    A(this, Ee, i);
  }
}, /**
 * A terminal outcome from the engine. `select` and `action` go through their
 * before-hook; the answer (`false` = vetoed) goes back to the engine, which
 * records usage or restores its state. The palette closes (or shows the
 * feedback) only when the effect went ahead.
 */
Fo = function(n) {
  switch (n.type) {
    case "select":
      return y(this, p, jo).call(this, n.result, n.scope);
    case "action":
      return y(this, p, zo).call(this, n.command, n.selections);
    case "close":
      this.close();
      return;
  }
}, /** A search result: `beforeResultSelectCallback` → `result-select` → close. Sync hooks keep the flow synchronous. */
jo = function(n, s) {
  const i = y(this, p, ge).call(this, { result: n, scope: s }), r = (a) => a.isRejected ? (this.log.INTERACTION.debug("select vetoed", n), !1) : (this.log.INTERACTION.debug("select", n), this.emit("result-select", i), y(this, p, zn).call(this, { type: "select", result: n, scope: s }), !0), o = Tl(this.config.beforeResultSelectCallback, i, "beforeResultSelectCallback");
  return o instanceof Promise ? o.then(r) : r(o);
}, /** A command ran: core `runAction` — `beforeActionCallback` → `onClick` → `action` → close. */
zo = function(n, s) {
  const i = f(this, Ee), r = f(this, S), o = r.command === n, a = {
    type: "action",
    command: n,
    selections: s,
    sentence: o ? r.sentence : n.trigger,
    parts: o ? r.answerParts : []
  }, l = y(this, p, ge).call(this, {
    action: "custom",
    id: n.id,
    item: n,
    source: "palette",
    selections: s,
    sourceEvent: i?.event,
    triggerElement: i?.element,
    dataset: {}
  });
  return Object.defineProperty(l, "labels", { value: f(this, S).labelsView, enumerable: !1, configurable: !0 }), td({
    detail: l,
    beforeActionCallback: this.config.beforeActionCallback,
    dispatchAction: (c) => {
      this.log.INTERACTION.debug("action", c.id, c.selections), this.emit("action", c);
    }
  }).then((c) => (c ? y(this, p, zn).call(this, a) : this.log.INTERACTION.debug("action vetoed", n.id), c));
}, /** The effect went ahead: show the feedback, else close. */
zn = function(n) {
  f(this, z) && (y(this, p, Bo).call(this, n) || this.close());
}, me = function() {
  f(this, z) && !f(this, W) && f(this, j).render(f(this, S), f(this, S).labels);
}, /**
 * Collapse to the one-line feedback and close after `feedback-duration`.
 * Returns false when there's nothing to confirm (off, `0` ms, a search result
 * without custom content, or the callback said `false`).
 */
Bo = function(n) {
  if (this.config.isFeedbackShown === !1) return !1;
  const s = this.config.feedbackDuration ?? L.feedbackDuration;
  if (s <= 0) return !1;
  const i = y(this, p, jn).call(this, n.type === "select" ? { type: "select", sentence: n.result.title, result: n.result, scope: n.scope, duration: s } : {
    type: "action",
    commandId: n.command.id,
    commandText: n.command.text,
    selections: n.selections,
    sentence: n.sentence,
    duration: s
  }), r = y(this, p, Bn).call(this, i);
  if (r === !1 || r == null && n.type === "select") return !1;
  const { confirm: o, root: a } = f(this, O), l = Mf(o, f(this, S).labels.html("headers.done"), At("done", this), s, !nc(this));
  y(this, p, Vn).call(this, l, r, n, i), A(this, Ce, { done: n, ctx: i });
  const { container: c } = f(this, O), u = c.getBoundingClientRect().height;
  if (o.hidden = !1, a.classList.add("cp--confirming"), !f(this, de) && u > 0) {
    const h = c.getBoundingClientRect().height;
    c.style.height = `${u}px`, c.offsetHeight, c.style.height = `${h}px`;
  }
  o.focus();
  const d = f(this, S).labels.text("ariaLabels.done");
  return ao(d ? `${d}: ${i.sentence}` : i.sentence), this.log.UI.debug("feedback", i), A(this, W, setTimeout(() => this.close(), s)), !0;
}, /** `renderFeedbackCallback(ctx)`, synchronously through core `runSafely`: a throw is logged (this palette's `UI`
 *  logger) and counts as `null` (the built-in line). */
Bn = function(n) {
  const s = this.config.renderFeedbackCallback;
  if (!s) return null;
  const i = G(() => s(n), { source: this, category: "UI", message: "renderFeedbackCallback failed" });
  return i.isOk ? i.value : null;
}, /** The feedback line's text: the callback's result through core renderSlot (SPEC §12.35: string = HTML, Node =
 *  mounted, null = built-in). */
Vn = function(n, s, i, r) {
  const o = i.type === "action" ? i.command : null;
  jl(n, s === !1 ? null : s, {
    renderDefault: (a) => {
      a.innerHTML = $f({
        trigger: o?.trigger,
        text: o?.text ?? r.sentence,
        parts: i.type === "action" ? i.parts : []
      });
    }
  });
}, /** The labels changed while the feedback line shows: its heading + `renderFeedbackCallback` re-run in place
 *  (same line, the countdown keeps running). A `false` / no-content answer now keeps the line as drawn. */
Vo = function() {
  const n = f(this, Ce);
  if (!n || !f(this, W)) return;
  const { confirm: s } = f(this, O), i = s.querySelector(".cp__confirm-title");
  i && (i.innerHTML = f(this, S).labels.html("headers.done"));
  const r = s.querySelector(".cp__confirm-body"), o = y(this, p, Bn).call(this, n.ctx);
  !r || o === !1 || o == null && n.done.type === "select" || y(this, p, Vn).call(this, r, o, n.done, n.ctx);
}, /** A value the render callbacks' ctx carries changed (`labels` / `locale` / `translateCallback`, the page-wide
 *  locale): re-run them in place — the command rows (engine), the feedback line, the custom styles. */
Hn = function() {
  y(this, p, Gn).call(this), f(this, ee)?.refresh(), y(this, p, Vo).call(this), f(this, j).invalidate();
}, /** Stop the feedback timer (the line stays drawn until #hideFeedback). */
Ho = function() {
  f(this, W) && (clearTimeout(f(this, W)), A(this, W, null));
}, /** Take the one-line feedback down (after the dialog has gone, so it never snaps back mid-close). */
Uo = function() {
  A(this, Ce, null), f(this, O).root.classList.contains("cp--confirming") && (f(this, O).confirm.hidden = !0, f(this, O).confirm.replaceChildren(), f(this, O).container.style.height = "", f(this, O).root.classList.remove("cp--confirming"), f(this, j).invalidate());
}, Ot = new WeakMap(), /** (Re)build the favorites/recents store from `usage-storage` / `storage-key` / the usage callbacks, and load it. */
Un = function() {
  if (this.config.usageStorage === "none") {
    A(this, ue, null), f(this, S).setOptions({ usage: null });
    return;
  }
  const n = this.config.loadUsageCallback, s = n ? {
    load: () => n(y(this, p, ge).call(this, {})),
    // Read live, so a callback assigned later is still used.
    save: (i) => this.config.saveUsageCallback?.(y(this, p, ge).call(this, { entry: i }))
  } : lf(f(this, Ot));
  A(this, ue, new cf(s, () => f(this, S).usageChanged(), (i) => this.log.DATA.error("usage storage failed", i))), f(this, S).setOptions({ usage: f(this, ue) }), f(this, ue).load();
}, // ── DOM wiring ────────────────────────────────────────────────────────────
/** The row element of the engine's active row, if rendered. */
Wo = function() {
  const n = f(this, S).activeIndex;
  if (!(n < 0))
    return f(this, O).results.querySelector(`[data-index="${n}"]`) ?? void 0;
}, Go = function() {
  const { input: n, results: s, tokens: i, closeButton: r, container: o } = f(this, O);
  Bu(n, (l) => f(this, S).setInput(l)), n.addEventListener("keydown", (l) => {
    y(this, p, ft).call(this, { event: l, element: y(this, p, Wo).call(this) }, () => {
      uf(l, f(this, S), n, y(this, p, Ge).call(this), this.isRtl) && this.log.INTERACTION.trace("key", l.key);
    });
  });
  const a = (l) => l.preventDefault();
  s.addEventListener("mousedown", a), i.addEventListener("mousedown", a), s.addEventListener("click", (l) => {
    const c = l.target.closest?.("[data-star]");
    if (c) {
      l.stopPropagation(), f(this, S).toggleFavorite(Number(c.dataset.star));
      return;
    }
    const u = l.target.closest?.("[data-view]");
    if (u) {
      f(this, S).showUsage(u.dataset.view === "recent" ? "recent" : "favorites");
      return;
    }
    const d = l.target.closest?.("[data-index]");
    d && y(this, p, ft).call(this, { event: l, element: d }, () => f(this, S).select(Number(d.dataset.index)));
  }), i.addEventListener("click", (l) => {
    const c = l.target.closest?.("[data-token]");
    c && (l.stopPropagation(), f(this, S).removeToken(Number(c.dataset.token)), n.focus());
  }), r.addEventListener("click", () => this.close()), f(this, O).confirm.addEventListener("click", () => this.close()), o.addEventListener("keydown", (l) => {
    if (f(this, W) && l.target !== n) {
      if (l.ctrlKey || l.metaKey || l.altKey || ["Shift", "Control", "Meta", "Alt"].includes(l.key)) return;
      l.preventDefault(), this.close();
    }
  });
}, /** The feedback line's ✓ (`done`) while it shows — re-resolved after an icon source changed. */
Wn = function() {
  const n = f(this, Ce) ? f(this, O).confirm.querySelector(".cp__confirm-check") : null;
  n && (n.innerHTML = At("done", this));
}, /** Custom CSS, the canonical core adoption (docs/usage.md "Style injection", rulebook C-CA-15). */
Yo = function() {
  if (f(this, ee)) return f(this, ee).refresh();
  A(this, ee, Kc(this, f(this, ye), {
    // writes both layers now
    cssClass: "cp-custom-styles",
    getContext: () => y(this, p, jn).call(this, {}),
    getInstanceStyles: () => ({
      css: this.config.customStyles,
      callback: this.config.getCustomStylesCallback
    })
  }));
}, /** The shell's own strings (dialog name, close button, sheet title); the rest re-resolve on render. */
Gn = function() {
  const { container: n, closeButton: s, fullscreenTitle: i } = f(this, O);
  Dn(n, "aria-label", f(this, S).labels.text("ariaLabels.dialog")), Dn(s, "aria-label", f(this, S).labels.text("ariaLabels.close")), i.textContent = f(this, S).labels.text("headers.fullscreen");
}, Yn = function() {
  const n = f(this, O).root;
  for (const s of ["sm", "lg", "xl"]) n.classList.toggle(`cp--${s}`, this.config.size === s);
}, /** floating vs. the phone fullscreen sheet — capability-first, via core's device classification. */
qn = function(n) {
  const s = this.config.presentation ?? L.presentation, i = Vl(s, n) !== "floating";
  i !== f(this, de) && (A(this, de, i), f(this, O).root.classList.toggle("cp--fullscreen", i), this.log.UI.debug("presentation", i ? "fullscreen" : "floating"), f(this, z) && f(this, ne) && (f(this, ne).end({ shouldReturnFocus: !1 }), y(this, p, Jn).call(this, !1)));
}, /**
 * The core modal session (SPEC §12.19) for the open dialog. Escape and the phone Back gesture
 * step back first (wizard step, context search, full favorites / recent list), then close; the
 * feedback line and a focused close button close at once.
 */
Jn = function(n) {
  const { container: s, backdrop: i, input: r } = f(this, O), o = () => !f(this, W) && f(this, S).canStepBack;
  A(this, ne, Ou(s, {
    backdrop: i,
    trigger: f(this, Pe),
    initialFocus: n ? r : !1,
    shouldFitToVisibleViewport: f(this, de),
    beforeEscapeCallback: () => !o() || Me() !== r ? !0 : (f(this, S).back(), !1),
    dismissCallback: (a) => {
      if (a === "back" && o()) {
        f(this, S).back(), f(this, ne)?.rearmBack();
        return;
      }
      this.close();
    }
  }));
}, /** The exit animation (core `animateOut`, SPEC §12.16): both go once the longer animation ends. */
qo = function() {
  const { container: n, backdrop: s } = f(this, O);
  A(this, xe, Fl([n, s], {
    className: (i) => i === s ? "cp__backdrop--closing" : "cp__container--closing",
    doneCallback: () => y(this, p, Xn).call(this)
  }));
}, /** Out of the page: hide the dialog, drop the closing classes and the feedback line. */
Xn = function() {
  A(this, xe, null);
  const { root: n, container: s, backdrop: i } = f(this, O);
  n.classList.remove("cp--active"), s.classList.remove("cp__container--closing"), i.classList.remove("cp__backdrop--closing"), y(this, p, Uo).call(this);
}, /** A closing animation in flight ends now (re-open, disconnect). */
Qn = function() {
  f(this, xe) && (f(this, xe).cancel(), y(this, p, Xn).call(this));
}, Yt(Kn, "inputs", Kf), Yt(Kn, "events", Ff), Po = (n) => f(n, z);
Dl("web-command-palette", Kn, {
  config: {
    name: "@keenmate/web-commandpalette",
    version: "1.0.0-rc03",
    author: "Keenmate s.r.o.",
    license: "MIT",
    repository: "https://github.com/keenmate/web-commandpalette",
    homepage: "https://github.com/keenmate/web-commandpalette"
  },
  logging: ms
});
export {
  $o as CP_ICONS,
  Yf as CP_ICON_NAMES,
  Kn as CommandPaletteElement,
  yf as CommandPaletteEngine,
  Gd as DEFAULT_LABELS,
  Gf as LOGGING_CATEGORIES,
  Yi as MAX_RECENT_ENTRIES,
  Qi as PAGE_STEP,
  cf as UsageStore,
  Vf as disableLogging,
  Bf as enableLogging,
  st as frecency,
  Hf as resetLogging,
  Wf as setCategoryLevel,
  Uf as setLogLevel,
  Le as usageKey
};
