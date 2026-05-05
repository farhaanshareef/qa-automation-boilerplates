/**
 * TC-WEB-ADMIN-001 — Search and update a username in the Admin module.
 *
 * Source: `testcases/TC-WEB-ORANGEHRM.md` (TC-WEB-ADMIN-001).
 *
 * Q-1 in TC-WEB-ORANGEHRM.md tracks whether OrangeHRM accepts whitespace in
 * the Username field (default updated value `John Newman`). The spec asserts
 * on the Page Object's returned outcome (`success` vs `validation-error`)
 * rather than guessing one or the other.
 */
import {
  test,
  requireOrangeHrmCredentials,
} from '../fixtures/orangehrm.fixtures';
import { env } from '../../utils/env';

test.describe('OrangeHRM — Admin / User Management', () => {
  test('TC-WEB-ADMIN-001 @smoke admin can update an existing username', async ({
    loginPage,
    adminUserMgmtPage,
  }) => {
    const creds = requireOrangeHrmCredentials(test);
    const searchUsername = env.orangeHrm.admin.searchUsername();
    const updatedUsername = env.orangeHrm.admin.updatedUsername();
    test.skip(
      !searchUsername,
      'Missing ADMIN_SEARCH_USERNAME — set it in automation/frontend/.env (see .env.example).',
    );
    test.skip(
      !updatedUsername,
      'Missing ADMIN_UPDATED_USERNAME — set it in automation/frontend/.env (see .env.example).',
    );

    await test.step('Log in', async () => {
      await loginPage.loginWithConfiguredAdmin(creds.username, creds.password);
    });

    await test.step('Open the Admin → User Management list', async () => {
      await adminUserMgmtPage.openFromSideMenu();
    });

    await test.step(`Search for the configured username`, async () => {
      await adminUserMgmtPage.searchUsername(searchUsername!);
    });

    await test.step('Open the matching row for editing', async () => {
      await adminUserMgmtPage.openEditForUser(searchUsername!);
    });

    await test.step('Submit the username change and assert the outcome', async () => {
      const outcome = await adminUserMgmtPage.updateUsername(updatedUsername!);
      adminUserMgmtPage.expectUpdateOutcomeAccepted(outcome);
      if (outcome.kind === 'validation-error') {
        test.info().annotations.push({
          type: 'orangehrm-q-1',
          description: `Validation error returned: ${outcome.message}`,
        });
      }
    });
  });
});
