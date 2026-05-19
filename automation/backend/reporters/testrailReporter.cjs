'use strict';

// Thin wrapper around the hybrid TestRail reporter (integration/reporters/vitest/...).
// Kept at this path so vitest.config.js' relative reporter spec keeps working.

const make = require('../../integration/reporters/vitest/testrailReporter.cjs');
const TestRailReporter = make('backend');

module.exports = TestRailReporter;
module.exports.default = TestRailReporter;
