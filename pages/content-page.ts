import { type Locator, type Page, type Response } from '@playwright/test';

/** Content pages and their paths. "Merch" lives at a misleading handle. */
export const CONTENT_PATHS = {
  Coffee: '/pages/galactic-brewing-coffee',
  Merch: '/pages/karthidron-roast',
  About: '/pages/about',
  Contact: '/pages/contact',
} as const;

export type ContentPageName = keyof typeof CONTENT_PATHS;

/**
 * Coffee, Merch, About and Contact. Coffee and Merch list collection cards
 * (blends and merch categories); About and Contact have no cards.
 */
export class ContentPage {
  readonly main: Locator;
  readonly cards: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole('main');
    this.cards = this.main.getByRole('listitem');
  }

  async goto(name: ContentPageName): Promise<Response | null> {
    return this.page.goto(CONTENT_PATHS[name]);
  }

  heading(name: string): Locator {
    return this.main.getByRole('heading', { name, exact: true });
  }

  /** Collection cards in page order: visible text and the path the card links to. */
  async listLinks(): Promise<{ name: string; path: string }[]> {
    await this.cards.first().waitFor();
    const links: { name: string; path: string }[] = [];
    for (const card of await this.cards.all()) {
      const link = card.getByRole('link').first();
      const name = (await card.innerText()).replace(/\s+/g, ' ').trim();
      const href = await link.getAttribute('href');
      if (name && href) links.push({ name, path: new URL(href, 'https://x').pathname });
    }
    return links;
  }

  /** Clicks the card link that points to `path` (as returned by listLinks). */
  async openLink(path: string): Promise<void> {
    // Each card renders its heading link twice; only one copy is visible.
    await this.cards.locator(`a[href$="${path}"]`).filter({ visible: true }).first().click();
  }
}
