import { defineConfig, devices } from '@playwright/test';
import { config } from './config';

/**
 * Tests run against a live store, so keep the load light:
 * one worker locally and in CI, and retries only in CI.
 * Desktop and mobile run as separate CI jobs hours apart (test plan 4.7, 10).
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // A failure that hits every test (throttling, a new tracker) would otherwise be
  // retried across the whole suite, tripling traffic. Stop the run early instead.
  maxFailures: process.env.CI ? 5 : undefined,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list'], ['html']],
  expect: { timeout: config.expectTimeout },
  use: {
    baseURL: config.baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    // Requests from service workers bypass context.route(), and with it the
    // storefront guard, so service workers are not allowed to register.
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
      grepInvert: /@mobile-only/,
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      testIgnore: /accessibility\.spec\.ts/,
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 13'] },
      grep: /@safari/,
    },
  ],
});
