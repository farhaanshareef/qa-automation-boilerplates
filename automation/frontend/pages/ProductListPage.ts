import { Page, Locator, expect } from '@playwright/test';
import { CatalogLocators } from '../locators/catalog.locators';

/** Page Object — actions separate from test orchestration. */
export class ProductListPage {
  constructor(readonly page: Page) {}

  get productList(): Locator {
    return this.page.locator(CatalogLocators.productList);
  }

  get searchInput(): Locator {
    return this.page.locator(CatalogLocators.productSearchInput);
  }

  async renderCatalogHtml(): Promise<void> {
    await this.page.setContent(`
      <main>
        <div data-testid="product-list">
          <article data-testid="product-card"><span data-testid="product-price">$10</span></article>
        </div>
        <input data-testid="product-search-input" type="search" placeholder="Search" />
      </main>
    `);
  }

  async expectListVisible(): Promise<void> {
    await expect(this.productList).toBeVisible();
  }
}
