import { expect, type Locator, type Page, type Response } from '@playwright/test';

export interface OptionValue {
  value: string;
  id: string;
  checked: boolean;
  /** The theme marks a value `disabled` when it makes a combination that does not exist. */
  unavailable: boolean;
}

/**
 * Product page (`/products/<handle>`).
 *
 * Theme quirks handled here (docs/dom-elements/product.md):
 * - Option radios are 1×1 px under their label: click the visible <label>.
 * - For under 500 ms after each switch the theme keeps the old option block
 *   beside the new one; settle() waits until only one remains.
 * - After any switch, every option's accessible name gains "Variant sold out or
 *   unavailable", so availability is read from the `disabled` class instead.
 */
export class ProductPage {
  readonly main: Locator;
  readonly title: Locator;
  readonly priceStatus: Locator;
  readonly addToCartButton: Locator;
  readonly unavailableButton: Locator;
  readonly quantity: Locator;
  readonly confirmationDialog: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole('main');
    this.title = page.getByRole('heading', { level: 1 });
    this.priceStatus = this.main.locator('[id^="price-"]').first();
    this.addToCartButton = this.main.getByRole('button', { name: 'Add to cart' });
    this.unavailableButton = this.main.getByRole('button', { name: 'Unavailable' });
    this.quantity = this.main.getByRole('spinbutton', { name: 'Quantity' });
    this.confirmationDialog = page.getByRole('dialog', { name: 'Item added to your cart' });
  }

  async goto(handle: string): Promise<Response | null> {
    return this.page.goto(`/products/${handle}`);
  }

  async titleText(): Promise<string> {
    return (await this.title.innerText()).trim();
  }

  /** The variant id the Add to cart form would submit. */
  async selectedVariantId(): Promise<string> {
    return this.main.locator('form[action$="/cart/add"] input[name="id"]').first().inputValue();
  }

  /** Waits until the theme has removed the stale option block left over from a switch. */
  async settle(): Promise<void> {
    await expect(this.page.locator('variant-selects')).toHaveCount(1);
  }

  private group(name: string): Locator {
    return this.main.getByRole('group', { name });
  }

  async optionValues(group: string): Promise<OptionValue[]> {
    await this.settle();
    return this.group(group)
      .locator('input[type="radio"]')
      .evaluateAll((inputs) =>
        (inputs as HTMLInputElement[]).map((input) => ({
          value: input.value,
          id: input.id,
          checked: input.checked,
          unavailable: input.classList.contains('disabled'),
        })),
      );
  }

  /** Values in the group that make a combination that does not exist with the other selections. */
  async unavailableOptions(group: string): Promise<string[]> {
    return (await this.optionValues(group)).filter((o) => o.unavailable).map((o) => o.value);
  }

  /**
   * Selects a value and waits for the theme to finish re-rendering the
   * options. The theme replaces the whole `variant-selects` block after the
   * click (~350 ms later), so the current block is tagged first and the wait
   * ends once a fresh, untagged block is the only one left. Reading option
   * state before that returns the previous selection's availability.
   */
  async selectOption(group: string, value: string): Promise<void> {
    const option = (await this.optionValues(group)).find((o) => o.value === value);
    if (!option) throw new Error(`No "${value}" option in the ${group} group`);
    if (option.checked) return;

    const blocks = this.page.locator('variant-selects');
    await blocks.evaluate((el) => el.setAttribute('data-e2e-stale', ''));
    await this.page.locator(`label[for="${option.id}"]`).filter({ visible: true }).click();
    await expect(this.page.locator('variant-selects[data-e2e-stale]')).toHaveCount(0);
    await this.settle();
    await expect(this.group(group).locator(`input[value="${value}"]`)).toBeChecked();
  }

  async setQuantity(n: number): Promise<void> {
    await this.quantity.fill(String(n));
  }

  async increaseQuantity(): Promise<void> {
    await this.main.getByRole('button', { name: /^Increase quantity for/ }).click();
  }

  async decreaseQuantity(): Promise<void> {
    await this.main.getByRole('button', { name: /^Decrease quantity for/ }).click();
  }

  /** Clicks Add to cart and waits for the confirmation dialog, which stays open. */
  async addToCart(): Promise<Locator> {
    await this.addToCartButton.click();
    await expect(this.confirmationDialog).toBeVisible();
    return this.confirmationDialog;
  }

  /** Closes the confirmation dialog (Escape does not close it). */
  async closeConfirmation(): Promise<void> {
    await this.confirmationDialog.getByRole('button', { name: 'Close' }).click();
    await expect(this.confirmationDialog).toBeHidden();
  }
}
