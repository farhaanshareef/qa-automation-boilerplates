package com.company.project.reporting.cqm;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;

/**
 * SQL operations against the CQM (Sonar metrics) MySQL database.
 * <p>
 * Java equivalent of the SQL section of
 * {@code automation/api-js/reporters/cqmDirect.cjs} — the same statements
 * against the same tables ({@code repo_component}, {@code automation_run},
 * {@code test_case_execution}).
 *
 * <p>Used identically by both the AWS path and the direct-DB path; only the
 * way {@link Connection} is built differs.
 */
public final class CqmDb {

  private CqmDb() {}

  /**
   * Resolve the numeric component id from a key.
   * <ul>
   *   <li>If {@code componentKey} is all digits, return it as-is (caller passed an id).</li>
   *   <li>Otherwise look it up against {@code venturedive_id} or {@code component_key}.</li>
   * </ul>
   */
  public static long lookupComponentIdByKey(Connection conn, String componentKey) throws SQLException {
    if (componentKey == null || componentKey.isEmpty()) {
      throw new SQLException("lookupComponentIdByKey: componentKey is empty");
    }
    if (componentKey.matches("\\d+")) {
      return Long.parseLong(componentKey);
    }
    String sql =
        "SELECT id FROM repo_component WHERE venturedive_id = ? OR component_key = ? LIMIT 1";
    try (PreparedStatement ps = conn.prepareStatement(sql)) {
      ps.setString(1, componentKey);
      ps.setString(2, componentKey);
      try (ResultSet rs = ps.executeQuery()) {
        if (rs.next()) {
          return rs.getLong(1);
        }
      }
    }
    throw new SQLException(
        "No row in repo_component with venturedive_id or component_key = \""
            + componentKey
            + "\". Either correct COMPONENT_KEY in .env or pass a numeric id.");
  }

  /** Insert one row into {@code automation_run} and return its generated id. */
  public static long insertAutomationRun(
      Connection conn,
      long componentId,
      String commitId,
      int totalCases,
      int totalPassed,
      int totalFailed,
      int totalSkipped,
      String executionStart,
      String executionEnd,
      String executedAt)
      throws SQLException {
    String sql =
        "INSERT INTO automation_run ("
            + "component_id, master_branch_commit_id, total_test_cases, total_test_passed,"
            + " total_test_failed, total_test_skipped, execution_start_time,"
            + " execution_end_time, executed_at"
            + ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
    try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
      ps.setLong(1, componentId);
      ps.setString(2, commitId);
      ps.setInt(3, totalCases);
      ps.setInt(4, totalPassed);
      ps.setInt(5, totalFailed);
      ps.setInt(6, totalSkipped);
      ps.setString(7, executionStart);
      ps.setString(8, executionEnd);
      ps.setString(9, executedAt);
      ps.executeUpdate();
      try (ResultSet rs = ps.getGeneratedKeys()) {
        if (rs.next()) {
          return rs.getLong(1);
        }
      }
    }
    throw new SQLException("automation_run insert returned no generated key");
  }

  /** Insert one {@code test_case_execution} row per supplied {@link CqmRow}. */
  public static int insertTestExecutions(Connection conn, long automationRunId, List<CqmRow> rows)
      throws SQLException {
    if (rows == null || rows.isEmpty()) {
      return 0;
    }
    String sql =
        "INSERT INTO test_case_execution ("
            + "automation_run_id, test_case_id, test_case_name, test_case_status,"
            + " failure_reason, test_start_time, test_end_time, recorded_at"
            + ") VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
    int inserted = 0;
    try (PreparedStatement ps = conn.prepareStatement(sql)) {
      for (CqmRow r : rows) {
        ps.setLong(1, automationRunId);
        ps.setString(2, r.testCaseName); // test_case_id falls back to test_case_name in JS port
        ps.setString(3, r.testCaseName);
        ps.setString(4, r.testCaseStatus);
        if ("Failed".equals(r.testCaseStatus) && r.failureReason != null) {
          ps.setString(5, r.failureReason);
        } else {
          ps.setNull(5, java.sql.Types.VARCHAR);
        }
        ps.setString(6, r.testStartTime);
        ps.setString(7, r.testEndTime);
        ps.setString(8, r.recordedAt);
        ps.executeUpdate();
        inserted++;
      }
    }
    return inserted;
  }
}
