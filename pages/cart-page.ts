import { type Locator, type Page, type Response } from '@playwright/test';
import { parseCents } from './money';

/**
 * Cart page (`/cart`). Quantity edits and removals update the page in place
 * (~1 s); wait on the estimated total, the row count or the empty heading.
 */
export class CartPage {
  readonly heading: Locator;
  readonly emptyMessage: Locator;
  readonly rows: Locator;
  readonly estimatedTotalValue: Locator;
  readonly checkOutButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Your cart', exact: true });
    this.emptyMessage = page.getByRole('heading', { name: 'Your cart is empty' });
    this.rows = page.locator('tr[id^="CartItem-"]');
    this.estimatedTotalValue = page.locator('.totals__total-value');
    this.checkOutButton = page.getByRole('button', { name: 'Check out' });
  }

  async goto(): Promise<Response | null> {
    return this.page.goto('/cart');
  }

  /** Product titles of the cart lines, in order. */
  async lines(): Promise<string[]> {
    const titles: string[] = [];
    for (const row of await this.rows.all()) {
      titles.push((await row.locator('a.cart-item__name').innerText()).trim());
    }
    return titles;
  }

  lineByName(title: string): Locator {
    return this.rows.filter({ has: this.page.getByRole('link', { name: title, exact: true }) });
  }

  async lineTotalCents(title: string): Promise<number> {
    return parseCents(await this.lineByName(title).locator('td').last().innerText());
  }

  async estimatedTotalCents(): Promise<number> {
    return parseCents(await this.estimatedTotalValue.innerText());
  }

  /** Types a quantity and leaves the field, which is what triggers the update. */
  async setLineQuantity(title: string, n: number): Promise<void> {
    const input = this.page.getByRole('spinbutton', { name: `Quantity for ${title}`, exact: true });
    await input.fill(String(n));
    await input.press('Tab');
  }

  /** Remove is a link, not a button. */
  async removeLine(title: string): Promise<void> {
    await this.lineByName(title).getByRole('link', { name: /^Remove / }).click();
  }

  /** Only call with the storefront guard expecting a checkout attempt. */
  async checkOut(): Promise<void> {
    await this.checkOutButton.click();
  }
}
