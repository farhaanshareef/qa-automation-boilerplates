'use strict';

// Shared WDIO result collection. Wraps adapter call so reporters have one
// import line. No filtering at collect time — every test the runner emits
// an event for becomes a TestRecord, and the TestRail / CQM publish step
// uses exactly those records (lazy run creation in
// integration/testrail/publishRecords.cjs).

const { fromWdioTest } = require('../adapters/fromWdio.cjs');

function pushWdioRecord(records, test, status, framework) {
  records.push(fromWdioTest(test, status, framework));
}

module.exports = { pushWdioRecord };
