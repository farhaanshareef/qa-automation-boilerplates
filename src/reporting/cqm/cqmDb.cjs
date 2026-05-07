'use strict';

// All SQL operations against the CQM (Sonar metrics) database.
// Tables touched:
//   - repo_component         (read-only lookup)
//   - automation_run         (one INSERT per test run)
//   - test_case_execution    (N INSERTs per test run, one per test method)

async function lookupComponentIdByKey(conn, componentKey) {
  if (!componentKey) {
    throw new Error('lookupComponentIdByKey: componentKey is empty');
  }
  if (/^\d+$/.test(componentKey)) {
    return parseInt(componentKey, 10);
  }
  const [rows] = await conn.execute(
    'SELECT id FROM repo_component WHERE venturedive_id = ? OR component_key = ? LIMIT 1',
    [componentKey, componentKey]
  );
  if (Array.isArray(rows) && rows.length > 0 && rows[0].id !== undefined) {
    return Number(rows[0].id);
  }
  throw new Error(
    `No row in repo_component with venturedive_id or component_key = "${componentKey}". ` +
      'Either correct COMPONENT_KEY in .env or pass a numeric id.'
  );
}

async function insertAutomationRun(conn, payload) {
  const sql =
    'INSERT INTO automation_run (' +
    'component_id, master_branch_commit_id, total_test_cases, total_test_passed,' +
    ' total_test_failed, total_test_skipped, execution_start_time,' +
    ' execution_end_time, executed_at' +
    ') VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
  const [result] = await conn.execute(sql, [
    payload.component_id,
    payload.master_branch_commit_id,
    payload.total_test_cases,
    payload.total_test_passed,
    payload.total_test_failed,
    payload.total_test_skipped,
    payload.execution_start_time,
    payload.execution_end_time,
    payload.executed_at
  ]);
  return Number(result.insertId);
}

async function insertTestExecutions(conn, automationRunId, rows) {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  const sql =
    'INSERT INTO test_case_execution (' +
    'automation_run_id, test_case_id, test_case_name, test_case_status,' +
    ' failure_reason, test_start_time, test_end_time, recorded_at' +
    ') VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
  let inserted = 0;
  for (const r of rows) {
    await conn.execute(sql, [
      automationRunId,
      r.test_case_name,
      r.test_case_name,
      r.test_case_status,
      r.test_case_status === 'Failed' ? r.failure_reason || null : null,
      r.test_start_time,
      r.test_end_time,
      r.recorded_at
    ]);
    inserted += 1;
  }
  return inserted;
}

module.exports = { lookupComponentIdByKey, insertAutomationRun, insertTestExecutions };
