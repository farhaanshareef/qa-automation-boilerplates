package com.company.project.reporting.cqm;

import com.company.project.reporting.EnvLoader;
import com.company.project.reporting.TestRecord;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.testng.IReporter;
import org.testng.ISuite;
import org.testng.ISuiteResult;
import org.testng.ITestContext;
import org.testng.ITestResult;
import org.testng.xml.XmlSuite;

/**
 * TestNG {@link IReporter} that pushes results to the CQM (Sonar) MySQL DB at
 * end of suite.
 * <p>
 * Java port of {@code automation/api-js/reporters/cqmReporter.cjs}.
 *
 * <p>Routing precedence (preserved from BE-Automation):
 * <ol>
 *   <li>{@code CQM_DIRECT_DB=1} → force direct path, skip AWS entirely.</li>
 *   <li>{@code AWS_*} fully populated → AWS first; fall back to direct on failure
 *       only when {@code DB_*} are also populated and {@code CQM_DIRECT_DB} is
 *       not explicitly {@code 0/false/no}.</li>
 *   <li>AWS env incomplete + {@code DB_*} populated → direct only.</li>
 *   <li>Neither path usable → log a warning and skip publish.</li>
 * </ol>
 *
 * <p>Disabled by default; opt in by setting {@code CQM_INTEGRATION=1}.
 */
public class CqmReporter implements IReporter {

  private static final Logger log = LogManager.getLogger();
  private static final String DEFAULT_TIMEZONE = "Asia/Karachi";
  private static final int FAILURE_REASON_HARD_LIMIT = 250;
  private static final int FAILURE_REASON_LINE_LIMIT = 2;
  private static final Set<String> FAILURE_LINE_TOKENS =
      new HashSet<>(Arrays.asList("expected", "received", "error", "timed out", "expect", "assert"));

  @Override
  public void generateReport(List<XmlSuite> xmlSuites, List<ISuite> suites, String outputDirectory) {
    if (!cqmEnabled()) {
      log.info("[CqmReporter] Disabled — CQM_INTEGRATION is not 1/true/yes; skipping CQM publish.");
      return;
    }

    log.info("[CqmReporter] ================ CQM REPORT ================");
    log.info("[CqmReporter] Starting CQM publish flow…");

    Instant startTime = Instant.now();
    List<TestRecord> records = collectRecords(suites);
    if (suites != null && !suites.isEmpty()) {
      // The earliest test start time in the suite is a better "execution_start_time"
      // than now() — use it to mirror the JS reporter which seeds startTime in onInit.
      long minStart = records.stream().mapToLong(r -> r.startedAt().toEpochMilli()).min().orElse(System.currentTimeMillis());
      startTime = Instant.ofEpochMilli(minStart);
    }

    int passed = 0;
    int failed = 0;
    int skipped = 0;
    List<CqmRow> rows = new ArrayList<>();
    for (TestRecord rec : records) {
      CqmRow row = toRow(rec);
      rows.add(row);
      switch (rec.status()) {
        case PASSED:  passed++;  break;
        case SKIPPED: skipped++; break;
        default:      failed++;
      }
    }
    log.info(
        "[CqmReporter] Collected "
            + rows.size()
            + " test(s) (passed="
            + passed
            + ", failed="
            + failed
            + ", skipped="
            + skipped
            + ").");

    Decision decision = decide();
    log.info("[CqmReporter] Routing — " + decision.reason);

    if (decision.primary == null) {
      log.warn("[CqmReporter] No usable CQM path (set AWS_* + SSH_* for AWS path, or DB_* for direct path). Skipping publish.");
      return;
    }

    boolean ok = false;
    Throwable lastError = null;

    if (decision.primary == Path.AWS) {
      try {
        runPath(Path.AWS, rows, passed, failed, skipped, startTime);
        ok = true;
      } catch (Throwable t) {
        lastError = t;
        log.warn("[CqmReporter] AWS path failed: " + t.getMessage());
        if (decision.fallback == Path.DIRECT) {
          log.info("[CqmReporter] Falling back to DIRECT (DB_* env detected; AWS unavailable).");
          try {
            runPath(Path.DIRECT, rows, passed, failed, skipped, startTime);
            ok = true;
            lastError = null;
          } catch (Throwable t2) {
            lastError = t2;
            log.warn("[CqmReporter] Direct fallback also failed: " + t2.getMessage());
          }
        }
      }
    } else { // DIRECT only
      try {
        runPath(Path.DIRECT, rows, passed, failed, skipped, startTime);
        ok = true;
      } catch (Throwable t) {
        lastError = t;
      }
    }

    if (!ok && lastError != null) {
      log.error("[CqmReporter] FAILED — Failed to report to CQM DB:", lastError);
    }
    log.info("[CqmReporter] ============================================");
  }

