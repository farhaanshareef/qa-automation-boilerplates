package com.company.project.reporting.testrail;

import java.util.List;

/**
 * One parsed entry from {@code testcases.md}.
 * <p>
 * Mirrors the flat schema accepted by the BE-Automation importer:
 * <pre>
 * ## Test Case ID: TC-MOBILE-NNN
 * Title: ...
 * Module: ...
 * Actor: ...
 * Label: ...
 * Type: ...
 * Priority: ...
 *
 * Steps:
 * 1. ...
 *
 * Expected Result:
 * ...
 *
 * ---
 * </pre>
 */
public final class TestCaseDoc {
  public final String caseId;
  public final String title;
  public final String module;
  public final String actor;
  public final String label;
  public final String type;
  public final String priority;
  public final List<String> steps;
  public final String expectedResult;
  public final String description;

  public TestCaseDoc(
      String caseId,
      String title,
      String module,
      String actor,
      String label,
      String type,
      String priority,
      List<String> steps,
      String expectedResult,
      String description) {
    this.caseId = caseId;
    this.title = title;
    this.module = module;
    this.actor = actor;
    this.label = label;
    this.type = type;
    this.priority = priority;
    this.steps = steps == null ? List.of() : List.copyOf(steps);
    this.expectedResult = expectedResult == null ? "" : expectedResult;
    this.description = description == null ? "" : description;
  }
}
