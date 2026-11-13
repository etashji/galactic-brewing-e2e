import { test, expect, type Fixtures } from '../fixtures/test';
import { formatCents, parseCents } from '../pages/money';

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Single-variant products. */
const SIMPLE_COLLECTION = 'coffee-mugs-tumblers';
/** Products with Size and Color, for variant details on the cart line. */
const VARIANT_COLLECTION = 'hoodies';

interface AddedItem {
  title: string;
  unitCents: number;
  options: Record<string, string>;
}

/**
 * Adds the first in-stock product of a collection through the product page UI
 * (test plan 5: no /cart/add.js) and returns what the cart should show for it.
 */
async function addFromCollection(
  { catalog, productPage }: Pick<Fixtures, 'catalog' | 'productPage'>,
  collection: string,
  optionGroups: string[] = [],
): Promise<AddedItem> {
  const product = await catalog.inStockProduct(collection);
  const options: Record<string, string> = {};
  for (const group of optionGroups) {
    const checked = (await productPage.optionValues(group)).find((o) => o.checked);
    if (!checked) throw new Error(`No ${group} selected on ${product.path}`);
    options[group] = checked.value;
  }
  const unitCents = parseCents(await productPage.priceStatus.innerText());
  await productPage.addToCart();
  await productPage.closeConfirmation();
  return { title: product.title, unitCents, options };
}

test.describe('Cart', () => {
  // Cart flows: add through the UI, then edit on /cart (test plan 6).
  test.describe.configure({ timeout: 45_000 });

  test('show an empty-cart message when nothing has been added', async ({ cartPage }) => {
    await cartPage.goto();

    await expect(cartPage.emptyMessage).toBeVisible();
    await expect(cartPage.rows).toHaveCount(0);
  });

  test('list added items with their variant details and line totals', async ({
    catalog,
    productPage,
    cartPage,
  }) => {
    const hoodie = await addFromCollection({ catalog, productPage }, VARIANT_COLLECTION, ['Size', 'Color']);
    const mug = await addFromCollection({ catalog, productPage }, SIMPLE_COLLECTION);

    await cartPage.goto();

    await expect(cartPage.rows).toHaveCount(2);
    expect((await cartPage.lines()).sort()).toEqual([hoodie.title, mug.title].sort());
    const hoodieRow = cartPage.lineByName(hoodie.title);
    for (const [group, value] of Object.entries(hoodie.options)) {
      await expect(hoodieRow, `${group} on the cart line`).toContainText(new RegExp(`${group}:\\s*${escapeRegExp(value)}`));
    }
    expect(formatCents(await cartPage.lineTotalCents(hoodie.title))).toBe(formatCents(hoodie.unitCents));
    expect(formatCents(await cartPage.lineTotalCents(mug.title))).toBe(formatCents(mug.unitCents));
    expect(formatCents(await cartPage.estimatedTotalCents())).toBe(formatCents(hoodie.unitCents + mug.unitCents));
  });

  test(
    'update a line quantity and recalculate the estimated total',
    { tag: '@safari' },
    async ({ catalog, productPage, cartPage }) => {
      const mug = await addFromCollection({ catalog, productPage }, SIMPLE_COLLECTION);
      await cartPage.goto();
      await expect(cartPage.rows).toHaveCount(1);

      await cartPage.setLineQuantity(mug.title, 3);

      await expect(cartPage.estimatedTotalValue).toContainText(formatCents(mug.unitCents * 3));
      expect(formatCents(await cartPage.lineTotalCents(mug.title))).toBe(formatCents(mug.unitCents * 3));
    },
  );

  test('remove a line and keep the remaining lines', async ({ catalog, productPage, cartPage }) => {
    const hoodie = await addFromCollection({ catalog, productPage }, VARIANT_COLLECTION);
    const mug = await addFromCollection({ catalog, productPage }, SIMPLE_COLLECTION);
    await cartPage.goto();
    await expect(cartPage.rows).toHaveCount(2);

    await cartPage.removeLine(mug.title);

    await expect(cartPage.rows).toHaveCount(1);
    expect(await cartPage.lines()).toEqual([hoodie.title]);
    await expect(cartPage.estimatedTotalValue).toContainText(formatCents(hoodie.unitCents));
  });

  test('show the empty-cart message after removing the last item', async ({
    catalog,
    productPage,
    cartPage,
    header,
  }) => {
    const mug = await addFromCollection({ catalog, productPage }, SIMPLE_COLLECTION);
    await cartPage.goto();
    await expect(cartPage.rows).toHaveCount(1);

    await cartPage.removeLine(mug.title);

    await expect(cartPage.emptyMessage).toBeVisible();
    await expect.poll(() => header.cartCount()).toBe(0);
  });

  test('start checkout and stop before the checkout page loads', async ({
    catalog,
    productPage,
    cartPage,
    guard,
  }) => {
    await addFromCollection({ catalog, productPage }, SIMPLE_COLLECTION);
    await cartPage.goto();
    guard.expect('checkout');

    await cartPage.checkOut();

    // The guard aborts the POST /cart with `checkout=`, so Shopify never creates a
    // checkout. The aborted navigation leaves Chromium on its own error page, so
    // assert on the recorded attempt, not the URL (test plan 7.3).
    await expect.poll(() => guard.attemptsOf('checkout').length).toBe(1);
    const [attempt] = guard.attemptsOf('checkout');
    expect(attempt.method).toBe('POST');
    expect(new URL(attempt.url).pathname).toBe('/cart');
  });
});
