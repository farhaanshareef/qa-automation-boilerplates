package com.company.project.reporting.testrail;

import com.company.project.reporting.TestRecord;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.testng.IReporter;
import org.testng.ISuite;
import org.testng.ISuiteResult;
import org.testng.ITestContext;
import org.testng.ITestNGMethod;
import org.testng.ITestResult;
import org.testng.xml.XmlSuite;

/**
 * TestNG {@link IReporter} that publishes results to TestRail at end of suite.
 * <p>
 * Java port of {@code automation/api-js/reporters/testrailReporter.cjs} +
 * {@code automation/api-js/testrail/publishRecords.cjs}.
 *
 * <p>Disabled by default; opt in by setting {@code TESTRAIL_INTEGRATION=true}.
 *
 * <p>Behaviour preserved 1:1 from BE-Automation:
 * <ul>
 *   <li>Test titles are scanned for {@code [A-Z]+-[A-Z]+-\d+} (e.g. {@code TC-MOBILE-001}).</li>
 *   <li>Each TC-id is mapped to a TestRail case id via {@code caseMapping.json}.</li>
 *   <li>Status: passed = 1, failed = 5, skipped is NOT posted (TestRail rejects status 3).</li>
 *   <li>Run id is read from {@code runContext.json}.</li>
 *   <li>Posts via a single {@code POST /add_results_for_cases/<runId>} call.</li>
 * </ul>
 */
public class TestRailReporter implements IReporter {

  private static final Logger log = LogManager.getLogger();
  private static final Pattern AUTOMATION_ID_PATTERN = Pattern.compile("[A-Z]+-[A-Z]+-\\d+");
  private static final int STATUS_PASSED = 1;
  private static final int STATUS_FAILED = 5;

  @Override
  public void generateReport(List<XmlSuite> xmlSuites, List<ISuite> suites, String outputDirectory) {
    TestRailConfig cfg = TestRailConfig.fromEnv();

    if (!cfg.enabled()) {
      log.info("[TestRail] Disabled (set TESTRAIL_INTEGRATION=true to enable). Skipping publish.");
      return;
    }

    if (!cfg.hasRequired()) {
      log.warn("[TestRail] Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID. Skipping publish.");
      return;
    }

    List<TestRecord> records = collectRecords(suites);
    if (records.isEmpty()) {
      log.warn("[TestRail] No test results collected from suites — nothing to publish.");
      return;
    }

    try {
      publish(records, cfg);
    } catch (RuntimeException e) {
      log.warn("[TestRail] Publish failed: " + e.getMessage(), e);
    }
  }

  private static List<TestRecord> collectRecords(List<ISuite> suites) {
    List<TestRecord> records = new ArrayList<>();
    for (ISuite suite : suites) {
      for (Map.Entry<String, ISuiteResult> entry : suite.getResults().entrySet()) {
        ITestContext ctx = entry.getValue().getTestContext();
        addAll(records, ctx.getPassedTests().getAllResults());
        addAll(records, ctx.getFailedTests().getAllResults());
        addAll(records, ctx.getSkippedTests().getAllResults());
      }
    }
    return records;
  }

  private static void addAll(List<TestRecord> sink, java.util.Collection<ITestResult> results) {
    for (ITestResult r : results) {
      sink.add(TestRecord.from(r));
    }
  }

  private void publish(List<TestRecord> records, TestRailConfig cfg) {
    MappingStore mappingStore =
        new MappingStore(TestRailConfig.DEFAULT_MAPPING_FILE, TestRailConfig.DEFAULT_RUN_CONTEXT_FILE);
    Map<String, Long> mapping = mappingStore.loadMapping();
    Map<String, Object> runContext = mappingStore.loadRunContext();

    Object runIdObj = runContext.get("runId");
    if (runIdObj == null) {
      log.warn("[TestRail] No runId in " + mappingStore.runContextFile() + ". Run `gradle testRailCreateRun` first.");
      return;
    }
    long runId = ((Number) runIdObj).longValue();

    // De-dupe by case id (last result wins) — same as the JS Map<caseId,result>.
    Map<Long, Map<String, Object>> resultsByCaseId = new LinkedHashMap<>();
    int skippedCount = 0;
    int unmappedCount = 0;

    for (TestRecord rec : records) {
      if (rec.status() == TestRecord.Status.SKIPPED) {
        skippedCount++;
        continue;
      }
      List<String> tcIds = extractAutomationIds(rec.fullTitle().isEmpty() ? rec.title() : rec.fullTitle());
      if (tcIds.isEmpty()) {
        // Also try the bare title as a fallback so methods like "TC-MOBILE-001 ..." get picked up.
        tcIds = extractAutomationIds(rec.title());
      }
      for (String tcId : tcIds) {
        Long caseId = mapping.get(tcId);
        if (caseId == null) {
          unmappedCount++;
          log.warn("[TestRail] No mapping for " + tcId + " — skipping. Run `gradle testRailImport` to refresh caseMapping.json.");
          continue;
        }
        resultsByCaseId.put(caseId, buildResult(rec, tcId, caseId, cfg));
      }
    }

    if (skippedCount > 0) {
      log.info(
          "[TestRail] Filtered "
              + skippedCount
              + " skipped record(s) — TestRail rejects status_id 3 (Untested); those cases stay Untested in the run.");
    }

    if (resultsByCaseId.isEmpty()) {
      log.warn(
          "[TestRail] Nothing to post (mapped="
              + 0
              + ", skipped="
              + skippedCount
              + ", unmapped="
              + unmappedCount
              + "). Check that test descriptions contain TC-MOBILE-NNN and caseMapping.json is up to date.");
      return;
    }

    TestRailClient client = new TestRailClient(cfg.url(), cfg.username(), cfg.password());
    List<Map<String, Object>> payload = new ArrayList<>(resultsByCaseId.values());
    JsonNode response = client.addResultsForCases(runId, payload);
    assertAddResultsOk(response);
    log.info("[TestRail] Published " + resultsByCaseId.size() + " result(s) to run " + runId + ".");
  }

