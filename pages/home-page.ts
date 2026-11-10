import { type Locator, type Page, type Response } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly header: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.getByRole('banner');
  }

  async goto(): Promise<Response | null> {
    return this.page.goto('/');
  }
}
