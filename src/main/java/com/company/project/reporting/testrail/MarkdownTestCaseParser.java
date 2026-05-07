package com.company.project.reporting.testrail;

import java.io.File;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser for the flat {@code testcases.md} schema.
 * <p>
 * Java port of {@code automation/api-js/testrail/mdParser/markdownTestCaseParser.cjs}.
 * Splits on {@code ---} separators and pulls out the labelled fields.
 */
public class MarkdownTestCaseParser {

  private static final Pattern CASE_HEADER = Pattern.compile("^##\\s+Test Case ID:\\s+(\\S+)", Pattern.MULTILINE);

  public List<TestCaseDoc> parseFile(File file) {
    if (!file.exists()) {
      throw new IllegalStateException("Test cases file does not exist: " + file);
    }
    try {
      return parse(Files.readString(file.toPath()));
    } catch (IOException e) {
      throw new UncheckedIOException("Failed to read " + file, e);
    }
  }

  public List<TestCaseDoc> parse(String content) {
    List<TestCaseDoc> out = new ArrayList<>();
    if (content == null || content.isEmpty()) {
      return out;
    }
    String[] blocks = content.split("(?m)^---\\s*$");
    for (String block : blocks) {
      String trimmed = block.trim();
      if (trimmed.isEmpty()) continue;
      Matcher m = CASE_HEADER.matcher(trimmed);
      if (!m.find()) continue;

      String caseId = m.group(1).trim();
      String title = field(trimmed, "Title");
      String module = field(trimmed, "Module");
      String actor = field(trimmed, "Actor");
      String label = field(trimmed, "Label");
      String type = field(trimmed, "Type");
      String priority = field(trimmed, "Priority");
      String description = field(trimmed, "Description");
      List<String> steps = numberedList(trimmed, "Steps:");
      String expected = block(trimmed, "Expected Result:");

      out.add(new TestCaseDoc(caseId, title, module, actor, label, type, priority, steps, expected, description));
    }
    return out;
  }

  private static String field(String block, String name) {
    Pattern p = Pattern.compile("^" + Pattern.quote(name) + ":\\s*(.+)$", Pattern.MULTILINE);
    Matcher m = p.matcher(block);
    return m.find() ? m.group(1).trim() : "";
  }

  private static List<String> numberedList(String block, String header) {
    int idx = block.indexOf(header);
    if (idx < 0) return List.of();
    String rest = block.substring(idx + header.length()).trim();
    String[] lines = rest.split("\\R");
    List<String> steps = new ArrayList<>();
    for (String line : lines) {
      String t = line.trim();
      if (t.isEmpty()) {
        if (!steps.isEmpty()) break; // first blank line ends the list
        continue;
      }
      if (t.matches("^\\d+\\.\\s+.+")) {
        steps.add(t.replaceFirst("^\\d+\\.\\s+", ""));
      } else if (!steps.isEmpty()) {
        steps.set(steps.size() - 1, steps.get(steps.size() - 1) + "\n" + t);
      }
    }
    return steps;
  }

  private static String block(String block, String header) {
    int idx = block.indexOf(header);
    if (idx < 0) return "";
    String rest = block.substring(idx + header.length()).trim();
    int next = rest.indexOf("\n\n");
    return next < 0 ? rest : rest.substring(0, next).trim();
  }
}
