import { test as base, expect } from '@playwright/test';
import { config } from '../config';
import { CartPage } from '../pages/cart-page';
import { Header } from '../pages/components/header';
import { HomePage } from '../pages/home-page';
import { ProductPage } from '../pages/product-page';
import { SearchPage } from '../pages/search-page';
import { Catalog } from './catalog';
import { StorefrontGuard } from './storefront-guard';

export interface Fixtures {
  guard: StorefrontGuard;
  catalog: Catalog;
  header: Header;
  homePage: HomePage;
  searchPage: SearchPage;
  productPage: ProductPage;
  cartPage: CartPage;
}

/**
 * Every spec imports `test` and `expect` from here, never from
 * @playwright/test directly, so the storefront guard is always installed.
 */
export const test = base.extend<Fixtures>({
  guard: [
    async ({ context, baseURL }, use, testInfo) => {
      const guard = new StorefrontGuard(baseURL ?? config.baseURL);
      await guard.install(context);
      await use(guard);
      if (guard.unknownHosts.size > 0) {
        testInfo.annotations.push({
          type: 'unknown third-party hosts (aborted)',
          description: [...guard.unknownHosts].join(', '),
        });
      }
      guard.verify();
    },
    { auto: true },
  ],
  catalog: async ({ page }, use) => use(new Catalog(page)),
  header: async ({ page }, use) => use(new Header(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
  searchPage: async ({ page, header }, use) => use(new SearchPage(page, header)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
});

export { expect };

/**
 * For `expect(page).toHaveURL(...)`: matches the URL path only, ignoring a
 * trailing slash. The store appends tracking parameters (`?_su_rec=…` from its
 * A/B testing app; `_pos`, `_psq` on search suggestions).
 */
export const atPath = (path: string) => (url: URL) => url.pathname.replace(/(.)\/$/, '$1') === path;
