import { test, expect, DOC_PAGE, MOBILE, layerCount } from './fixtures';

// The navbar sheds by declared priority (fit engine) and folds the top nav into a "More" menu
// (theme navCollapse "menu"). The More menu opens as a pureCss.menus layer, placed by
// position.anchor (Floating UI).

test.describe('More menu', () => {
  test.use({ viewport: { width: 800, height: 800 } });

  const more = (page) => page.locator('.pc-navmenu__item--more > .pc-navmenu__link');
  const menu = (page) => page.locator('.pc-navmenu__more-menu');

  test('opens under the trigger as a layer; Esc closes it and focus returns', async ({ page }) => {
    await page.goto(DOC_PAGE);
    await expect(more(page)).toBeVisible();
    await more(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(more(page)).toHaveAttribute('aria-expanded', 'true');
    expect(await layerCount(page)).toBe(1);
    expect(await menu(page).locator('a').count()).toBeGreaterThan(0);

    const t = (await more(page).boundingBox())!;
    const m = (await menu(page).boundingBox())!;
    // Under the trigger, offset by --base-dropdown-offset (4px), give or take subpixels.
    expect(m.y - (t.y + t.height)).toBeGreaterThanOrEqual(0);
    expect(m.y - (t.y + t.height)).toBeLessThanOrEqual(8);

    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(more(page)).toBeFocused();
  });

  test('an outside click closes it', async ({ page }) => {
    await page.goto(DOC_PAGE);
    await more(page).click();
    await expect(menu(page)).toBeVisible();
    await page.mouse.click(400, 600);
    await expect(menu(page)).toBeHidden();
    expect(await layerCount(page)).toBe(0);
  });
});

test('fit sheds header links before the brand set as the bar narrows', async ({ page }) => {
  await page.goto(DOC_PAGE);
  const hidden = () => page.$$eval('.pc-fit-hidden', (els) => els.map((e) => e.className));
  await page.setViewportSize({ width: 1400, height: 900 });
  await expect.poll(hidden).toEqual([]);
  await page.setViewportSize({ width: 800, height: 900 });
  await expect.poll(async () => (await hidden()).some((c) => c.includes('kd-top-link'))).toBe(true);
});

test.describe('search relocation', () => {
  test.use(MOBILE);

  test('on mobile the header search hides and the sidebar twin shows', async ({ page }) => {
    await page.goto(DOC_PAGE);
    await expect(page.locator('.pc-navbar .pc-navbar-search').first()).toBeHidden();
    await page.locator('.pc-navbar__burger').first().tap();
    await expect(page.locator('.pc-sidebar__search--input').first()).toBeVisible();
  });
});
