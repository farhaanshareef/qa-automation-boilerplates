const { defineConfig } = require('@playwright/test');
const { env } = require('./config/env');
const { timeouts } = require('./config/constants');

// Reporters self-gate on TESTRAIL_INTEGRATION / CQM_INTEGRATION at runtime,
// so we always register them. They log a clear "DISABLED" line when the
// corresponding env flag is off, which makes CI output easier to read.
const reporters = [
  ['list'],
  ['html', { open: 'never' }],
  ['./reporters/testrailReporter.js'],
  ['./reporters/cqmReporter.js']
];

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
