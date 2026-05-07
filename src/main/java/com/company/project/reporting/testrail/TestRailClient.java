package com.company.project.reporting.testrail;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * Tiny HTTP client for the TestRail REST API.
 * <p>
 * Java equivalent of {@code automation/api-js/testrail/client/testRailClient.cjs}.
 * Uses the JDK 11 {@link HttpClient} so we don't drag in a third-party HTTP lib.
 * Retries on 5xx / 429 with linear backoff identical to the JS version.
 */
public class TestRailClient {

  private static final ObjectMapper MAPPER = new ObjectMapper();
  private static final int MAX_RETRIES = 2;

  private final HttpClient http;
  private final String baseUrl;
  private final String basicAuth;

  public TestRailClient(String url, String username, String password) {
    this.baseUrl = normalizeUrl(url) + "/index.php?/api/v2";
    String token = Base64.getEncoder().encodeToString((username + ":" + password).getBytes(StandardCharsets.UTF_8));
    this.basicAuth = "Basic " + token;
    this.http =
        HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();
  }

  private static String normalizeUrl(String url) {
    if (url == null || url.isEmpty()) {
      return "";
    }
    return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
  }

  public JsonNode get(String endpoint) {
    return request("GET", endpoint, null);
  }

  public JsonNode post(String endpoint, Object body) {
    return request("POST", endpoint, body);
  }

  // ---- Convenience wrappers (mirror the JS client) -----------------------

  public List<JsonNode> getProjects() {
    return arrayOrField(get("/get_projects"), "projects");
  }

  public List<JsonNode> getSections(String projectId) {
    return arrayOrField(get("/get_sections/" + projectId), "sections");
  }

  public JsonNode addSection(String projectId, String name) {
    return post("/add_section/" + projectId, Map.of("name", name));
  }

  public List<JsonNode> getCases(String projectId) {
    return arrayOrField(get("/get_cases/" + projectId), "cases");
  }

  public JsonNode addCase(long sectionId, Map<String, Object> payload) {
    return post("/add_case/" + sectionId, payload);
  }

  public JsonNode updateCase(long caseId, Map<String, Object> payload) {
    return post("/update_case/" + caseId, payload);
  }

  public JsonNode deleteCase(long caseId) {
    return post("/delete_case/" + caseId, null);
  }

  public JsonNode addRun(String projectId, Map<String, Object> payload) {
    return post("/add_run/" + projectId, payload);
  }

  public JsonNode addResultsForCases(long runId, List<Map<String, Object>> results) {
    return post("/add_results_for_cases/" + runId, Map.of("results", results));
  }

  // ---- Internals ---------------------------------------------------------

  private JsonNode request(String method, String endpoint, Object body) {
    Throwable lastError = null;
    for (int attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        HttpRequest.Builder builder =
            HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + endpoint))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", basicAuth)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json");

        HttpRequest.BodyPublisher publisher;
        if (body == null) {
          publisher = HttpRequest.BodyPublishers.noBody();
        } else {
          String json = MAPPER.writeValueAsString(body);
          publisher = HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8);
        }

        HttpRequest request = builder.method(method, publisher).build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());

        int status = response.statusCode();
        if (status >= 200 && status < 300) {
          if (response.body() == null || response.body().isEmpty()) {
            return MAPPER.nullNode();
          }
          return MAPPER.readTree(response.body());
        }

        lastError =
            new IOException(
                "TestRail API " + method + " " + endpoint + " failed: " + status + " " + truncate(response.body()));
        if (!shouldRetry(status) || attempt == MAX_RETRIES) {
          throw (IOException) lastError;
        }
      } catch (IOException | InterruptedException e) {
        lastError = e;
        if (e instanceof InterruptedException) {
          Thread.currentThread().interrupt();
        }
        if (attempt == MAX_RETRIES) {
          break;
        }
      }
      sleep(500L * (attempt + 1));
    }
    throw new RuntimeException(
        "TestRail API " + method + " " + endpoint + " failed after " + (MAX_RETRIES + 1) + " attempts",
        lastError);
  }

  private static boolean shouldRetry(int status) {
    return status >= 500 || status == 429;
  }

  private static String truncate(String s) {
    if (s == null) return "";
    return s.length() > 500 ? s.substring(0, 500) + "..." : s;
  }

  private static void sleep(long ms) {
    try {
      Thread.sleep(ms);
    } catch (InterruptedException ignored) {
      Thread.currentThread().interrupt();
    }
  }

  private static List<JsonNode> arrayOrField(JsonNode node, String fieldName) {
    if (node == null) {
      return List.of();
    }
    if (node.isArray()) {
      return iterToList(node.elements());
    }
    JsonNode field = node.get(fieldName);
    if (field != null && field.isArray()) {
      return iterToList(field.elements());
    }
    return List.of();
  }

  private static List<JsonNode> iterToList(java.util.Iterator<JsonNode> it) {
    java.util.ArrayList<JsonNode> out = new java.util.ArrayList<>();
    while (it.hasNext()) {
      out.add(it.next());
    }
    return out;
  }
}
