package com.company.project.reporting.testrail;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import java.io.File;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * On-disk JSON store for TestRail-related mappings.
 * <p>
 * Java equivalent of {@code automation/api-js/testrail/mappingStore/mappingStore.cjs}.
 * The file shapes are kept identical so the same format can be shared / imported
 * into the BE-Automation tooling and vice-versa.
 *
 * <ul>
 *   <li>{@code caseMapping.json} — TC-MOBILE-NNN -> TestRail case id (number).</li>
 *   <li>{@code runContext.json} — runId / runUrl / runName / caseIds / createdAt for the active run.</li>
 * </ul>
 */
public class MappingStore {

  private static final ObjectMapper MAPPER =
      new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);

  private final File mappingFile;
  private final File runContextFile;

  public MappingStore(File mappingFile, File runContextFile) {
    this.mappingFile = mappingFile;
    this.runContextFile = runContextFile;
  }

  public Map<String, Long> loadMapping() {
    if (!mappingFile.exists()) {
      return new LinkedHashMap<>();
    }
    try {
      Map<String, Number> raw =
          MAPPER.readValue(mappingFile, MAPPER.getTypeFactory().constructMapType(LinkedHashMap.class, String.class, Number.class));
      Map<String, Long> out = new LinkedHashMap<>();
      for (Map.Entry<String, Number> e : raw.entrySet()) {
        out.put(e.getKey(), e.getValue().longValue());
      }
      return out;
    } catch (IOException e) {
      throw new UncheckedIOException("Failed to read " + mappingFile, e);
    }
  }

  public void saveMapping(Map<String, Long> mapping) {
    writeJson(mappingFile, mapping);
  }

  public Map<String, Object> loadRunContext() {
    if (!runContextFile.exists()) {
      return new LinkedHashMap<>();
    }
    try {
      return MAPPER.readValue(
          runContextFile,
          MAPPER.getTypeFactory().constructMapType(LinkedHashMap.class, String.class, Object.class));
    } catch (IOException e) {
      throw new UncheckedIOException("Failed to read " + runContextFile, e);
    }
  }

  public void saveRunContext(Map<String, Object> runContext) {
    writeJson(runContextFile, runContext);
  }

  private static void writeJson(File file, Object value) {
    try {
      File parent = file.getParentFile();
      if (parent != null && !parent.exists() && !parent.mkdirs()) {
        throw new IOException("Could not create parent directory " + parent);
      }
      MAPPER.writeValue(file, value);
    } catch (IOException e) {
      throw new UncheckedIOException("Failed to write " + file, e);
    }
  }

  public File mappingFile() {
    return mappingFile;
  }

  public File runContextFile() {
    return runContextFile;
  }
}
