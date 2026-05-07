package com.company.project.reporting.cqm;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Standalone CQM helper. Connects via the same AWS-first / direct-fallback
 * chain the publisher uses, then prints up to 50 rows from {@code repo_component}
 * whose {@code component_key} or {@code venturedive_id} matches a substring.
 *
 * <p>Java equivalent of {@code automation/api-js/scripts/cqm-component-lookup.cjs}.
 *
 * <p>Run via:
 * <pre>
 *   gradlew.bat cqmComponentLookup --args="eduseekr"
 *   gradlew.bat cqmComponentLookup --args="vend_eduseekr"
 * </pre>
 *
 * <p>Prints nothing destructive — read-only SELECT.
 */
public final class CqmComponentLookupCli {

  private static final Logger log = LogManager.getLogger();

  private CqmComponentLookupCli() {}

  public static void main(String[] args) throws Exception {
    String pattern = args.length > 0 ? args[0] : "";
    if (pattern.isEmpty()) {
      log.error("[cqmLookup] Pass a search pattern, e.g. `gradlew cqmComponentLookup --args=\"eduseekr\"`");
      System.exit(1);
      return;
    }

    DirectCqmPublisher.Handle handle = openConnection();
    try (DirectCqmPublisher.Handle h = handle) {
      Connection conn = h.conn;
      String sql =
          "SELECT id, component_key, venturedive_id, name FROM repo_component"
              + " WHERE component_key LIKE ? OR venturedive_id LIKE ? OR name LIKE ?"
              + " ORDER BY component_key LIMIT 50";
      String like = "%" + pattern + "%";
      try (PreparedStatement ps = conn.prepareStatement(sql)) {
        ps.setString(1, like);
        ps.setString(2, like);
        ps.setString(3, like);
        try (ResultSet rs = ps.executeQuery()) {
          int count = 0;
          log.info("[cqmLookup] Matches for '" + pattern + "':");
          log.info(String.format("  %-6s | %-50s | %-50s | %s", "id", "component_key", "venturedive_id", "name"));
          log.info("  " + "-".repeat(140));
          while (rs.next()) {
            log.info(
                String.format(
                    "  %-6d | %-50s | %-50s | %s",
                    rs.getLong("id"),
                    nz(rs.getString("component_key")),
                    nz(rs.getString("venturedive_id")),
                    nz(rs.getString("name"))));
            count++;
          }
          log.info("[cqmLookup] " + count + " row(s).");
        }
      }
    }
  }

  private static String nz(String s) {
    return s == null ? "<null>" : s;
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
        log.warn("[cqmLookup] AWS path failed: " + t.getMessage());
        if (directAvailable && !directForbidden) {
          log.info("[cqmLookup] Falling back to DIRECT.");
          return openDirect();
        }
        throw new IllegalStateException("AWS path failed and direct fallback unavailable.", t);
      }
    }
    if (directAvailable && !directForbidden) return openDirect();
    throw new IllegalStateException("No usable CQM path. Check AWS_* / DB_* env.");
  }

  private static DirectCqmPublisher.Handle openDirect() throws Exception {
    DirectCqmPublisher.Config cfg = DirectCqmPublisher.resolveConfig();
    DirectCqmPublisher.validate(cfg);
    return DirectCqmPublisher.open(cfg);
  }
}
