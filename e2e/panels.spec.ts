import { test, expect, DOC_PAGE, isScrollLocked, layerCount } from './fixtures';

// keen-docs' own settings and profile panels open as pureCss.overlay layers: Esc, outside press,
// aria-expanded and focus return come from the stack. Settings is non-modal (no scroll lock — the
// reader watches the page restyle); profile is modal (scroll lock + focus trap).

test.describe('settings panel', () => {
  const panel = (page) => page.locator('#kdSettingsPanel');
  const gear = (page) => page.locator('#kdSettingsToggle');
  const OPEN = /\bkd-settings-panel--open\b/;

  test.beforeEach(async ({ page }) => {
    await page.goto(DOC_PAGE);
    await gear(page).click();
    await expect(panel(page)).toHaveClass(OPEN);
  });

  test('opens as a non-modal layer', async ({ page }) => {
    await expect(gear(page)).toHaveAttribute('aria-expanded', 'true');
    expect(await layerCount(page)).toBe(1);
    expect(await isScrollLocked(page)).toBe(false);
  });

  test('Esc closes it and focus returns to the gear', async ({ page }) => {
    await page.keyboard.press('Escape');
    await expect(panel(page)).not.toHaveClass(OPEN);
    await expect(gear(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(gear(page)).toBeFocused();
  });

  test('an outside click closes it', async ({ page }) => {
    await page.mouse.click(300, 600);
    await expect(panel(page)).not.toHaveClass(OPEN);
    expect(await layerCount(page)).toBe(0);
  });

  test('the gear toggles it closed', async ({ page }) => {
    await gear(page).click();
    await expect(panel(page)).not.toHaveClass(OPEN);
    expect(await layerCount(page)).toBe(0);
  });

  test('changing a control keeps it open', async ({ page }) => {
    await page.locator('#kdFontSizeSelector').selectOption('large');
    await expect(panel(page)).toHaveClass(OPEN);
    await page.locator('#kdFontSizeSelector').selectOption('default');
  });
});

test.describe('profile panel', () => {
  const panel = (page) => page.locator('#profilePanel');
  const btn = (page) => page.locator('.pc-navbar__profile-btn');
  const OPEN = /\bkd-profile-panel--open\b/;

  test.beforeEach(async ({ page }) => {
    await page.goto(DOC_PAGE);
    await btn(page).click();
    await expect(panel(page)).toHaveClass(OPEN);
  });

  test('opens as a modal layer: scroll lock, aria-expanded, focus moves in', async ({ page }) => {
    await expect(btn(page)).toHaveAttribute('aria-expanded', 'true');
    expect(await isScrollLocked(page)).toBe(true);
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('.kd-profile-panel__content'))).toBe(true);
  });

  test('Esc closes it, releases the lock and returns focus', async ({ page }) => {
    await page.keyboard.press('Escape');
    await expect(panel(page)).not.toHaveClass(OPEN);
    expect(await isScrollLocked(page)).toBe(false);
    await expect(btn(page)).toBeFocused();
  });

  test('a click on the scrim closes it', async ({ page }) => {
    await page.mouse.click(100, 500);
    await expect(panel(page)).not.toHaveClass(OPEN);
    expect(await isScrollLocked(page)).toBe(false);
  });

  test('the close button closes it', async ({ page }) => {
    await page.locator('.kd-profile-panel__close').click();
    await expect(panel(page)).not.toHaveClass(OPEN);
    expect(await layerCount(page)).toBe(0);
  });

  test('Tab stays inside the panel', async ({ page }) => {
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.kd-profile-panel__content'))).toBe(true);
  });

  test('tabs switch between Profile and Favorites', async ({ page }) => {
    await page.locator('[data-profile-tab="favorites"]').click();
    await expect(page.locator('[data-profile-panel="favorites"]')).toHaveClass(/kd-tabs__panel--active/);
    await expect(page.locator('[data-profile-panel="profile"]')).not.toHaveClass(/kd-tabs__panel--active/);
  });

  test('the settings gear tab is hidden while it is open', async ({ page }) => {
    await expect(page.locator('#kdSettingsToggle')).toBeHidden();
  });
});
