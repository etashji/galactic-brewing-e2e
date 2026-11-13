import { test, expect } from '../fixtures/test';

test.describe('Home page', () => {
  test('loads successfully', async ({ page, homePage, header, guard }) => {
    test.setTimeout(15_000);

    const response = await homePage.goto();

    expect(response, 'navigation should return a response').not.toBeNull();
    expect(response!.ok(), `expected 2xx, got ${response!.status()}`).toBe(true);
    await expect(page).toHaveTitle(/galactic brewing/i);
    await expect(header.root).toBeVisible();

    // Guard health check, once per run: the analytics list still recognises the
    // store's analytics (test plan 7.1). Unknown third-party hosts fail every
    // test through the guard itself.
    await expect
      .poll(() => guard.analyticsBlocked, { message: 'analytics requests should be blocked', timeout: 8_000 })
      .toBeGreaterThan(0);
  });
});