  // ---- Routing ------------------------------------------------------------

  private enum Path { AWS, DIRECT }

  private static final class Decision {
    final Path primary;
    final Path fallback;
    final String reason;

    Decision(Path primary, Path fallback, String reason) {
      this.primary = primary;
      this.fallback = fallback;
      this.reason = reason;
    }
  }

  private static Decision decide() {
    boolean directAvailable = DirectCqmPublisher.directDbAvailable();
    boolean directForced = DirectCqmPublisher.directDbForced();
    boolean directForbidden = DirectCqmPublisher.directDbDisabledExplicitly();
    boolean awsReady = AwsCqmPublisher.awsPathConfigured();

    if (directForced) {
      return new Decision(Path.DIRECT, null, "CQM_DIRECT_DB=1 forces direct DB; AWS path skipped.");
    }
    if (awsReady) {
      Path fallback = (directAvailable && !directForbidden) ? Path.DIRECT : null;
      String reason =
          directAvailable && !directForbidden
              ? "AWS configured (preferred); direct DB available as fallback."
              : directForbidden
                  ? "AWS configured (preferred); direct fallback disabled by CQM_DIRECT_DB=0."
                  : "AWS configured (preferred); no direct fallback (DB_* not set).";
      return new Decision(Path.AWS, fallback, reason);
    }
    if (directAvailable && !directForbidden) {
      return new Decision(Path.DIRECT, null, "AWS env incomplete; falling through to direct DB.");
    }
    return new Decision(
        null,
        null,
        "Neither path is usable: AWS env incomplete and "
            + (directForbidden
                ? "direct DB explicitly disabled (CQM_DIRECT_DB=0)."
                : "direct DB env (DB_HOST/USER/PASSWORD/NAME) not populated."));
  }

  // ---- Publish ------------------------------------------------------------

  private void runPath(
      Path path, List<CqmRow> rows, int passed, int failed, int skipped, Instant startTime) throws Exception {
    DirectCqmPublisher.Handle handle;
    if (path == Path.AWS) {
      log.info("[CqmReporter] Mode: AWS (Secrets Manager + SSH tunnel + JDBC).");
      handle = AwsCqmPublisher.open();
    } else {
      log.info("[CqmReporter] Mode: DIRECT (SSH tunnel + JDBC, no AWS Secrets Manager).");
      DirectCqmPublisher.Config cfg = DirectCqmPublisher.resolveConfig();
      DirectCqmPublisher.validate(cfg);
      handle = DirectCqmPublisher.open(cfg);
    }

    try (DirectCqmPublisher.Handle h = handle) {
      Connection conn = h.conn;
      log.info("[CqmReporter] DB connection established (local tunnel port=" + h.tunnel.localPort() + ").");

      String componentKey = resolveComponentKey();
      long componentId = CqmDb.lookupComponentIdByKey(conn, componentKey);
      String commitId = resolveCommitId();
      String executionStart = formatDateTime(startTime);
      String executionEnd = formatDateTime(Instant.now());
      int total = passed + failed + skipped;

      log.info(
          "[CqmReporter] Inserting automation_run for component="
              + componentKey
              + " (id="
              + componentId
              + "), commit="
              + commitId);

      long automationRunId =
          CqmDb.insertAutomationRun(
              conn,
              componentId,
              commitId,
              total,
              passed,
              failed,
              skipped,
              executionStart,
              executionEnd,
              executionEnd);

      int inserted = CqmDb.insertTestExecutions(conn, automationRunId, rows);
      log.info(
          "[CqmReporter] SUCCESS — Inserted automation_run="
              + automationRunId
              + ", tests="
              + inserted
              + " ("
              + (path == Path.AWS ? "AWS" : "direct")
              + " mode).");
    }
  }

