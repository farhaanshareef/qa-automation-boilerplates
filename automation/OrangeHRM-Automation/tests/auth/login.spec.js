const { LoginAssertions } = require('../../assertions/loginAssertions');
const { test } = require('../../fixtures/baseTest');
const { env } = require('../../config/env');

test.describe('OrangeHRM login', () => {
  test('WEB-LOGIN-001 @smoke user can log in with valid credentials', async ({ loginPage, page }) => {
    await test.step('Open the OrangeHRM login page', async () => {
      await loginPage.navigate();
      await LoginAssertions.assertLoginPageDisplayed(loginPage);
    });

    await test.step('Log in with valid admin credentials', async () => {
      await loginPage.loginAs(env.username, env.password);
    });

    await test.step('Verify the dashboard is displayed', async () => {
      await LoginAssertions.assertDashboardLoaded(loginPage, page);
    });
  });
});
