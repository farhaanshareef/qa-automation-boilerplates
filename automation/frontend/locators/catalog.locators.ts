/** Central locators — prefer data-testid (frontend-automation.rules). */

export const CatalogLocators = {
  productList: '[data-testid="product-list"]',
  productCard: '[data-testid="product-card"]',
  productSearchInput: '[data-testid="product-search-input"]',
  searchSuggestion: '[data-testid="search-suggestion"]',
  paginationNext: '[data-testid="pagination-next"]',
} as const;
