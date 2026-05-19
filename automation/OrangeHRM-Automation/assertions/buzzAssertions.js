const { expect } = require('@playwright/test');

class BuzzAssertions {
  static async assertBuzzLoaded(buzzPage) {
    await expect(await buzzPage.isBuzzLoaded()).toBeTruthy();
    await expect(buzzPage.postInput).toBeVisible();
    await expect(buzzPage.sharePhotosButton).toBeVisible();
  }

  static async assertPostVisible(buzzPage, postText) {
    await expect(await buzzPage.isPostVisible(postText)).toBeTruthy();
    await expect(buzzPage.postTextInFeed(postText)).toBeVisible();
  }
}

module.exports = { BuzzAssertions };
