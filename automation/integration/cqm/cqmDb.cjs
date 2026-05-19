'use strict';

// SQL operations against the CQM (Sonar metrics) MySQL database.
// Tables touched:
//   - repo_component         (read-only lookup; venturedive_id OR component_key)
//   - automation_run         (one INSERT per (component_id, commit_id) group per run)
//   - test_case_execution    (N INSERTs per automation_run)

async function lookupComponentIdByKey(conn, componentKey) {
  if (!componentKey) {
    throw new Error('lookupComponentIdByKey: componentKey is empty');
  }
  if (/^\d+$/.test(String(componentKey))) {
    return Number(componentKey);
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
  for (const row of rows) {
    const status = row.test_case_status || 'unknown';
    const failureReason = status === 'Failed' ? row.failure_reason || null : null;
    const testCaseId = row.test_case_id || row.test_case_name || 'unknown';
    await conn.execute(sql, [
      automationRunId,
      testCaseId,
      row.test_case_name || '',
      status,
      failureReason,
      row.test_start_time || null,
      row.test_end_time || null,
      row.recorded_at || null
    ]);
    inserted += 1;
  }
  return inserted;
}

module.exports = { lookupComponentIdByKey, insertAutomationRun, insertTestExecutions };
