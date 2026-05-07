package com.company.project.reporting;

import java.time.Instant;
import java.util.List;
import org.testng.ITestResult;

/**
 * Layer-agnostic test result record consumed by the TestRail and CQM reporters.
 * <p>
 * Equivalent of {@code automation/api-js/reporters/reporterUtils.cjs#toRecord}.
 * Built from a TestNG {@link ITestResult} so the same record can be serialised
 * to TestRail HTTP payloads or CQM SQL rows.
 */
public final class TestRecord {

  /** {@code passed} / {@code failed} / {@code skipped}. */
  public enum Status {
    PASSED,
    FAILED,
    SKIPPED;

    public String lower() {
      return name().toLowerCase();
    }
  }

  private final String title;
  private final String fullTitle;
  private final List<String> titlePath;
  private final Status status;
  private final long durationMs;
  private final Instant startedAt;
  private final Instant endedAt;
  private final String errorMessage;
  private final String filePath;

  public TestRecord(
      String title,
      String fullTitle,
      List<String> titlePath,
      Status status,
      long durationMs,
      Instant startedAt,
      Instant endedAt,
      String errorMessage,
      String filePath) {
    this.title = title == null ? "" : title;
    this.fullTitle = fullTitle == null ? "" : fullTitle;
    this.titlePath = titlePath == null ? List.of() : List.copyOf(titlePath);
    this.status = status == null ? Status.FAILED : status;
    this.durationMs = Math.max(0L, durationMs);
    this.startedAt = startedAt == null ? Instant.now() : startedAt;
    this.endedAt = endedAt == null ? this.startedAt : endedAt;
    this.errorMessage = errorMessage == null ? "" : errorMessage;
    this.filePath = filePath == null ? "" : filePath;
  }

  public static TestRecord from(ITestResult result) {
    String methodName = result.getMethod().getMethodName();
    String description = result.getMethod().getDescription();
    // TestRail / CQM extract TC-IDs from the title — prefer the @Test description
    // when present (lets users carry "TC-MOBILE-001 ..." without renaming methods).
    String title = (description == null || description.isEmpty()) ? methodName : description;

    String className = result.getTestClass().getName();
    String fullTitle = className + "." + methodName + (title.equals(methodName) ? "" : " — " + title);

    Status status;
    switch (result.getStatus()) {
      case ITestResult.SUCCESS:
        status = Status.PASSED;
        break;
      case ITestResult.SKIP:
        status = Status.SKIPPED;
        break;
      default:
        status = Status.FAILED;
    }

    long startMs = result.getStartMillis();
    long endMs = result.getEndMillis() == 0 ? startMs : result.getEndMillis();
    long duration = Math.max(0L, endMs - startMs);

    String errorMessage = "";
    Throwable t = result.getThrowable();
    if (t != null) {
      errorMessage = t.getMessage() != null ? t.getMessage() : t.toString();
    }

    return new TestRecord(
        title,
        fullTitle,
        List.of(className, methodName),
        status,
        duration,
        Instant.ofEpochMilli(startMs),
        Instant.ofEpochMilli(endMs),
        errorMessage,
        className.replace('.', '/') + ".java");
  }

  public String title() {
    return title;
  }

  public String fullTitle() {
    return fullTitle;
  }

  public List<String> titlePath() {
    return titlePath;
  }

  public Status status() {
    return status;
  }

  public long durationMs() {
    return durationMs;
  }

  public Instant startedAt() {
    return startedAt;
  }

  public Instant endedAt() {
    return endedAt;
  }

  public String errorMessage() {
    return errorMessage;
  }

  public String filePath() {
    return filePath;
  }
}
