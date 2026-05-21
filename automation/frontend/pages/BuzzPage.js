const { BasePage } = require('./BasePage');
const { routes } = require('../config/constants');
const { buzzPageLocators } = require('../locators/buzzPage.locators');

class BuzzPage extends BasePage {
  constructor(page) {
    super(page);
    this.buzzMenuItem = page.getByRole('link', { name: buzzPageLocators.buzzMenuItemName });
    this.postInput = page.getByPlaceholder(buzzPageLocators.postInputPlaceholder).first();
    this.sharePhotosButton = page.getByRole('button', { name: buzzPageLocators.sharePhotosButtonName });
    this.photoDialog = page.getByRole('dialog');
    this.postButton = page.getByRole('button', { name: buzzPageLocators.postButtonName }).first();
    this.photoUploadInput = page.locator("input[type='file']");
  }

  postTextInFeed(postText) {
    return this.page.getByText(postText, { exact: true }).first();
  }

  async openBuzz() {
    await this.elementActions.click(this.buzzMenuItem);
    await this.waitUtils.waitForUrl(routes.buzzUrlPattern);
    await this.waitUtils.waitForVisible(this.postInput);
  }

  async createPhotoPost(postText, photoPath) {
    await this.elementActions.fill(this.postInput, postText);
    await this.elementActions.click(this.sharePhotosButton);

    if (photoPath) {
      await this.photoUploadInput.setInputFiles(photoPath);
    }

    await this.clickModalShareButton();
    await this.photoDialog.waitFor({ state: 'hidden' });
    await this.waitUtils.waitForVisible(this.postInput);
    await this.elementActions.fill(this.postInput, postText);
    await this.clickWhenAvailable(this.postButton);
    await this.postTextInFeed(postText).waitFor({ state: 'visible', timeout: 30_000 });
  }

  async clickWhenAvailable(locator) {
    await locator.waitFor({ state: 'visible' });
    await locator.waitFor({ state: 'attached' });
    await locator.click();
  }

  async clickModalShareButton() {
    const deadline = Date.now() + 30_000;
    let lastError;

    while (Date.now() < deadline) {
      try {
        const shareButton = this.photoDialog.getByRole('button', {
          name: buzzPageLocators.shareButtonName
        });

        await shareButton.waitFor({ state: 'visible', timeout: 5_000 });
        await shareButton.click({ timeout: 5_000 });
        return;
      } catch (error) {
        lastError = error;
        await this.page.waitForTimeout(500);
      }
    }

    throw lastError;
  }

  async isBuzzLoaded() {
    return this.page.url().includes(routes.buzzUrlFragment);
  }

  async isPostVisible(postText) {
    const post = this.postTextInFeed(postText);
    await this.waitUtils.waitForVisible(post);
    return await post.isVisible();
  }
}

module.exports = { BuzzPage };
