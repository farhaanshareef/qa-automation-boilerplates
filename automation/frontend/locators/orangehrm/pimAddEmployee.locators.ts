/**
 * OrangeHRM — PIM Add Employee locators.
 *
 * Source: external doc + `TC-WEB-ORANGEHRM.md` (TC-WEB-PIM-001).
 *
 * The form's "Add" button can collide with other "Add" buttons on the page,
 * so we use `.first()` (matches the doc's recommendation).
 */
import type { Page, Locator } from '@playwright/test';

export const PimAddEmployeeLocators = {
  addButton: (page: Page): Locator =>
    page.getByRole('button', { name: 'Add' }).first(),

  firstNameInput: (page: Page): Locator =>
    page.getByPlaceholder('First Name'),
  middleNameInput: (page: Page): Locator =>
    page.getByPlaceholder('Middle Name'),
  lastNameInput: (page: Page): Locator =>
    page.getByPlaceholder('Last Name'),

  employeeIdInput: (page: Page): Locator =>
    page.locator(
      "xpath=//label[normalize-space()='Employee Id']/ancestor::div[contains(@class,'oxd-input-group')]//input",
    ),

  /** OrangeHRM uses a hidden file input for the avatar; we drive it directly. */
  photoUploadInput: (page: Page): Locator =>
    page.locator("input[type='file']"),

  saveButton: (page: Page): Locator =>
    page.locator(
      "xpath=//form//button[@type='submit' and normalize-space()='Save']",
    ),

  duplicateEmployeeIdMessage: (page: Page): Locator =>
    page.getByText('Employee Id already exists'),
} as const;
