import { type Locator, type Page, type Response } from '@playwright/test';
import { Header } from './components/header';

export type SearchSort = 'Relevance' | 'Price, low to high' | 'Price, high to low';

/**
 * Search results page (`/search?q=`) and the header's predictive search.
 * Results use a different grid structure than collections: `#product-grid`
 * is a <div> wrapping a <ul>, and some list items are not product cards, so
 * results are found through their card links.
 */
export class SearchPage {
  readonly heading: Locator;
  readonly resultCards: Locator;
  readonly noResults: Locator;
  readonly sort: Locator;
  readonly suggestionList: Locator;

  constructor(
    private readonly page: Page,
    private readonly header: Header,
  ) {
    this.heading = page.getByRole('heading', { name: 'Search results' });
    this.resultCards = page.locator('#product-grid li').filter({ has: page.locator('a[id^="CardLink-"]') });
    this.noResults = page.getByRole('status').filter({ hasText: 'No results found' });
    this.sort = page.getByRole('combobox', { name: /Sort by/ });
    this.suggestionList = page.getByRole('listbox');
  }

  async goto(term: string): Promise<Response | null> {
    return this.page.goto(`/search?q=${encodeURIComponent(term)}`);
  }

  /** Types into the header search one key at a time, as a shopper would. */
  async typeInHeader(term: string): Promise<Locator> {
    const input = await this.header.openSearch();
    await input.pressSequentially(term, { delay: 50 });
    return input;
  }

  /** Product options in the predictive search listbox. */
  suggestions(): Locator {
    return this.suggestionList.getByRole('group', { name: 'Products' }).getByRole('option');
  }

  /** Titles of the result cards on the current page, in order. */
  async results(): Promise<string[]> {
    const links = this.page.locator('#product-grid a[id^="CardLink-"]');
    return (await links.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
  }

  /** The number in the results heading ("32 results"). */
  async resultsCount(): Promise<number> {
    const text = await this.page.getByRole('status').getByRole('heading').first().innerText();
    const match = text.match(/(\d+)\s+results?/);
    if (!match) throw new Error(`Unexpected results heading: "${text}"`);
    return Number(match[1]);
  }

  /**
   * Desktop has an inline Sort by select. On mobile it is hidden and sorting
   * lives in the "Filter and sort" drawer (`#SortBy-mobile`, then Apply).
   */
  async sortBy(option: SearchSort): Promise<void> {
    if (await this.sort.isVisible()) {
      await this.sort.selectOption({ label: option });
      return;
    }
    await this.page.locator('summary.mobile-facets__open-wrapper').filter({ visible: true }).click();
    await this.page.locator('#SortBy-mobile').selectOption({ label: option });
    await this.page.getByRole('button', { name: 'Apply' }).filter({ visible: true }).click();
  }

  /**
   * Prices of the result cards, in order. Reads the visible price text and
   * takes the last amount, so a sale price wins over the struck-through one.
   */
  async resultPrices(): Promise<number[]> {
    const texts = await this.resultCards.locator('.price').allInnerTexts();
    return texts.map((text) => {
      const amounts = [...text.matchAll(/\$([\d,]+\.\d{2})/g)].map((m) => Number(m[1].replace(/,/g, '')));
      if (amounts.length === 0) throw new Error(`No price in card text: "${text}"`);
      return amounts[amounts.length - 1];
    });
  }
}
