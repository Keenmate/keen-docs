import { test as base, expect, Page } from '@playwright/test';

/** A seeded docs page with the full shell: sidebar, version control, fit-managed navbar. */
export const DOC_PAGE = '/web-multiselect';

/** Phone-sized touch viewport (below the 768px mobile line). */
export const MOBILE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

/**
 * `test` with an automatic guard: every test fails if the page threw, logged a console error, or
 * got a 4xx/5xx for a script or stylesheet. Favicon misses are ignored.
 */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error' && !/favicon/i.test(m.location().url || '')) errors.push(`console: ${m.text()}`);
      });
      page.on('response', (r) => {
        const t = r.request().resourceType();
        if (r.status() >= 400 && (t === 'script' || t === 'stylesheet')) errors.push(`${r.status()} ${r.url()}`);
      });
      await use(errors);
      expect(errors, 'page errors / failed assets').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Scroll lock state shared by pure-css and the web components. */
export const isScrollLocked = (page: Page) => page.evaluate(() => (window as any).pureCss.overlay.isScrollLocked());

/** Number of open pureCss.overlay layers. */
export const layerCount = (page: Page) => page.evaluate(() => (window as any).pureCss.overlay.count());