  // ---- Collection ---------------------------------------------------------

  private static List<TestRecord> collectRecords(List<ISuite> suites) {
    List<TestRecord> out = new ArrayList<>();
    for (ISuite suite : suites) {
      for (Map.Entry<String, ISuiteResult> entry : suite.getResults().entrySet()) {
        ITestContext ctx = entry.getValue().getTestContext();
        for (ITestResult r : ctx.getPassedTests().getAllResults())  out.add(TestRecord.from(r));
        for (ITestResult r : ctx.getFailedTests().getAllResults())  out.add(TestRecord.from(r));
        for (ITestResult r : ctx.getSkippedTests().getAllResults()) out.add(TestRecord.from(r));
      }
    }
    return out;
  }

  // ---- Row construction ---------------------------------------------------

  static CqmRow toRow(TestRecord rec) {
    String status;
    String failureReason = null;
    switch (rec.status()) {
      case PASSED:  status = "Passed";  break;
      case SKIPPED: status = "Skipped"; break;
      default:
        status = "Failed";
        failureReason = cleanFailureReason(rec.errorMessage().isEmpty() ? "Unknown error" : rec.errorMessage());
    }
    String start = formatDateTime(rec.startedAt());
    String end = formatDateTime(rec.endedAt());
    String now = formatDateTime(Instant.now());
    String name = rec.fullTitle().isEmpty() ? rec.title() : rec.fullTitle();
    name = name.replaceAll("\\s+@\\S+", "").trim(); // strip "@tag" annotations like JS does
    return new CqmRow(name, status, failureReason, start, end, now);
  }

  // ---- Helpers ------------------------------------------------------------

  private static boolean cqmEnabled() {
    String n = EnvLoader.get("CQM_INTEGRATION").toLowerCase();
    return "1".equals(n) || "true".equals(n) || "yes".equals(n);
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
    return currentGitCommitId();
  }

  private static String currentGitCommitId() {
    try {
      ProcessBuilder pb = new ProcessBuilder("git", "rev-parse", "HEAD");
      pb.redirectErrorStream(false);
      Process proc = pb.start();
      try (BufferedReader br =
          new BufferedReader(new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
        String line = br.readLine();
        proc.waitFor();
        return line == null ? "unknown" : line.trim();
      }
    } catch (Exception e) {
      return "unknown";
    }
  }

  private static String formatDateTime(Instant when) {
    String tz = EnvLoader.get("CQM_TIMEZONE");
    ZoneId zone;
    try {
      zone = ZoneId.of(tz.isEmpty() ? DEFAULT_TIMEZONE : tz);
    } catch (Exception e) {
      zone = ZoneId.of(DEFAULT_TIMEZONE);
    }
    return DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(zone).format(when);
  }

  /** Boil long stack traces / assertion errors down to the most useful 1-2 lines. */
  static String cleanFailureReason(String message) {
    if (message == null) return "";
    String noAnsi = message.replaceAll("\\u001B\\[[;\\d]*m", "");
    String[] lines = noAnsi.split("\\R");
    StringBuilder picked = new StringBuilder();
    int taken = 0;
    for (String line : lines) {
      if (taken >= FAILURE_REASON_LINE_LIMIT) break;
      String lower = line.toLowerCase();
      for (String token : FAILURE_LINE_TOKENS) {
        if (lower.contains(token)) {
          if (picked.length() > 0) picked.append(' ');
          picked.append(line.trim());
          taken++;
          break;
        }
      }
    }
    String result = picked.length() > 0 ? picked.toString().trim() : noAnsi.trim();
    if (result.length() > FAILURE_REASON_HARD_LIMIT) {
      result = result.substring(0, FAILURE_REASON_HARD_LIMIT);
    }
    return result;
  }
}
