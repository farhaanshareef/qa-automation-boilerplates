/**
 * TC-WEB-BUZZ-001 — Create a Buzz post with a photo (modal Share retry).
 *
 * Source: `testcases/TC-WEB-ORANGEHRM.md` (TC-WEB-BUZZ-001).
 *
 * SKIPS (does NOT fail) when ORANGEHRM_USERNAME / ORANGEHRM_PASSWORD or the
 * BUZZ_PHOTO_PATH file are missing — the demo asset is not committed.
 */
import {
  test,
  requireOrangeHrmCredentials,
  requireFile,
} from '../fixtures/orangehrm.fixtures';
import { env } from '../../utils/env';

test.describe('OrangeHRM — Buzz', () => {
  test('TC-WEB-BUZZ-001 @smoke user can publish a Buzz post with a photo', async ({
    loginPage,
    buzzPage,
  }) => {
    const creds = requireOrangeHrmCredentials(test);
    const postText = env.orangeHrm.buzz.postText();
    test.skip(
      !postText,
      'Missing BUZZ_POST_TEXT — set it in automation/frontend/.env (see .env.example).',
    );
    const photoPath = requireFile(
      test,
      env.orangeHrm.buzz.photoPath(),
      'BUZZ_PHOTO_PATH',
    );

    await test.step('Log in', async () => {
      await loginPage.loginWithConfiguredAdmin(creds.username, creds.password);
    });

    await test.step('Open Buzz from the side menu', async () => {
      await buzzPage.openFromSideMenu();
    });

    await test.step('Compose post + attach photo via the modal (retry-resilient)', async () => {
      await buzzPage.createPostWithPhoto(postText!, photoPath);
    });

    await test.step('Verify the post appears in the feed', async () => {
      await buzzPage.expectPostInFeed(postText!);
    });
  });
});
