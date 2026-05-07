package com.company.project.reporting.cqm;

import com.company.project.reporting.EnvLoader;
import java.sql.Connection;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Standalone CQM publisher (no Appium, no emulator).
 * <p>
 * Opens the CQM database the same way the {@link CqmReporter} does (AWS first,
 * direct DB fallback), resolves {@code COMPONENT_KEY}, and inserts one
 * {@code automation_run} row plus one fake {@code test_case_execution} row.
 * Prints the generated ids so you can verify them in the DB without having
 * to run the full Android suite.
 *
 * <p>Run via: {@code ./gradlew cqmSmokeTest}
 */
public final class CqmSmokeTestCli {

  private static final Logger log = LogManager.getLogger();

  private CqmSmokeTestCli() {}

  public static void main(String[] args) throws Exception {
    log.info("[cqmSmokeTest] ================ CQM SMOKE TEST ================");

    DirectCqmPublisher.Handle handle = openConnection();
    try (DirectCqmPublisher.Handle h = handle) {
      Connection conn = h.conn;
      log.info("[cqmSmokeTest] DB connection established (local tunnel port=" + h.tunnel.localPort() + ").");

      String componentKey = resolveComponentKey();
      long componentId = CqmDb.lookupComponentIdByKey(conn, componentKey);
      log.info("[cqmSmokeTest] Resolved COMPONENT_KEY '" + componentKey + "' -> component_id=" + componentId);

      String commitId = resolveCommitId();
      Instant now = Instant.now();
      String tsNow = formatDateTime(now);
      String tsThen = formatDateTime(now.minusSeconds(1));

      long runId =
          CqmDb.insertAutomationRun(conn, componentId, commitId, 1, 1, 0, 0, tsThen, tsNow, tsNow);
      log.info("[cqmSmokeTest] INSERT automation_run -> id=" + runId);

      CqmRow fake =
          new CqmRow(
              "cqmSmokeTest -- standalone publish from Mobile boilerplate",
              "Passed",
              null,
              tsThen,
              tsNow,
              tsNow);
      int inserted = CqmDb.insertTestExecutions(conn, runId, List.of(fake));
      log.info("[cqmSmokeTest] INSERT test_case_execution -> rows=" + inserted);

      log.info("[cqmSmokeTest] SUCCESS — automation_run id=" + runId + " (component_id=" + componentId + ", commit=" + commitId + ").");
      log.info("[cqmSmokeTest] Verify with:");
      log.info("[cqmSmokeTest]   SELECT ar.id, ar.component_id, rc.component_key, rc.venturedive_id, ar.master_branch_commit_id");
      log.info("[cqmSmokeTest]     FROM automation_run ar JOIN repo_component rc ON rc.id = ar.component_id WHERE ar.id = " + runId + ";");
    }

    log.info("[cqmSmokeTest] ================================================");
  }

  private static DirectCqmPublisher.Handle openConnection() throws Exception {
    boolean directForced = DirectCqmPublisher.directDbForced();
    boolean directForbidden = DirectCqmPublisher.directDbDisabledExplicitly();
    boolean directAvailable = DirectCqmPublisher.directDbAvailable();
    boolean awsReady = AwsCqmPublisher.awsPathConfigured();

    // Match CqmReporter#decide() routing rules.
    if (directForced) {
      log.info("[cqmSmokeTest] CQM_DIRECT_DB=1 -> using DIRECT path only.");
      return openDirect();
    }
    if (awsReady) {
      log.info("[cqmSmokeTest] AWS configured (preferred). Trying AWS first…");
      try {
        return AwsCqmPublisher.open();
      } catch (Throwable t) {
        log.warn("[cqmSmokeTest] AWS path failed: " + t.getMessage());
        if (directAvailable && !directForbidden) {
          log.info("[cqmSmokeTest] Falling back to DIRECT (DB_* env detected).");
          return openDirect();
        }
        throw new IllegalStateException(
            "AWS path failed and direct fallback is "
                + (directForbidden ? "disabled (CQM_DIRECT_DB=0)" : "not available (DB_* missing)")
                + ".",
            t);
      }
    }
    if (directAvailable && !directForbidden) {
      log.info("[cqmSmokeTest] AWS env incomplete; using DIRECT path.");
      return openDirect();
    }
    throw new IllegalStateException(
        "No usable CQM path: AWS env incomplete and "
            + (directForbidden
                ? "direct DB explicitly disabled (CQM_DIRECT_DB=0)."
                : "direct DB env (DB_HOST/USER/PASSWORD/NAME) not populated."));
  }

  private static DirectCqmPublisher.Handle openDirect() throws Exception {
    DirectCqmPublisher.Config cfg = DirectCqmPublisher.resolveConfig();
    DirectCqmPublisher.validate(cfg);
    return DirectCqmPublisher.open(cfg);
  }

  private static String resolveComponentKey() {
    String explicit = EnvLoader.get("COMPONENT_KEY");
    if (!explicit.isEmpty()) return explicit;
    String mobile = EnvLoader.get("COMPONENT_KEY_MOBILE");
    if (!mobile.isEmpty()) return mobile;
    String api = EnvLoader.get("COMPONENT_KEY_API");
    if (!api.isEmpty()) return api;
    String ui = EnvLoader.get("COMPONENT_KEY_UI");
    if (ui.isEmpty()) {
      throw new IllegalStateException("COMPONENT_KEY (or COMPONENT_KEY_MOBILE/API/UI) is required.");
    }
    return ui;
  }

  private static String resolveCommitId() {
    String explicit = EnvLoader.firstOf("COMMIT_ID", "CQM_COMMIT_ID");
    if (!explicit.isEmpty()) return explicit;
    return "smoke-test";
  }

  private static String formatDateTime(Instant when) {
    String tz = EnvLoader.get("CQM_TIMEZONE");
    ZoneId zone;
    try {
      zone = ZoneId.of(tz.isEmpty() ? "Asia/Karachi" : tz);
    } catch (Exception e) {
      zone = ZoneId.of("Asia/Karachi");
    }
    return DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(zone).format(when);
  }
}
