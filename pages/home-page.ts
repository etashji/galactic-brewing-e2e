import { type Page, type Response } from '@playwright/test';

export class HomePage {
  constructor(readonly page: Page) {}

  async goto(): Promise<Response | null> {
    return this.page.goto('/');
  }
}
