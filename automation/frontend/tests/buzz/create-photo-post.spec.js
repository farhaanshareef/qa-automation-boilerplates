const { BuzzAssertions } = require('../../assertions/buzzAssertions');
const { LoginAssertions } = require('../../assertions/loginAssertions');
const { test } = require('../../fixtures/baseTest');
const { env } = require('../../config/env');

test.describe('OrangeHRM buzz social post flow', () => {
  test('WEB-BUZZ-001 user can create a new buzz post with photo', async ({
    loginPage,
    buzzPage
  }) => {
    await test.step('Log in to OrangeHRM with valid credentials', async () => {
      await loginPage.navigate();
      await loginPage.loginAs(env.username, env.password);
      await LoginAssertions.assertDashboardLoaded(loginPage, loginPage.page);
    });

    await test.step('Navigate to the Buzz module', async () => {
      await buzzPage.openBuzz();
      await BuzzAssertions.assertBuzzLoaded(buzzPage);
    });

    await test.step('Create a Buzz post with a photo attachment', async () => {
      await buzzPage.createPhotoPost(env.buzzPostText, env.buzzPhotoPath);
    });

    await test.step('Verify the new Buzz post is visible in the feed', async () => {
      await BuzzAssertions.assertPostVisible(buzzPage, env.buzzPostText);
    });
  });
});
