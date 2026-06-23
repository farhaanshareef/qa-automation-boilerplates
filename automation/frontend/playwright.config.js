const { defineConfig } = require('@playwright/test');
const { env } = require('./config/env');
const { timeouts } = require('./config/constants');

const reporters = [
  ['list'],
  ['html', { open: 'never', outputFolder: '../reports/playwright-html' }]
];

if (env.testRail.enabled) {
  reporters.push(['./reporters/testrailReporter.js']);
}

if (env.cqm.enabled) {
  reporters.push(['./reporters/cqmReporter.js']);
}

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  timeout: 60_000,
  retries: 0,
  reporter: reporters,
  use: {
    baseURL: env.baseUrl,
    headless: env.headless,
    actionTimeout: timeouts.defaultTimeoutMs,
    navigationTimeout: timeouts.defaultNavigationTimeoutMs,
    trace: 'on-first-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium'
      }
    }
  ]
});
