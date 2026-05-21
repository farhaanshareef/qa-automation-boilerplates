'use strict';

// Thin wrapper around the hybrid Playwright CQM reporter
// (integration/reporters/playwright/cqmReporter.cjs).

const make = require('../../integration/reporters/playwright/cqmReporter.cjs');
const CqmReporter = make('orangehrm');

module.exports = CqmReporter;
module.exports.default = CqmReporter;
