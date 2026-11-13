import { test, expect } from '../fixtures/test';

test.describe('Home page', () => {
  test('loads successfully', async ({ page, homePage, header }) => {
    test.setTimeout(15_000);

    const response = await homePage.goto();

    expect(response, 'navigation should return a response').not.toBeNull();
    expect(response!.ok(), `expected 2xx, got ${response!.status()}`).toBe(true);
    await expect(page).toHaveTitle(/galactic brewing/i);
    await expect(header.root).toBeVisible();
  });
});
