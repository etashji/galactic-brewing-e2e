import { test, expect } from '../fixtures/test';

/** Single-variant products (no option pickers). */
const SIMPLE_COLLECTION = 'coffee-mugs-tumblers';
/** Products with Size × Color pickers; every hoodie has missing combinations (test plan 7.2). */
const VARIANT_COLLECTION = 'hoodies';

const variantParam = (url: URL) => url.searchParams.get('variant');

test.describe('Product page', () => {
  // Search and product page interactions (test plan 6).
  test.describe.configure({ timeout: 30_000 });

  test('show title, price and an enabled Add to cart button for an in-stock product', async ({
    catalog,
    productPage,
  }) => {
    const product = await catalog.inStockProduct(SIMPLE_COLLECTION);

    await expect(productPage.title).toHaveText(product.title);
    await expect(productPage.priceStatus).toContainText(/\$\d+\.\d{2}/);
    await expect(productPage.addToCartButton).toBeEnabled();
  });

  test(
    'switch size and color and update the selected variant in the URL',
    { tag: '@safari' },
    async ({ page, catalog, productPage }) => {
      await catalog.inStockProduct(VARIANT_COLLECTION);
      const initialId = await productPage.selectedVariantId();
      const sizes = await productPage.optionValues('Size');
      const newSize = sizes.find((s) => !s.checked);
      if (!newSize) throw new Error('Product has only one size; cannot switch');

      await productPage.selectOption('Size', newSize.value);
      // Pick a color that exists with the new size, preferring a different one.
      const colors = await productPage.optionValues('Color');
      const available = colors.filter((c) => !c.unavailable);
      const newColor = available.find((c) => !c.checked) ?? available[0];
      if (!newColor) throw new Error(`No color exists with size ${newSize.value}`);
      await productPage.selectOption('Color', newColor.value);

      await expect(page).toHaveURL((url) => !!variantParam(url) && variantParam(url) !== initialId);
      const urlId = variantParam(new URL(page.url()));
      expect(await productPage.selectedVariantId(), 'form variant id should match ?variant=').toBe(urlId);
      await expect(productPage.addToCartButton).toBeEnabled();
    },
  );

  test('show Sold out and disable Add to cart for a combination that does not exist', async ({
    catalog,
    productPage,
  }) => {
    await catalog.inStockProduct(VARIANT_COLLECTION);

    const combination = await catalog.selectMissingCombination(productPage);

    await expect(productPage.unavailableButton, `button for ${JSON.stringify(combination)}`).toBeDisabled();
    await expect(productPage.addToCartButton).toHaveCount(0);
    await expect(productPage.priceStatus).toContainText('Sold out');
  });

  test(
    'increase and decrease quantity without going below 1',
    { tag: '@safari' },
    async ({ catalog, productPage }) => {
      await catalog.inStockProduct(SIMPLE_COLLECTION);
      await expect(productPage.quantity).toHaveValue('1');

      await productPage.increaseQuantity();
      await expect(productPage.quantity).toHaveValue('2');

      await productPage.decreaseQuantity();
      await expect(productPage.quantity).toHaveValue('1');

      // Minus is styled disabled at 1 but still clickable; the value must stay 1.
      await productPage.decreaseQuantity();
      await expect(productPage.quantity).toHaveValue('1');
    },
  );

  test(
    'add a product to the cart and see the confirmation dialog',
    { tag: '@safari' },
    async ({ catalog, productPage, header }) => {
      const product = await catalog.inStockProduct(SIMPLE_COLLECTION);
      expect(await header.cartCount()).toBe(0);

      const dialog = await productPage.addToCart();

      await expect(dialog.getByRole('heading', { level: 3 })).toHaveText(product.title);
      await expect.poll(() => header.cartCount()).toBe(1);
      await productPage.closeConfirmation();
    },
  );
});
