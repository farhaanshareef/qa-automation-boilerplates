package com.company.project.reporting.cqm;

/**
 * One row destined for the CQM {@code test_case_execution} table. Built from a
 * {@code TestRecord} by {@link CqmReporter#toRow}. Mirrors the keys produced
 * by {@code recordOne()} in {@code automation/api-js/reporters/cqmReporter.cjs}.
 */
public final class CqmRow {
  public final String testCaseName;
  public final String testCaseStatus; // "Passed" / "Failed" / "Skipped"
  public final String failureReason;  // nullable; only set when status == "Failed"
  public final String testStartTime;  // formatted "yyyy-MM-dd HH:mm:ss" in CQM_TIMEZONE
  public final String testEndTime;
  public final String recordedAt;

  public CqmRow(
      String testCaseName,
      String testCaseStatus,
      String failureReason,
      String testStartTime,
      String testEndTime,
      String recordedAt) {
    this.testCaseName = testCaseName;
    this.testCaseStatus = testCaseStatus;
    this.failureReason = failureReason;
    this.testStartTime = testStartTime;
    this.testEndTime = testEndTime;
    this.recordedAt = recordedAt;
  }
}
