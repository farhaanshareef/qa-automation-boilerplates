/**
 * OrangeHRM — Buzz feed locators.
 *
 * Source: external doc + `TC-WEB-ORANGEHRM.md` (TC-WEB-BUZZ-001).
 *
 * The modal Share button can detach/re-render after the file is attached.
 * The Page Object wraps it in a small `expect.poll`-based retry helper —
 * the locator factory just returns a fresh `Locator` each call so the helper
 * can re-resolve before each click.
 */
import type { Page, Locator } from '@playwright/test';

export const BuzzLocators = {
  postInput: (page: Page): Locator =>
    page.getByPlaceholder("What's on your mind?").first(),

  sharePhotosButton: (page: Page): Locator =>
    page.getByRole('button', { name: 'Share Photos' }),

  photoDialog: (page: Page): Locator => page.getByRole('dialog'),

  /** Re-locate before each click — the modal Share button is the flaky one. */
  modalShareButton: (page: Page): Locator =>
    BuzzLocators.photoDialog(page).getByRole('button', { name: 'Share' }),

  postButton: (page: Page): Locator =>
    page.getByRole('button', { name: 'Post' }).first(),

  /** Hidden file input scoped to the dialog so we don't pick up the page-level one. */
  photoUploadInput: (page: Page): Locator =>
    BuzzLocators.photoDialog(page).locator("input[type='file']"),

  postInFeed: (page: Page, postText: string): Locator =>
    page.getByText(postText, { exact: true }).first(),
} as const;
