import { test } from '@playwright/test';
import { ContactNavigationPage } from '../pages/ContactNavigationPage';
import { baseUrl } from '../utils/env';

/**
 * TC-CU-001, TC-CU-002 — documents/input/SPEC_CONTACT-US.md · testcases/TC-CONTACT-US.md
 *
 * Per `.cursor/rules/secrets-and-env.rules.mdc` §1a, every URL comes from
 * `automation/frontend/.env` via `utils/env.ts`. The feature-specific URLs
 * (CONTACT_START_URL / CONTACT_TARGET_URL) live in the locators file.
 */
test.use({ baseURL: baseUrl() });

test.describe('Contact Us navigation', () => {
  test.describe.configure({ timeout: 120_000 });

  test('TC-CU-001 header Contact Us link reaches contact path (FR-01)', async ({ page }) => {
    const pom = new ContactNavigationPage(page);
    await pom.openStartPage();
    await pom.navigateViaHeaderContactUs();
    await pom.expectOnContactPath();
  });

  test('TC-CU-002 header Contact Us link reaches CONTACT_TARGET_URL (FR-02)', async ({ page }) => {
    const pom = new ContactNavigationPage(page);
    await pom.openStartPage();
    await pom.navigateViaHeaderContactUs();
    await pom.expectExactTargetUrl();
  });
});
