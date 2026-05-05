/**
 * OrangeHRM — Admin → User Management locators.
 *
 * Source: external doc + `TC-WEB-ORANGEHRM.md` (TC-WEB-ADMIN-001).
 *
 * Two distinct Username inputs exist on different pages:
 *   - search input (list page) — wrapped form
 *   - edit input (edit page)   — same wrapped pattern but standalone
 * They share the same label/group structure; the search variant is
 * disambiguated with `(...)[1]` against a `<form>` ancestor.
 */
import type { Page, Locator } from '@playwright/test';

export const AdminUserMgmtLocators = {
  searchUsernameInput: (page: Page): Locator =>
    page.locator(
      "xpath=(//form//label[normalize-space()='Username']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]",
    ),

  editUsernameInput: (page: Page): Locator =>
    page.locator(
      "xpath=//form//label[normalize-space()='Username']/ancestor::div[contains(@class,'oxd-input-group')]//input",
    ),

  searchButton: (page: Page): Locator =>
    page.getByRole('button', { name: 'Search' }),

  saveButton: (page: Page): Locator =>
    page.locator(
      "xpath=//form//button[@type='submit' and normalize-space()='Save']",
    ),

  successToast: (page: Page): Locator =>
    page.getByText('Successfully Updated'),

  /** Standard OXD inline form-field validation error (first match on the page). */
  inlineFieldError: (page: Page): Locator =>
    page.locator('.oxd-input-field-error-message').first(),

  /** Result row in the admin list whose first column matches the given username. */
  resultRowByUsername: (page: Page, username: string): Locator =>
    page
      .locator(
        `xpath=//div[contains(@class,'oxd-table-body')]//div[contains(@class,'oxd-table-row')][.//div[normalize-space()=${escapeXpathString(username)}]]`,
      )
      .first(),

  /** Pencil edit button inside the result row for `username`. */
  editButtonForUsername: (page: Page, username: string): Locator =>
    AdminUserMgmtLocators.resultRowByUsername(page, username).locator(
      'button:has(i.bi-pencil-fill)',
    ),
} as const;

/** Escape a username so it can be embedded inside an XPath string literal. */
function escapeXpathString(value: string): string {
  if (!value.includes("'")) return `'${value}'`;
  if (!value.includes('"')) return `"${value}"`;
  // Mixed quotes → use concat()
  const parts = value.split("'").map((part) => `'${part}'`);
  return `concat(${parts.join(",\"'\",")})`;
}
