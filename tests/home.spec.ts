import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/home-page';

test.describe('Home page', () => {
  test('loads successfully', async ({ page }) => {
    const home = new HomePage(page);

    const response = await home.goto();

    expect(response, 'navigation should return a response').not.toBeNull();
    expect(response!.ok(), `expected 2xx, got ${response!.status()}`).toBe(true);
    await expect(page).toHaveTitle(/galactic brewing/i);
    await expect(home.header).toBeVisible();
  });
});
