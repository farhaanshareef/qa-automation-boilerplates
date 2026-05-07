package com.company.project.reporting.testrail;

import com.company.project.reporting.EnvLoader;
import java.io.File;

/**
 * Static config holder for TestRail.
 * Equivalent of {@code automation/api-js/testrail/config/testrailConfig.cjs}.
 */
public final class TestRailConfig {

  /** Default location for the case mapping (TC-MOBILE-NNN -> TestRail case id). */
  public static final File DEFAULT_MAPPING_FILE =
      new File(System.getProperty("user.dir"), "src/main/resources/testrail/caseMapping.json");

  /** Default location for the active run context (runId, runUrl, etc.). */
  public static final File DEFAULT_RUN_CONTEXT_FILE =
      new File(System.getProperty("user.dir"), "src/main/resources/testrail/runContext.json");

  private final boolean enabled;
  private final String url;
  private final String username;
  private final String password;
  private final String projectId;
  private final String projectName;
  private final String runName;
  private final String environment;
  private final String testCasesFile;
  private final Integer customQanameId;
  private final Integer templateId;
  private final Integer customExecutionernameId;

  private TestRailConfig(
      boolean enabled,
      String url,
      String username,
      String password,
      String projectId,
      String projectName,
      String runName,
      String environment,
      String testCasesFile,
      Integer customQanameId,
      Integer templateId,
      Integer customExecutionernameId) {
    this.enabled = enabled;
    this.url = url;
    this.username = username;
    this.password = password;
    this.projectId = projectId;
    this.projectName = projectName;
    this.runName = runName;
    this.environment = environment;
    this.testCasesFile = testCasesFile;
    this.customQanameId = customQanameId;
    this.templateId = templateId;
    this.customExecutionernameId = customExecutionernameId;
  }

  public static TestRailConfig fromEnv() {
    return new TestRailConfig(
        EnvLoader.getBool("TESTRAIL_INTEGRATION", false),
        EnvLoader.get("TESTRAIL_URL"),
        EnvLoader.get("TESTRAIL_USERNAME"),
        EnvLoader.get("TESTRAIL_PASSWORD"),
        EnvLoader.get("TESTRAIL_PROJECT_ID"),
        EnvLoader.get("TESTRAIL_PROJECT_NAME", "Mobile Automation"),
        EnvLoader.get("TESTRAIL_RUN_NAME", "Mobile TestNG Automated Run"),
        EnvLoader.get("TESTRAIL_ENVIRONMENT", "local"),
        EnvLoader.get("TESTRAIL_TESTCASES_FILE", "src/test/resources/testrail/testcases.md"),
        optionalNaturalNumber("TESTRAIL_CUSTOM_QANAME"),
        optionalNaturalNumber("TESTRAIL_TEMPLATE_ID"),
        optionalNaturalNumber("TESTRAIL_CUSTOM_EXECUTIONERNAME"));
  }

  /**
   * Mirrors {@code env.cjs#optionalNaturalNumber}. TestRail dropdowns are stored
   * as natural numbers in the API; only digits are accepted.
   */
  private static Integer optionalNaturalNumber(String envKey) {
    String raw = EnvLoader.get(envKey);
    if (raw.isEmpty()) {
      return null;
    }
    if (!raw.matches("\\d+")) {
      throw new IllegalArgumentException(
          envKey
              + " must be a non-negative integer (digits only). This is the TestRail dropdown option id, not a label. Got: "
              + raw);
    }
    return Integer.parseInt(raw);
  }

  public boolean enabled() {
    return enabled;
  }

  public boolean hasRequired() {
    return !url.isEmpty() && !username.isEmpty() && !password.isEmpty() && !projectId.isEmpty();
  }

  public String url() { return url; }
  public String username() { return username; }
  public String password() { return password; }
  public String projectId() { return projectId; }
  public String projectName() { return projectName; }
  public String runName() { return runName; }
  public String environment() { return environment; }
  public String testCasesFile() { return testCasesFile; }
  public Integer customQanameId() { return customQanameId; }
  public Integer templateId() { return templateId; }
  public Integer customExecutionernameId() { return customExecutionernameId; }
}
