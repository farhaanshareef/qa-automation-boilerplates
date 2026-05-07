package com.company.project.reporting.cqm;

import com.company.project.reporting.EnvLoader;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Standalone CQM helper. Lists the latest N rows from {@code automation_run}
 * (joined to {@code repo_component}) so you can verify a publish landed
 * without trusting a possibly-cached dashboard.
 *
 * <p>Java equivalent of {@code automation/api-js/scripts/cqm-recent-runs.cjs}.
 *
 * <p>Usage:
 * <pre>
 *   gradlew.bat cqmRecentRuns                                  # latest 10 across all components
 *   gradlew.bat cqmRecentRuns --args="20"                      # latest 20 across all components
 *   gradlew.bat cqmRecentRuns --args="20 vend_eduseekr_platform_be"   # latest 20 for a single component
 * </pre>
 *
 * <p>Read-only SELECT only. Uses the same AWS-first / direct-fallback chain
 * as {@link CqmReporter}.
 */
public final class CqmRecentRunsCli {

  private static final Logger log = LogManager.getLogger();

  private CqmRecentRunsCli() {}

  public static void main(String[] args) throws Exception {
    int limit = 10;
    String componentFilter = null;
    if (args.length >= 1 && !args[0].isEmpty()) {
      try {
        limit = Math.max(1, Math.min(200, Integer.parseInt(args[0])));
      } catch (NumberFormatException nfe) {
        componentFilter = args[0];
      }
    }
    if (args.length >= 2 && !args[1].isEmpty()) {
      componentFilter = args[1];
    }

    DirectCqmPublisher.Handle handle = openConnection();
    try (DirectCqmPublisher.Handle h = handle) {
      Connection conn = h.conn;

      StringBuilder sql =
          new StringBuilder(
              "SELECT ar.id, ar.component_id, rc.component_key, rc.venturedive_id,"
                  + " ar.master_branch_commit_id AS commit_id,"
                  + " ar.total_test_cases   AS total,"
                  + " ar.total_test_passed  AS pass,"
                  + " ar.total_test_failed  AS fail,"
                  + " ar.total_test_skipped AS skip,"
                  + " ar.execution_start_time, ar.execution_end_time, ar.executed_at"
                  + " FROM automation_run ar"
                  + " JOIN repo_component rc ON rc.id = ar.component_id");
      if (componentFilter != null) {
        sql.append(" WHERE rc.component_key = ? OR rc.venturedive_id = ?");
      }
      sql.append(" ORDER BY ar.id DESC LIMIT ?");

      try (PreparedStatement ps = conn.prepareStatement(sql.toString())) {
        int idx = 1;
        if (componentFilter != null) {
          ps.setString(idx++, componentFilter);
          ps.setString(idx++, componentFilter);
        }
        ps.setInt(idx, limit);

        try (ResultSet rs = ps.executeQuery()) {
          log.info(
              "[cqmRecentRuns] Latest "
                  + limit
                  + " automation_run row(s)"
                  + (componentFilter != null ? " for '" + componentFilter + "'" : "")
                  + ":");
          log.info(
              String.format(
                  "  %-7s | %-35s | %-25s | %5s | %5s | %5s | %5s | %-19s | %-19s",
                  "id", "component_key", "commit_id", "total", "pass", "fail", "skip", "exec_start", "executed_at"));
          log.info("  " + "-".repeat(170));
          int count = 0;
          while (rs.next()) {
            log.info(
                String.format(
                    "  %-7d | %-35s | %-25s | %5d | %5d | %5d | %5d | %-19s | %-19s",
                    rs.getLong("id"),
                    nz(rs.getString("component_key")),
                    truncate(nz(rs.getString("commit_id")), 25),
                    rs.getInt("total"),
                    rs.getInt("pass"),
                    rs.getInt("fail"),
                    rs.getInt("skip"),
                    nz(toStr(rs.getTimestamp("execution_start_time"))),
                    nz(toStr(rs.getTimestamp("executed_at")))));
            count++;
          }
          log.info("[cqmRecentRuns] " + count + " row(s).");
        }
      }
    }
  }

  private static String nz(String s) {
    return s == null ? "<null>" : s;
  }

  private static String truncate(String s, int len) {
    return s.length() <= len ? s : s.substring(0, len - 1) + "…";
  }

  private static String toStr(java.sql.Timestamp ts) {
    return ts == null ? null : ts.toString().substring(0, 19);
  }

  private static DirectCqmPublisher.Handle openConnection() throws Exception {
    boolean directForced = DirectCqmPublisher.directDbForced();
    boolean directForbidden = DirectCqmPublisher.directDbDisabledExplicitly();
    boolean directAvailable = DirectCqmPublisher.directDbAvailable();
    boolean awsReady = AwsCqmPublisher.awsPathConfigured();

    if (directForced) return openDirect();
    if (awsReady) {
      try {
        return AwsCqmPublisher.open();
      } catch (Throwable t) {
        log.warn("[cqmRecentRuns] AWS path failed: " + t.getMessage());
        if (directAvailable && !directForbidden) {
          log.info("[cqmRecentRuns] Falling back to DIRECT.");
          return openDirect();
        }
        throw new IllegalStateException("AWS path failed and direct fallback unavailable.", t);
      }
    }
    if (directAvailable && !directForbidden) return openDirect();
    String tz = EnvLoader.get("CQM_TIMEZONE");
    log.warn("[cqmRecentRuns] (timezone configured: " + (tz.isEmpty() ? "Asia/Karachi" : tz) + ")");
    throw new IllegalStateException("No usable CQM path. Check AWS_* / DB_* env.");
  }

  private static DirectCqmPublisher.Handle openDirect() throws Exception {
    DirectCqmPublisher.Config cfg = DirectCqmPublisher.resolveConfig();
    DirectCqmPublisher.validate(cfg);
    return DirectCqmPublisher.open(cfg);
  }
}
