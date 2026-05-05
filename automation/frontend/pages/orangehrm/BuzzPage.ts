import { Page, expect } from '@playwright/test';
import {
  DashboardLocators,
  DashboardRoutes,
} from '../../locators/orangehrm/dashboard.locators';
import { BuzzLocators } from '../../locators/orangehrm/buzz.locators';

/**
 * TC-WEB-BUZZ-001 — open Buzz, attach a photo via the modal, and publish a post.
 *
 * The modal Share button can detach/re-render after the file is attached;
 * `clickModalShareWithRetry` re-resolves the locator before each click and
 * uses `expect.poll` so the wait is condition-based, not a blind sleep
 * (per `frontend-automation.rules.mdc` + `automation-architecture.rules.mdc` §2).
 */
export class BuzzPage {
  private static readonly MODAL_SHARE_MAX_ATTEMPTS = 5;
  private static readonly MODAL_SHARE_POLL_GAP_MS = 250;

  constructor(readonly page: Page) {}

  async openFromSideMenu(): Promise<void> {
    await DashboardLocators.buzzMenuItem(this.page).click();
    await this.page.waitForURL(DashboardRoutes.buzzUrlPattern, {
      timeout: 30_000,
    });
  }

  async typePost(postText: string): Promise<void> {
    const input = BuzzLocators.postInput(this.page);
    await input.fill('');
    await input.fill(postText);
  }

  async openSharePhotosModal(): Promise<void> {
    await BuzzLocators.sharePhotosButton(this.page).click();
    await expect(BuzzLocators.photoDialog(this.page)).toBeVisible({
      timeout: 10_000,
    });
  }

  async attachPhotoToModal(absolutePath: string): Promise<void> {
    await BuzzLocators.photoUploadInput(this.page).setInputFiles(absolutePath);
  }

  /**
   * Re-locate + click the modal Share button until the dialog closes
   * (success) or the attempt budget is exhausted. The polling cadence comes
   * from `expect.poll`, so the waits are tied to an observable condition.
   */
  async clickModalShareWithRetry(): Promise<void> {
    let attempts = 0;
    let lastError: unknown = null;
    await expect
      .poll(
        async () => {
          attempts += 1;
          try {
            const share = BuzzLocators.modalShareButton(this.page);
            await share.click({ timeout: 3_000 });
          } catch (err) {
            lastError = err;
          }
          return await BuzzLocators.photoDialog(this.page).isHidden().catch(() => false);
        },
        {
          message:
            'Buzz modal Share button did not close the dialog within retry budget',
          timeout:
            BuzzPage.MODAL_SHARE_MAX_ATTEMPTS * (BuzzPage.MODAL_SHARE_POLL_GAP_MS + 3_000),
          intervals: Array(BuzzPage.MODAL_SHARE_MAX_ATTEMPTS).fill(
            BuzzPage.MODAL_SHARE_POLL_GAP_MS,
          ),
        },
      )
      .toBe(true);
    void attempts;
    void lastError;
  }

  async publishPost(): Promise<void> {
    await BuzzLocators.postButton(this.page).click();
  }

  async createPostWithPhoto(
    postText: string,
    photoAbsolutePath: string,
  ): Promise<void> {
    await this.typePost(postText);
    await this.openSharePhotosModal();
    await this.attachPhotoToModal(photoAbsolutePath);
    await this.clickModalShareWithRetry();
    await this.publishPost();
  }

  async expectPostInFeed(postText: string): Promise<void> {
    await expect(BuzzLocators.postInFeed(this.page, postText)).toBeVisible({
      timeout: 15_000,
    });
  }
}
