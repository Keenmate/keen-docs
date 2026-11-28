import { test, expect, DOC_PAGE } from './fixtures';

// The vendored pure-css runtime is loaded, in pure-css' documented order, before keen-docs' own
// scripts — see .claude/rules/frontend-runtime.md "Script order matters".
test('pure-css scripts load in order, before keen-docs scripts', async ({ page }) => {
  await page.goto(DOC_PAGE);
  const srcs = await page.$$eval('body script[src]', (els) => els.map((e) => new URL((e as HTMLScriptElement).src).pathname));
  const pc = srcs.filter((s) => s.startsWith('/vendor/pure-css/'));
  expect(pc).toEqual([
    '/vendor/pure-css/floating-ui.min.js',
    '/vendor/pure-css/pure-css.js',
    '/vendor/pure-css/position.js',
    '/vendor/pure-css/fit.js',
    '/vendor/pure-css/navbar-dropdown.js',
    '/vendor/pure-css/sidebar-resize.js',
    '/vendor/pure-css/sidebar-drawer.js',
  ]);
  const lastPc = srcs.lastIndexOf(pc[pc.length - 1]);
  for (const own of ['/keendocs/settings-panel.js', '/keendocs/profile-panel.js', '/keendocs/navbar-search.js']) {
    expect(srcs.indexOf(own), own).toBeGreaterThan(lastPc);
  }
});

test('window.pureCss runtime is installed with the rc05 modules', async ({ page }) => {
  await page.goto(DOC_PAGE);
  const rt = await page.evaluate(() => {
    const pc = (window as any).pureCss;
    return {
      floatingUI: !!(window as any).FloatingUIDOM,
      anchor: typeof pc?.position?.anchor,
      overlayOpen: typeof pc?.overlay?.open,
      menusOpen: typeof pc?.menus?.open,
      drawer: typeof pc?.components?.sidebarDrawer?.toggle,
      resize: !!pc?.components?.sidebarResize,
      breakpoint: pc?.viewport?.breakpoint,
      mobileBreakpoint: pc?.config?.mobileBreakpoint,
    };
  });
  expect(rt).toEqual({
    floatingUI: true,
    anchor: 'function',
    overlayOpen: 'function',
    menusOpen: 'function',
    drawer: 'function',
    resize: true,
    breakpoint: 'desktop',
    mobileBreakpoint: 768,
  });
});
