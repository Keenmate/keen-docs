import { test, expect, DOC_PAGE, MOBILE, isScrollLocked } from './fixtures';

// The burger drives pure-css' sidebarDrawer (an overlay layer). These lock keen-docs' wiring:
// markup classes the drawer looks for (.pc-layout__sidebar, .pc-navbar__burger) and
// onclick → kdToggleSidebar() → sidebarDrawer.toggle().

test('desktop: burger hidden, sidebar docked', async ({ page }) => {
  await page.goto(DOC_PAGE);
  await expect(page.locator('.pc-navbar__burger').first()).toBeHidden();
  await expect(page.locator('.pc-layout__sidebar').first()).toBeVisible();
});

test.describe('mobile drawer', () => {
  test.use(MOBILE);

  test.beforeEach(async ({ page }) => {
    await page.goto(DOC_PAGE);
    await expect(page.locator('.pc-navbar__burger').first()).toBeVisible();
  });

  const body = (page) => page.locator('body');
  const burger = (page) => page.locator('.pc-navbar__burger').first();

  test('burger opens it as a scroll-locked layer', async ({ page }) => {
    await burger(page).tap();
    await expect(body(page)).toHaveClass(/\bsidebar-visible\b/);
    await expect(burger(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(burger(page)).toHaveClass(/\bactive\b/);
    expect(await isScrollLocked(page)).toBe(true);
    await expect(page.locator('.pc-layout__sidebar').first()).toBeInViewport();
  });

  test('Esc closes it, releases the lock and returns focus to the burger', async ({ page }) => {
    await burger(page).tap();
    await expect(body(page)).toHaveClass(/\bsidebar-visible\b/);
    await page.keyboard.press('Escape');
    await expect(body(page)).not.toHaveClass(/\bsidebar-visible\b/);
    await expect(burger(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await isScrollLocked(page)).toBe(false);
    await expect(burger(page)).toBeFocused();
  });

  test('a tap on the scrim closes it', async ({ page }) => {
    await burger(page).tap();
    await expect(body(page)).toHaveClass(/\bsidebar-visible\b/);
    const vp = page.viewportSize()!;
    await page.touchscreen.tap(vp.width - 8, vp.height / 2);
    await expect(body(page)).not.toHaveClass(/\bsidebar-visible\b/);
    expect(await isScrollLocked(page)).toBe(false);
  });

  test('the burger toggles it closed again', async ({ page }) => {
    await burger(page).tap();
    await expect(body(page)).toHaveClass(/\bsidebar-visible\b/);
    await burger(page).tap();
    await expect(body(page)).not.toHaveClass(/\bsidebar-visible\b/);
  });

  test('widening past the mobile line closes it', async ({ page }) => {
    await burger(page).tap();
    await expect(body(page)).toHaveClass(/\bsidebar-visible\b/);
    await page.setViewportSize({ width: 1200, height: 844 });
    await expect(body(page)).not.toHaveClass(/\bsidebar-visible\b/);
    expect(await isScrollLocked(page)).toBe(false);
  });

  test('the settings gear tab is hidden while the drawer is open', async ({ page }) => {
    const gear = page.locator('#kdSettingsToggle');
    await expect(gear).toBeVisible();
    await burger(page).tap();
    await expect(gear).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(gear).toBeVisible();
  });
});
