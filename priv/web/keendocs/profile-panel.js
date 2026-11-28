/**
 * keen-docs profile panel
 *
 * keen-docs' own `.kd-profile-panel` slide-in (header · Profile/Favorites tabs · footer), styled by
 * keendocs-components.css. Opening and closing go through the pure-css overlay stack
 * (`pureCss.overlay.open`), so the panel behaves like every other layer: Esc closes it, a press
 * outside the content (the scrim) closes it, the page behind is scroll-locked with the shared
 * ref-counted lock, Tab stays inside, and focus returns to the navbar button on close. keen-docs
 * only owns the `kd-profile-panel--open` class, done in `onClose` so it runs however the layer closes.
 *
 * The layer element is `.kd-profile-panel__content`, not `#profilePanel`: the scrim is a child of
 * `#profilePanel`, and it has to count as OUTSIDE for an outside press to close the panel.
 *
 * `kdToggleProfile()` / `kdCloseProfile()` stay global — the server-rendered markup calls them from
 * `onclick`. Needs pure-css.js loaded first; without it the class toggle still works (no Esc, no lock).
 */
(function () {
  'use strict';

  function panel() {
    return document.getElementById('profilePanel');
  }
  function content(p) {
    return p && p.querySelector('.kd-profile-panel__content');
  }
  function button() {
    return document.querySelector('.pc-navbar__profile-btn');
  }
  function overlay() {
    return window.pureCss && window.pureCss.overlay;
  }

  function isOpen() {
    var p = panel();
    return !!p && p.classList.contains('kd-profile-panel--open');
  }

  function open() {
    var p = panel();
    if (!p || isOpen()) return;
    p.classList.add('kd-profile-panel--open');
    var ov = overlay();
    if (!ov) return;
    var btn = button();
    ov.open(content(p), {
      modal: true, // lockScroll + trapFocus
      trigger: btn,
      inside: btn ? [btn] : [],
      onClose: function () {
        p.classList.remove('kd-profile-panel--open');
      }
    });
  }

  function close() {
    var p = panel();
    if (!p) return;
    var ov = overlay();
    // Closing the layer runs onClose, which drops the class.
    if (ov && ov.close(content(p))) return;
    p.classList.remove('kd-profile-panel--open');
  }

  window.kdToggleProfile = function () {
    if (isOpen()) close();
    else open();
  };
  window.kdCloseProfile = close;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    // Profile / Favorites tabs.
    var tabs = document.querySelectorAll('[data-profile-tab]');
    var panes = document.querySelectorAll('[data-profile-panel]');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var id = t.dataset.profileTab;
        tabs.forEach(function (x) {
          x.classList.toggle('kd-tabs__item--active', x.dataset.profileTab === id);
        });
        panes.forEach(function (x) {
          x.classList.toggle('kd-tabs__panel--active', x.dataset.profilePanel === id);
        });
      });
    });

    // Favorites (placeholder until per-user favorites are wired): a row navigates, its × hides it.
    document.querySelectorAll('.kd-profile-panel__favorite-item').forEach(function (i) {
      i.addEventListener('click', function (e) {
        if (e.target.closest('.kd-profile-panel__favorite-remove')) return;
        if (i.dataset.href) location.href = i.dataset.href;
      });
    });
    document.querySelectorAll('.kd-profile-panel__favorite-remove').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var li = b.closest('li');
        if (li) li.style.display = 'none';
      });
    });
  });
})();
