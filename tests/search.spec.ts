import { test, expect } from '../fixtures/test';

/** A collection whose first card title gives a distinctive, multi-result word. */
const TERM_SOURCE = 'hoodies';

test.describe('Search', () => {
  // Search and product page interactions (test plan 6).
  test.describe.configure({ timeout: 30_000 });

  test('search from the header and land on matching results', async ({ page, catalog, searchPage }) => {
    const term = await catalog.searchTerm(TERM_SOURCE);

    const input = await searchPage.typeInHeader(term);
    await input.press('Enter');

    await expect(page).toHaveURL((url) => url.pathname === '/search' && url.searchParams.get('q') === term);
    await expect(searchPage.heading).toBeVisible();
    expect(await searchPage.resultsCount(), `results for "${term}"`).toBeGreaterThan(0);
    const titles = await searchPage.results();
    expect(
      titles.some((t) => t.toLowerCase().includes(term.toLowerCase())),
      `some result title should contain "${term}"; got ${titles.join(' | ')}`,
    ).toBe(true);
  });

  test('show predictive product suggestions while typing', async ({ page, catalog, searchPage }) => {
    const term = await catalog.searchTerm(TERM_SOURCE);

    await searchPage.typeInHeader(term);

    await expect(searchPage.suggestions().first()).toBeVisible();
    const names = await searchPage.suggestions().allInnerTexts();
    expect(
      names.some((n) => n.toLowerCase().includes(term.toLowerCase())),
      `some suggestion should contain "${term}"; got ${names.join(' | ')}`,
    ).toBe(true);
    await expect(page).not.toHaveURL(/\/search/);
  });

  test('open a product from predictive suggestions', async ({ page, catalog, searchPage }) => {
    const term = await catalog.searchTerm(TERM_SOURCE);
    await searchPage.typeInHeader(term);
    const first = searchPage.suggestions().first();
    const name = (await first.innerText()).trim();

    await first.click();

    await expect(page).toHaveURL((url) => url.pathname.startsWith('/products/'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  });

  test('show a no-results message for a nonsense term', async ({ searchPage }) => {
    await searchPage.goto('qxzvwkjplmbr');

    await expect(searchPage.noResults).toBeVisible();
    await expect(searchPage.resultCards).toHaveCount(0);
  });

  test('sort results by price low to high', async ({ page, catalog, searchPage }) => {
    const term = await catalog.searchTerm(TERM_SOURCE);
    await searchPage.goto(term);
    expect(await searchPage.resultsCount(), 'need at least two results to check order').toBeGreaterThan(1);

    await searchPage.sortBy('Price, low to high');

    await expect(page).toHaveURL((url) => url.searchParams.get('sort_by') === 'price-ascending');
    // First results page only (24 per page). Poll: the grid re-renders after the URL changes.
    await expect
      .poll(async () => {
        const prices = await searchPage.resultPrices();
        return prices.length > 1 && prices.every((p, i) => i === 0 || prices[i - 1] <= p);
      }, { message: 'result prices should be in ascending order' })
      .toBe(true);
  });
});
