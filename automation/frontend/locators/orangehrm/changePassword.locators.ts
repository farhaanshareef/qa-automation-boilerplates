/**
 * OrangeHRM — Change Password page locators.
 *
 * Source: external doc + `TC-WEB-ORANGEHRM.md` (TC-WEB-PASSWORD-001).
 *
 * Password fields do not have unique placeholders, so the spec uses
 * label-anchored XPath. We keep the XPath strings here so the Page Object
 * stays free of inline selectors (per `automation-architecture.rules.mdc`
 * §1 and `frontend-automation.rules.mdc`).
 */
import type { Page, Locator } from '@playwright/test';

export const ChangePasswordLocators = {
  changePasswordMenuItem: (page: Page): Locator =>
    page.getByRole('menuitem', { name: 'Change Password' }),

  currentPasswordInput: (page: Page): Locator =>
    page.locator(
      "xpath=//label[normalize-space()='Current Password']/ancestor::div[contains(@class,'oxd-input-group')]//input",
    ),

  newPasswordInput: (page: Page): Locator =>
    page.locator(
      "xpath=(//label[normalize-space()='Password']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]",
    ),

  confirmPasswordInput: (page: Page): Locator =>
    page.locator(
      "xpath=//label[normalize-space()='Confirm Password']/ancestor::div[contains(@class,'oxd-input-group')]//input",
    ),

  saveButton: (page: Page): Locator =>
    page.getByRole('button', { name: 'Save' }),

  successToast: (page: Page): Locator => page.getByText('Successfully Saved'),
} as const;
