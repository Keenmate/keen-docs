import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config for the keen-docs e2e suite.
 *
 * Specs live in e2e/ and drive the real web harness (`make dev`, Bandit on :4000) over the seeded
 * content in the keen_docs DB — so Postgres must be up and seeded. They lock keen-docs' wiring on
 * top of the vendored @keenmate/pure-css runtime: script order, the burger → sidebarDrawer drawer,
 * the navbar fit / More menu, the search relocation, and the settings / profile panels as
 * pureCss.overlay layers. pure-css' own behaviour is covered by ../pure-css/e2e — don't re-test it.
 *
 * Commands (or the make targets):
 *   npm ci && npm run test:e2e:install   # one-time: deps + chromium   (make e2e-install)
 *   npm run test:e2e                     # headless                     (make e2e)
 *   npm run test:e2e:ui                  # Playwright Test UI           (make e2e-ui)
 *
 * E2E_CHANNEL=chrome uses the system Chrome instead of the downloaded chromium.
 * E2E_BASE_URL points the suite at an already-running server (no webServer is started then).
 */
const baseURL = process.env.E2E_BASE_URL || 'http://localhost:4000';
const channel = process.env.E2E_CHANNEL || undefined;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: process.env.CI ? 'github' : 'list',

  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 }, channel },
    },
  ],

  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'mix run --no-halt',
        url: 'http://localhost:4000/',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
