import { type Page } from '@playwright/test';
import { ProductPage } from '../pages/product-page';

/**
 * Finds products by reading the live pages (test plan 7.2). Never calls the
 * store's JSON endpoints (/products.json, /products/*.js, /cart/*.js): they
 * are rate-limited for automated clients.
 */

export interface CatalogProduct {
  handle: string;
  title: string;
  path: string;
}

export class Catalog {
  constructor(private readonly page: Page) {}

  /** Product paths on a collection's first page, in display order. */
  async productPaths(collection: string): Promise<string[]> {
    await this.page.goto(`/collections/${collection}`);
    const links = this.page.locator('#product-grid > li a[id^="CardLink-"]');
    await links.first().waitFor();
    const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('href') ?? ''));
    return [...new Set(hrefs.filter(Boolean).map((href) => new URL(href, 'https://x').pathname))];
  }

  /**
   * A search term taken from the live catalog: the longest word (4+ letters)
   * in the title of the first card on the collection page that is not marked
   * sold out. Deterministic for a given catalog.
   */
  async searchTerm(collection: string): Promise<string> {
    await this.page.goto(`/collections/${collection}`);
    const card = this.page
      .locator('#product-grid > li')
      .filter({ hasNotText: 'Sold out' })
      .first();
    const title = await card.locator('a[id^="CardLink-"]').innerText();
    const words = title.match(/[A-Za-z]{4,}/g) ?? [];
    if (words.length === 0) throw new Error(`No usable search word in card title "${title}"`);
    return words.reduce((a, b) => (b.length > a.length ? b : a));
  }

  /**
   * The first product card in the collection whose product page has an enabled
   * Add to cart button. Leaves the page on that product. Deterministic, so a
   * failure replays the same way.
   */
  async inStockProduct(collection: string, maxCandidates = 5): Promise<CatalogProduct> {
    const paths = (await this.productPaths(collection)).slice(0, maxCandidates);
    for (const path of paths) {
      await this.page.goto(path);
      // The submit button exists whatever its state ("Add to cart", "Sold out",
      // "Unavailable"). Wait for it once, then read its state without waiting, so
      // a sold-out candidate costs one page load, not an action timeout.
      const submit = this.page.getByRole('main').locator('[id^="ProductSubmitButton-"]').first();
      await submit.waitFor({ state: 'attached' });
      // textContent, not innerText: unaffected by CSS text-transform.
      const label = ((await submit.textContent()) ?? '').replace(/\s+/g, ' ').trim();
      if ((await submit.isEnabled()) && label === 'Add to cart') {
        const title = (await this.page.getByRole('heading', { level: 1 }).innerText()).trim();
        return { handle: path.split('/').pop()!, title, path };
      }
    }
    throw new Error(
      `No in-stock product among the first ${paths.length} cards of /collections/${collection}: ${paths.join(', ')}`,
    );
  }

  /**
   * On the current product page, selects a combination that does not exist and
   * returns it. Tries sizes from largest down; after each size, any color the
   * theme marks `disabled` is a missing combination. Fails, rather than
   * skipping, when the product has none.
   */
  async selectMissingCombination(
    product: ProductPage,
    rowGroup = 'Size',
    columnGroup = 'Color',
  ): Promise<{ [group: string]: string }> {
    const rows = (await product.optionValues(rowGroup)).map((o) => o.value).reverse();
    for (const row of rows) {
      await product.selectOption(rowGroup, row);
      const [missing] = await product.unavailableOptions(columnGroup);
      if (missing) {
        await product.selectOption(columnGroup, missing);
        return { [rowGroup]: row, [columnGroup]: missing };
      }
    }
    throw new Error(
      `"${await product.titleText()}" has no missing ${rowGroup} × ${columnGroup} combination; pick a product with gaps`,
    );
  }
}
