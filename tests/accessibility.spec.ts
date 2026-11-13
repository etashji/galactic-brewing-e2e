import { blockingViolations, describeViolations } from '../fixtures/accessibility';
import { test, expect } from '../fixtures/test';

/**
 * Desktop only (mobile-chrome ignores this file). Fails on any critical or
 * serious WCAG 2.1 A/AA violation except the known findings in test plan 4.6.
 */
test.describe('Accessibility', () => {
  test.describe.configure({ timeout: 60_000 });

  const expectNoBlockingViolations = async (page: Parameters<typeof blockingViolations>[0]) => {
    const violations = await blockingViolations(page, test.info());
    expect(violations, `axe violations:\n${describeViolations(violations)}`).toEqual([]);
  };

  test('home page has no critical or serious axe violations', async ({ page, homePage }) => {
    await homePage.goto();
    await expectNoBlockingViolations(page);
  });

  test('collection page has no critical or serious axe violations', async ({ page }) => {
    await page.goto('/collections/hoodies');
    await expectNoBlockingViolations(page);
  });

  test('product page has no critical or serious axe violations', async ({ page, catalog }) => {
    await catalog.inStockProduct('hoodies');
    await expectNoBlockingViolations(page);
  });

  test('search results page has no critical or serious axe violations', async ({ page, catalog, searchPage }) => {
    await searchPage.goto(await catalog.searchTerm('hoodies'));
    await expect(searchPage.resultCards.first()).toBeVisible();
    await expectNoBlockingViolations(page);
  });

  test('cart page with an item has no critical or serious axe violations', async ({
    page,
    catalog,
    productPage,
    cartPage,
  }) => {
    await catalog.inStockProduct('coffee-mugs-tumblers');
    await productPage.addToCart();
    await cartPage.goto();
    await expect(cartPage.rows).toHaveCount(1);
    await expectNoBlockingViolations(page);
  });
});
