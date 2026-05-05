/**
 * OrangeHRM Playwright fixtures.
 *
 * Pre-constructs every Page Object the 5 OrangeHRM specs need so the test
 * bodies stay focused on Arrange / Act / Assert. Specs reach credentials and
 * test data through the typed accessor `env.orangeHrm.*` (per
 * `.cursor/rules/secrets-and-env.rules.mdc` §1a / §3) — never through
 * `process.env.*` directly and never as hardcoded literals.
 *
 * `requireOrangeHrmCredentials()` is the single skip-or-return helper every
 * spec calls in `test.beforeEach`. It enforces the rule "missing creds → skip
 * with a clear reason that names the variable", not "fail silently".
 */
import { test as base, expect } from '@playwright/test';
import * as fs from 'fs';

import { env } from '../../utils/env';
import { LoginPage } from '../../pages/orangehrm/LoginPage';
import { ChangePasswordPage } from '../../pages/orangehrm/ChangePasswordPage';
import { AdminUserMgmtPage } from '../../pages/orangehrm/AdminUserMgmtPage';
import { PimAddEmployeePage } from '../../pages/orangehrm/PimAddEmployeePage';
import { BuzzPage } from '../../pages/orangehrm/BuzzPage';

export interface OrangeHrmCredentials {
  username: string;
  password: string;
  newPassword: string;
}

interface OrangeHrmFixtures {
  loginPage: LoginPage;
  changePasswordPage: ChangePasswordPage;
  adminUserMgmtPage: AdminUserMgmtPage;
  pimAddEmployeePage: PimAddEmployeePage;
  buzzPage: BuzzPage;
}

export const test = base.extend<OrangeHrmFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  changePasswordPage: async ({ page }, use) => {
    await use(new ChangePasswordPage(page));
  },
  adminUserMgmtPage: async ({ page }, use) => {
    await use(new AdminUserMgmtPage(page));
  },
  pimAddEmployeePage: async ({ page }, use) => {
    await use(new PimAddEmployeePage(page));
  },
  buzzPage: async ({ page }, use) => {
    await use(new BuzzPage(page));
  },
});

export { expect };

/**
 * Read OrangeHRM credentials. When any required variable is missing, the
 * caller should skip the test with the returned reason — never fail.
 *
 * Usage in a spec:
 *   test.beforeEach(async () => {
 *     creds = requireOrangeHrmCredentials(test);
 *   });
 */
export function requireOrangeHrmCredentials(
  testApi: { skip: (condition: boolean, reason: string) => void },
  opts: { needNewPassword?: boolean } = {},
): OrangeHrmCredentials {
  const username = env.orangeHrm.username();
  const password = env.orangeHrm.password();
  const newPassword = env.orangeHrm.newPassword();
  if (!username) {
    testApi.skip(
      true,
      'Missing ORANGEHRM_USERNAME — set it in automation/frontend/.env (see .env.example).',
    );
  }
  if (!password) {
    testApi.skip(
      true,
      'Missing ORANGEHRM_PASSWORD — set it in automation/frontend/.env (see .env.example).',
    );
  }
  if (opts.needNewPassword && !newPassword) {
    testApi.skip(
      true,
      'Missing ORANGEHRM_NEW_PASSWORD — set it in automation/frontend/.env (see .env.example).',
    );
  }
  return {
    username: username ?? '',
    password: password ?? '',
    newPassword: newPassword ?? '',
  };
}

/** Skip the test when an optional asset file (PIM / Buzz photo) is absent. */
export function requireFile(
  testApi: { skip: (condition: boolean, reason: string) => void },
  absolutePath: string | null,
  envVarName: string,
): string {
  if (!absolutePath) {
    testApi.skip(
      true,
      `Missing ${envVarName} — set it in automation/frontend/.env (see .env.example).`,
    );
    return '';
  }
  if (!fs.existsSync(absolutePath)) {
    testApi.skip(
      true,
      `Missing ${envVarName} file at ${absolutePath} — supply the asset locally per automation/frontend/resources/README.md.`,
    );
    return '';
  }
  return absolutePath;
}
