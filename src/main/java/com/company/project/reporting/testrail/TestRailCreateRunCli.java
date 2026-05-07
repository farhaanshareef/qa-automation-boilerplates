package com.company.project.reporting.testrail;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Creates a fresh TestRail run that includes every case from
 * {@code caseMapping.json}, then writes {@code runContext.json}.
 *
 * <p>Java port of {@code automation/api-js/scripts/testrail-create-run.cjs}
 * (with the same {@code <runName> - <env> - <ts>} naming convention).
 *
 * <p>Run via: {@code ./gradlew testRailCreateRun}
 */
public final class TestRailCreateRunCli {

  private static final Logger log = LogManager.getLogger();
  private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneOffset.UTC);

  private TestRailCreateRunCli() {}

  public static void main(String[] args) {
    TestRailConfig cfg = TestRailConfig.fromEnv();
    if (!cfg.hasRequired()) {
      log.error("[TestRail] Missing required TestRail env vars (URL/USERNAME/PASSWORD/PROJECT_ID).");
      System.exit(1);
      return;
    }

    MappingStore store =
        new MappingStore(TestRailConfig.DEFAULT_MAPPING_FILE, TestRailConfig.DEFAULT_RUN_CONTEXT_FILE);
    Map<String, Long> mapping = store.loadMapping();
    if (mapping.isEmpty()) {
      log.error("[TestRail] caseMapping.json is empty. Run `gradle testRailImport` first.");
      System.exit(1);
      return;
    }

    List<Long> caseIds = new ArrayList<>(mapping.values());
    String runName = cfg.runName() + " - " + cfg.environment() + " - " + TS.format(Instant.now());

    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("name", runName);
    payload.put("include_all", false);
    payload.put("case_ids", caseIds);

    log.info("[TestRail] Creating run '" + runName + "' with " + caseIds.size() + " case(s) in project " + cfg.projectId());

    TestRailClient client = new TestRailClient(cfg.url(), cfg.username(), cfg.password());
    JsonNode run = client.addRun(cfg.projectId(), payload);

    long runId = run.get("id").asLong();
    String runUrl = run.has("url") ? run.get("url").asText() : "";

    Map<String, Object> ctx = new LinkedHashMap<>();
    ctx.put("runId", runId);
    ctx.put("runUrl", runUrl);
    ctx.put("runName", runName);
    ctx.put("caseIds", caseIds);
    ctx.put("createdAt", Instant.now().toString());
    store.saveRunContext(ctx);

    log.info("[TestRail] Created run " + runId + (runUrl.isEmpty() ? "" : (": " + runUrl)));
    log.info("[TestRail] Wrote " + store.runContextFile());
  }
}
