/**
 * OrangeHRM — Dashboard / side-menu navigation locators.
 *
 * Source: external doc + `testcases/TC-WEB-ORANGEHRM.md`. Used by
 * change-password / admin / pim / buzz Page Objects to enter their respective
 * modules from the dashboard.
 */
import type { Page, Locator } from '@playwright/test';

export const DashboardRoutes = {
  changePasswordPath: '/web/index.php/pim/updatePassword',
  adminUserManagementPath: '/web/index.php/admin/viewSystemUsers',
  pimModulePath: '/web/index.php/pim/viewPimModule',
  pimAddEmployeePath: '/web/index.php/pim/addEmployee',
  buzzPath: '/web/index.php/buzz/viewBuzz',
  changePasswordUrlPattern: /.*\/pim\/updatePassword/,
  adminUserManagementUrlPattern: /.*\/admin\/viewSystemUsers/,
  adminUserEditUrlPattern: /.*\/admin\/saveSystemUser\/\d+/,
  pimEmployeeListUrlPattern: /.*\/pim\/viewEmployeeList/,
  pimAddEmployeeUrlPattern: /.*\/pim\/addEmployee/,
  pimPersonalDetailsUrlPattern: /.*\/pim\/viewPersonalDetails\/empNumber\/\d+/,
  buzzUrlPattern: /.*\/buzz\/viewBuzz/,
} as const;

export const DashboardLocators = {
  adminMenuItem: (page: Page): Locator =>
    page.getByRole('link', { name: 'Admin' }),
  pimMenuItem: (page: Page): Locator =>
    page.getByRole('link', { name: 'PIM' }),
  buzzMenuItem: (page: Page): Locator =>
    page.getByRole('link', { name: 'Buzz' }),
  /** Top-right user dropdown trigger. */
  userDropdownTab: (page: Page): Locator =>
    page.locator('.oxd-userdropdown-tab'),
  /** Header / top bar — used as a smoke check for "dashboard loaded". */
  topBar: (page: Page): Locator => page.locator('.oxd-topbar'),
} as const;
