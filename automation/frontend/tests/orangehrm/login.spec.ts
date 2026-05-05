/**
 * TC-WEB-LOGIN-001 — Login with valid Admin credentials.
 *
 * Source: `testcases/TC-WEB-ORANGEHRM.md` (TC-WEB-LOGIN-001) +
 *         external `/Users/admin/Downloads/orangehrm-playwright-boilerplate-agent-instructions.md`.
 *
 * No raw selectors / URLs / credentials in this file (per
 * `frontend-automation.rules.mdc` + `secrets-and-env.rules.mdc` §1a).
 */
import {
  test,
  requireOrangeHrmCredentials,
} from '../fixtures/orangehrm.fixtures';

test.describe('OrangeHRM — Login', () => {
  test('TC-WEB-LOGIN-001 @smoke user can log in with valid credentials', async ({
    loginPage,
  }) => {
    const creds = requireOrangeHrmCredentials(test);

    await test.step('Open the OrangeHRM login page', async () => {
      await loginPage.navigate();
    });

    await test.step('Log in with the configured admin credentials', async () => {
      await loginPage.loginAs(creds.username, creds.password);
    });

    await test.step('Verify the dashboard is displayed', async () => {
      await loginPage.expectDashboardLoaded();
    });
  });
});