  static List<String> extractAutomationIds(String title) {
    List<String> ids = new ArrayList<>();
    if (title == null || title.isEmpty()) {
      return ids;
    }
    Matcher m = AUTOMATION_ID_PATTERN.matcher(title);
    while (m.find()) {
      ids.add(m.group());
    }
    return ids;
  }

  private static Map<String, Object> buildResult(TestRecord rec, String tcId, long caseId, TestRailConfig cfg) {
    Map<String, Object> result = new LinkedHashMap<>();
    result.put("case_id", caseId);
    result.put("status_id", rec.status() == TestRecord.Status.PASSED ? STATUS_PASSED : STATUS_FAILED);
    result.put("comment", buildComment(rec, tcId));
    result.put("elapsed", elapsedFor(rec.durationMs()));
    if (cfg.customExecutionernameId() != null) {
      result.put("custom_executionername", cfg.customExecutionernameId());
    }
    return result;
  }

  /**
   * Build the comment string posted alongside the result. Includes test title,
   * TC-id, file path, and (on failure) the error message.
   */
  static String buildComment(TestRecord rec, String tcId) {
    StringBuilder sb = new StringBuilder();
    if (rec.status() == TestRecord.Status.PASSED) {
      sb.append("Automated test passed.");
    } else {
      sb.append("Automated test failed.");
    }
    sb.append("\n\n");
    sb.append("Automation Case ID: ").append(tcId).append('\n');
    sb.append("Test: ").append(rec.fullTitle().isEmpty() ? rec.title() : rec.fullTitle()).append('\n');
    if (!rec.filePath().isEmpty()) {
      sb.append("File: ").append(rec.filePath()).append('\n');
    }
    if (rec.status() != TestRecord.Status.PASSED && !rec.errorMessage().isEmpty()) {
      sb.append("\nError:\n").append(rec.errorMessage());
    }
    return sb.toString();
  }

  static String elapsedFor(long durationMs) {
    long seconds = Math.max(1L, (long) Math.ceil(durationMs / 1000.0));
    return seconds + "s";
  }

  /**
   * The /add_results_for_cases endpoint returns an array of created results. If
   * any row carries an "error" string, treat the whole publish as failed (same
   * contract as {@code assertTestRailAddResultsOk} in the JS port).
   */
  private static void assertAddResultsOk(JsonNode data) {
    if (data == null || data.isMissingNode() || data.isNull()) {
      return;
    }
    JsonNode rows = data.isArray() ? data : data.get("results");
    if (rows == null || !rows.isArray() || rows.size() == 0) {
      return;
    }
    StringBuilder errors = new StringBuilder();
    int rejected = 0;
    int total = rows.size();
    for (JsonNode row : rows) {
      JsonNode err = row.get("error");
      if (err != null && err.isTextual() && !err.asText().isEmpty()) {
        rejected++;
        if (rejected <= 3) {
          if (errors.length() > 0) errors.append("; ");
          JsonNode caseIdNode = row.get("case_id");
          errors
              .append(caseIdNode == null ? "?" : caseIdNode.asText())
              .append(": ")
              .append(err.asText());
        }
      }
    }
    if (rejected > 0) {
      throw new RuntimeException(
          "TestRail add_results_for_cases rejected " + rejected + "/" + total + " row(s). Examples: " + errors);
    }
  }

  // Reserved for future use — TestNG IReporter has no direct hook into method tags.
  @SuppressWarnings("unused")
  private static String describe(ITestNGMethod method) {
    return method.getDescription() == null ? method.getMethodName() : method.getDescription();
  }
}
