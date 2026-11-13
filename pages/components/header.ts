import { type Locator, type Page } from '@playwright/test';

export type NavLink = 'Home' | 'Coffee' | 'Merch' | 'About' | 'Contact';

/**
 * Site header. Hides the desktop/mobile difference: on a mobile viewport the
 * nav lives behind the Menu button, so navTo() opens the drawer first.
 */
export class Header {
  readonly root: Locator;
  readonly searchButton: Locator;
  readonly logo: Locator;
  readonly cartLink: Locator;
  readonly menuButton: Locator;
  readonly menuDrawer: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('banner');
    this.searchButton = this.root.getByRole('button', { name: 'Search' });
    this.logo = this.root.getByRole('link', { name: 'Galactic Brewing Company' });
    this.cartLink = this.root.getByRole('link', { name: /Cart/ });
    this.menuButton = this.root.getByRole('button', { name: 'Menu' });
    this.menuDrawer = page.locator('#menu-drawer');
  }

  /** Opens the search overlay and returns its input. */
  async openSearch(): Promise<Locator> {
    await this.searchButton.click();
    const input = this.root.getByRole('combobox', { name: 'Search' });
    await input.waitFor();
    return input;
  }

  async isMobile(): Promise<boolean> {
    return this.menuButton.isVisible();
  }

  async navTo(name: NavLink): Promise<void> {
    if (await this.isMobile()) {
      await this.menuButton.click();
      await this.menuDrawer.getByRole('link', { name, exact: true }).click();
    } else {
      await this.root.getByRole('navigation').getByRole('link', { name, exact: true }).click();
    }
  }

  /** Item count from the cart link ("Cart 2 2 items"; "Cart" when empty). */
  async cartCount(): Promise<number> {
    const text = (await this.cartLink.innerText()).replace(/\s+/g, ' ');
    const match = text.match(/(\d+)\s+items?\b/);
    return match ? Number(match[1]) : 0;
  }

  async goHomeViaLogo(): Promise<void> {
    await this.logo.click();
  }
}
