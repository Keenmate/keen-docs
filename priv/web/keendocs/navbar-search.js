/**
 * keen-docs — header search ⇄ sidebar search swap.
 *
 * The navbar search (`.kd-search`) is declared to fit.js as a MANAGED relocate slot:
 *
 *   data-pc-fit="relocate" data-pc-fit-target="sidebar" data-pc-fit-managed
 *
 * `managed` is the hands-off contract (see vendor/pure-css/fit.js): fit still MEASURES the real
 * header row and DECIDES when the search must yield — and still hides the bar copy — but performs
 * no DOM move. It announces the flip with a bubbling, cancelable `pc:fit-relocate` carrying
 * detail.action = 'out' | 'in', once per transition, and placement is ours.
 *
 * We use that to swap components rather than move a node. Each location gets the pure-css
 * component built for it — `.pc-navbar-search` in the bar, `.pc-sidebar__search--input` in the
 * sidebar — instead of dragging the navbar's chrome (and its `/` shortcut hint, meaningless once
 * it leaves the bar) somewhere it doesn't belong. Both are plain GET forms to /search, so the
 * swap is presentational: with JS off the header one simply stays put and submits.
 *
 * Loaded after fit.js but before its DOMContentLoaded auto-init, so no first flip is missed.
 */
(function () {
  'use strict';

  function field(form) {
    return form && form.querySelector('input[name="q"]');
  }

  document.addEventListener('pc:fit-relocate', function (ev) {
    var bar = ev.target;
    if (!bar || !bar.classList || !bar.classList.contains('kd-search')) return;

    var aside = document.querySelector('.kd-sidebar-search');
    if (!aside) return;

    var out = !!(ev.detail && ev.detail.action === 'out');
    aside.hidden = !out;

    // Carry a half-typed query across the swap — a resize mid-search must not eat it.
    var from = field(out ? bar : aside);
    var to = field(out ? aside : bar);
    if (from && to) to.value = from.value;
  });
})();
