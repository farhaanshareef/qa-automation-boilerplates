'use strict';

// Thin wrapper around the hybrid CQM reporter (integration/reporters/vitest/...).

const make = require('../../integration/reporters/vitest/cqmReporter.cjs');
const CqmReporter = make('backend');

module.exports = CqmReporter;
module.exports.default = CqmReporter;
