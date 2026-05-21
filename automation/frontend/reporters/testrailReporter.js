'use strict';

// Thin wrapper around the hybrid Playwright TestRail reporter
// (integration/reporters/playwright/testrailReporter.cjs).

const make = require('../../integration/reporters/playwright/testrailReporter.cjs');
const TestRailReporter = make('orangehrm');

module.exports = TestRailReporter;
module.exports.default = TestRailReporter;
