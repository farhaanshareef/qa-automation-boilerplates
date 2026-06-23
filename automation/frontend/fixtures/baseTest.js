const { test: base, expect } = require('@playwright/test');
const { AdminPage } = require('../pages/AdminPage');
const { BuzzPage } = require('../pages/BuzzPage');
const { ChangePasswordPage } = require('../pages/ChangePasswordPage');
const { LoginPage } = require('../pages/LoginPage');
const { PimPage } = require('../pages/PimPage');

const test = base.extend({
  adminPage: async ({ page }, use) => {
    await use(new AdminPage(page));
  },
  buzzPage: async ({ page }, use) => {
    await use(new BuzzPage(page));
  },
  changePasswordPage: async ({ page }, use) => {
    await use(new ChangePasswordPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  pimPage: async ({ page }, use) => {
    await use(new PimPage(page));
  }
});

module.exports = {
  test,
  expect
};
