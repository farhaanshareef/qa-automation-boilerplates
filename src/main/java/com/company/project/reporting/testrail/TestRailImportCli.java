package com.company.project.reporting.testrail;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.File;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Reads {@code testcases.md}, ensures a TestRail section per {@code Module},
 * and creates / updates one TestRail case per {@code Test Case ID}. The result
 * mapping (TC-id -> TestRail case id) is persisted to {@code caseMapping.json}.
 *
 * <p>Java port of {@code automation/api-js/scripts/testrail-import.cjs}.
 *
 * <p>Run via: {@code ./gradlew testRailImport}
 */
public final class TestRailImportCli {

  private static final Logger log = LogManager.getLogger();

  private TestRailImportCli() {}

  public static void main(String[] args) {
    TestRailConfig cfg = TestRailConfig.fromEnv();
    if (!cfg.hasRequired()) {
      log.error("[TestRail] Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID in .env.");
      System.exit(1);
      return;
    }

    File testCasesFile = resolveTestCasesFile(cfg.testCasesFile());
    log.info("[TestRail] Parsing " + testCasesFile);

    MarkdownTestCaseParser parser = new MarkdownTestCaseParser();
    List<TestCaseDoc> docs = parser.parseFile(testCasesFile);
    if (docs.isEmpty()) {
      log.error("[TestRail] No test cases parsed from " + testCasesFile + ". Aborting import.");
      System.exit(1);
      return;
    }

    TestRailClient client = new TestRailClient(cfg.url(), cfg.username(), cfg.password());
    MappingStore store =
        new MappingStore(TestRailConfig.DEFAULT_MAPPING_FILE, TestRailConfig.DEFAULT_RUN_CONTEXT_FILE);

    Map<String, JsonNode> sectionByName = ensureSections(client, cfg.projectId(), docs);
    List<JsonNode> existingCases = client.getCases(cfg.projectId());
    Map<String, Long> mapping = store.loadMapping();

    int created = 0;
    int updated = 0;

    for (TestCaseDoc doc : docs) {
      JsonNode section = sectionByName.get(doc.module);
      if (section == null) {
        log.warn("[TestRail] Skipping " + doc.caseId + " — could not resolve section for module '" + doc.module + "'.");
        continue;
      }
      long sectionId = section.get("id").asLong();

      JsonNode existing = findExisting(existingCases, doc, sectionId);
      Map<String, Object> payload = toPayload(doc, cfg);

      if (existing != null) {
        long caseId = existing.get("id").asLong();
        client.updateCase(caseId, payload);
        mapping.put(doc.caseId, caseId);
        updated++;
      } else {
        JsonNode newCase = client.addCase(sectionId, payload);
        long caseId = newCase.get("id").asLong();
        mapping.put(doc.caseId, caseId);
        existingCases.add(newCase);
        created++;
      }
    }

    store.saveMapping(mapping);
    log.info(
        "[TestRail] Imported "
            + mapping.size()
            + " mapping(s) (created="
            + created
            + ", updated="
            + updated
            + "). Saved to "
            + store.mappingFile());
  }

  private static File resolveTestCasesFile(String configured) {
    File f = new File(configured);
    if (!f.isAbsolute()) {
      f = new File(System.getProperty("user.dir"), configured);
    }
    return f;
  }

  private static Map<String, JsonNode> ensureSections(
      TestRailClient client, String projectId, List<TestCaseDoc> docs) {
    List<JsonNode> existing = client.getSections(projectId);
    Map<String, JsonNode> byName = new LinkedHashMap<>();
    for (JsonNode s : existing) {
      byName.put(s.get("name").asText(), s);
    }
    Set<String> modules = new LinkedHashSet<>();
    for (TestCaseDoc d : docs) {
      if (d.module != null && !d.module.isEmpty()) modules.add(d.module);
    }
    for (String name : modules) {
      if (!byName.containsKey(name)) {
        log.info("[TestRail] Creating section '" + name + "' in project " + projectId);
        JsonNode created = client.addSection(projectId, name);
        byName.put(name, created);
      }
    }
    return byName;
  }

  private static JsonNode findExisting(List<JsonNode> existingCases, TestCaseDoc doc, long sectionId) {
    for (JsonNode c : existingCases) {
      JsonNode refsNode = c.get("refs");
      if (refsNode != null && refsNode.isTextual()) {
        for (String ref : refsNode.asText().split(",")) {
          if (ref.trim().equals(doc.caseId)) {
            return c;
          }
        }
      }
      JsonNode titleNode = c.get("title");
      JsonNode sectionIdNode = c.get("section_id");
      if (titleNode != null
          && sectionIdNode != null
          && doc.title.equals(titleNode.asText())
          && sectionId == sectionIdNode.asLong()) {
        return c;
      }
    }
    return null;
  }

  private static Map<String, Object> toPayload(TestCaseDoc doc, TestRailConfig cfg) {
    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("title", doc.title);
    payload.put("refs", doc.caseId);
    payload.put("type_id", typeIdFor(doc.type));
    payload.put("priority_id", priorityIdFor(doc.priority.isEmpty() ? doc.label : doc.priority));
    payload.put("custom_preconds", buildPreconditions(doc));
    payload.put("custom_steps", String.join("\n", doc.steps));
    payload.put("custom_expected", doc.expectedResult);
    if (cfg.customQanameId() != null) payload.put("custom_qaname", cfg.customQanameId());
    if (cfg.templateId() != null) payload.put("template_id", cfg.templateId());
    return payload;
  }

  private static String buildPreconditions(TestCaseDoc doc) {
    List<String> lines = new ArrayList<>();
    if (doc.actor != null && !doc.actor.isEmpty()) lines.add("Actor: " + doc.actor);
    if (doc.label != null && !doc.label.isEmpty()) lines.add("Label: " + doc.label);
    if (doc.description != null && !doc.description.isEmpty()) lines.add("Description: " + doc.description);
    return String.join("\n", lines);
  }

  private static int typeIdFor(String type) {
    String n = type == null ? "" : type.toLowerCase();
    if (n.contains("security")) return 8;
    if (n.contains("performance")) return 9;
    return 6;
  }

  private static int priorityIdFor(String priority) {
    String n = priority == null ? "" : priority.toLowerCase();
    if (n.contains("critical")) return 4;
    if (n.contains("high")) return 3;
    if (n.contains("low")) return 1;
    return 2;
  }
}
