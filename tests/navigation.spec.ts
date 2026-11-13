import { test, expect } from '../fixtures/test';
import { CONTENT_PATHS, ContentPage } from '../pages/content-page';

/**
 * Matches the URL path only. The store sometimes appends tracking parameters
 * (e.g. `?_su_rec=…` from its A/B testing app, seen on WebKit).
 */
const atPath = (path: string) => (url: URL) => url.pathname.replace(/(.)\/$/, '$1') === path;

test.describe('Navigation', () => {
  // Single page loads and assertions (test plan 6).
  test.describe.configure({ timeout: 15_000 });

  test('open Home from the header nav and see the hero heading', async ({ page, header }) => {
    await page.goto(CONTENT_PATHS.About);

    await header.navTo('Home');

    await expect(page).toHaveURL(atPath('/'));
    await expect(page.getByRole('heading', { name: 'Interstellar Coffee for Earthbound Humans' })).toBeVisible();
  });

  test('open Coffee from the header nav and see the blend list', async ({ page, header }) => {
    const coffee = new ContentPage(page);
    await page.goto('/');

    await header.navTo('Coffee');

    await expect(page).toHaveURL(atPath(CONTENT_PATHS.Coffee));
    await expect(coffee.heading('Coffee')).toBeVisible();
    expect((await coffee.listLinks()).length, 'blend cards on the Coffee page').toBeGreaterThan(0);
  });

  test('open Merch from the header nav and see the merch categories', async ({ page, header }) => {
    const merch = new ContentPage(page);
    await page.goto('/');

    await header.navTo('Merch');

    await expect(page).toHaveURL(atPath(CONTENT_PATHS.Merch));
    await expect(merch.heading('Merch')).toBeVisible();
    expect((await merch.listLinks()).length, 'category cards on the Merch page').toBeGreaterThan(0);
  });

  test('open About from the header nav and see the About Us heading', async ({ page, header }) => {
    await page.goto('/');

    await header.navTo('About');

    await expect(page).toHaveURL(atPath(CONTENT_PATHS.About));
    await expect(page.getByRole('heading', { name: 'About Us' })).toBeVisible();
  });

  test('open Contact from the header nav and see the contact form', async ({ page, header }) => {
    await page.goto('/');

    await header.navTo('Contact');

    await expect(page).toHaveURL(atPath(CONTENT_PATHS.Contact));
    await expect(page.getByRole('heading', { name: 'Contact', level: 1 })).toBeVisible();
    const main = page.getByRole('main');
    for (const field of ['Name', 'Email', 'Phone number', 'Comment']) {
      await expect(main.getByRole('textbox', { name: field }), `${field} field`).toBeVisible();
    }
    await expect(main.getByRole('button', { name: 'Send' })).toBeVisible();
  });

  test('open a blend collection from the Coffee page and see its products', async ({ page }) => {
    const coffee = new ContentPage(page);
    await coffee.goto('Coffee');
    const [blend] = await coffee.listLinks();

    await coffee.openLink(blend.path);

    await expect(page).toHaveURL(atPath(blend.path));
    await expect(page.locator('#product-grid > li').first()).toBeVisible();
  });

  test('open a merch category from the Merch page and see its products', async ({ page }) => {
    const merch = new ContentPage(page);
    await merch.goto('Merch');
    const [category] = await merch.listLinks();

    await merch.openLink(category.path);

    await expect(page).toHaveURL(atPath(category.path));
    await expect(page.locator('#product-grid > li').first()).toBeVisible();
  });

  test('return home by clicking the logo', async ({ page, header }) => {
    await page.goto(CONTENT_PATHS.About);

    await header.goHomeViaLogo();

    await expect(page).toHaveURL(atPath('/'));
  });

  test('open the privacy policy from the footer', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy policy' }).click();

    await expect(page).toHaveURL(atPath('/policies/privacy-policy'));
    await expect(page.getByRole('heading', { name: 'Privacy policy', level: 1 })).toBeVisible();
  });

  test('show a not-found page for an unknown URL', async ({ page }) => {
    const response = await page.goto(`/pages/no-such-page-${Date.now()}`);

    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  test(
    'open the mobile menu and navigate to Coffee',
    { tag: ['@mobile-only', '@safari'] },
    async ({ page, header }) => {
      const coffee = new ContentPage(page);
      await page.goto('/');
      expect(await header.isMobile(), 'Menu button should be visible on a mobile viewport').toBe(true);

      await header.navTo('Coffee');

      await expect(page).toHaveURL(atPath(CONTENT_PATHS.Coffee));
      await expect(coffee.heading('Coffee')).toBeVisible();
    },
  );
});
