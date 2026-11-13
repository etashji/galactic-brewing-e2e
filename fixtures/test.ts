import { test as base, expect } from '@playwright/test';
import { config } from '../config';
import { Header } from '../pages/components/header';
import { HomePage } from '../pages/home-page';
import { Catalog } from './catalog';
import { StorefrontGuard } from './storefront-guard';

interface Fixtures {
  guard: StorefrontGuard;
  catalog: Catalog;
  header: Header;
  homePage: HomePage;
}

/**
 * Every spec imports `test` and `expect` from here, never from
 * @playwright/test directly, so the storefront guard is always installed.
 */
export const test = base.extend<Fixtures>({
  guard: [
    async ({ context, baseURL }, use) => {
      const guard = new StorefrontGuard(baseURL ?? config.baseURL);
      await guard.install(context);
      await use(guard);
      guard.verify();
    },
    { auto: true },
  ],
  catalog: async ({ page }, use) => use(new Catalog(page)),
  header: async ({ page }, use) => use(new Header(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
});

export { expect };
