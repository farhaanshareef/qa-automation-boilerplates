'use strict';

// Shared WDIO result collection — honours the hybrid test filter so CQM/TestRail
// only see testcase rows that belong to the active filter set.

const { fromWdioTest } = require('../adapters/fromWdio.cjs');
const { isActiveForCqm, filterRecordsForCqm } = require('../../testFilter.cjs');

function shouldCollectWdioRecord(record, framework) {
  if (!isActiveForCqm()) return true;
  return filterRecordsForCqm([record], framework).length > 0;
}

function pushWdioRecord(records, test, status, framework) {
  const record = fromWdioTest(test, status, framework);
  if (!shouldCollectWdioRecord(record, framework)) return;
  records.push(record);
}

module.exports = { pushWdioRecord, shouldCollectWdioRecord };
