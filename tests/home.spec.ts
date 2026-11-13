import { test, expect } from '../fixtures/test';

test.describe('Home page', () => {
  test('loads successfully', async ({ page, homePage, header, guard }) => {
    test.setTimeout(15_000);

    const response = await homePage.goto();

    expect(response, 'navigation should return a response').not.toBeNull();
    expect(response!.ok(), `expected 2xx, got ${response!.status()}`).toBe(true);
    await expect(page).toHaveTitle(/galactic brewing/i);
    await expect(header.root).toBeVisible();

    // Guard health check, once per run rather than in every test: analytics is
    // still recognised, and no unknown third-party host appeared (test plan 7.1).
    await page.waitForLoadState('load');
    await expect.poll(() => guard.analyticsBlocked, { message: 'analytics requests should be blocked' }).toBeGreaterThan(0);
    expect(
      [...guard.unknownHosts],
      'third-party hosts not on the guard allowlist (aborted); review and add to the allowlist or analytics list',
    ).toEqual([]);
  });
});
