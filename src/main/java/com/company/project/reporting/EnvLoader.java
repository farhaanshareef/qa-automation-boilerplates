package com.company.project.reporting;

import io.github.cdimascio.dotenv.Dotenv;

/**
 * Centralised environment loader for the reporting layer.
 * <p>
 * Mirrors the contract of {@code automation/api-js/config/env.cjs}:
 * <ul>
 *   <li>Loads {@code .env} (and {@code .env.local}) from the project root,
 *       NOT overriding values already present in the JVM environment / system
 *       properties (so CI {@code -D} or shell exports always win).</li>
 *   <li>Provides typed accessors with the same boolean-coercion semantics
 *       ({@code 1 / true / yes} are truthy).</li>
 * </ul>
 * Lookup order for any key:
 * <ol>
 *   <li>JVM system property (e.g. {@code -DTESTRAIL_INTEGRATION=true})</li>
 *   <li>OS environment variable</li>
 *   <li>{@code .env.local} (if present)</li>
 *   <li>{@code .env} (if present)</li>
 * </ol>
 */
public final class EnvLoader {

  private static final Dotenv DOTENV =
      Dotenv.configure()
          .directory(".")
          .filename(".env")
          .ignoreIfMalformed()
          .ignoreIfMissing()
          .load();

  private static final Dotenv DOTENV_LOCAL =
      Dotenv.configure()
          .directory(".")
          .filename(".env.local")
          .ignoreIfMalformed()
          .ignoreIfMissing()
          .load();

  private EnvLoader() {}

  /** Raw lookup respecting the precedence above. Never returns null. */
  public static String get(String key) {
    String fromSysProp = System.getProperty(key);
    if (fromSysProp != null && !fromSysProp.trim().isEmpty()) {
      return fromSysProp.trim();
    }
    String fromEnv = System.getenv(key);
    if (fromEnv != null && !fromEnv.trim().isEmpty()) {
      return fromEnv.trim();
    }
    String fromLocal = DOTENV_LOCAL.get(key);
    if (fromLocal != null && !fromLocal.trim().isEmpty()) {
      return fromLocal.trim();
    }
    String fromEnvFile = DOTENV.get(key);
    if (fromEnvFile != null && !fromEnvFile.trim().isEmpty()) {
      return fromEnvFile.trim();
    }
    return "";
  }

  /** Same as {@link #get(String)} but returns {@code fallback} when blank. */
  public static String get(String key, String fallback) {
    String value = get(key);
    return value.isEmpty() ? fallback : value;
  }

  /** Returns the first non-blank value among {@code keys}, else {@code ""}. */
  public static String firstOf(String... keys) {
    for (String key : keys) {
      String value = get(key);
      if (!value.isEmpty()) {
        return value;
      }
    }
    return "";
  }

  /**
   * Boolean coercion identical to {@code config/env.cjs#asBool}.
   * Returns {@code true} for {@code "1"}, {@code "true"}, {@code "yes"} (any case).
   */
  public static boolean asBool(String value, boolean fallback) {
    if (value == null || value.trim().isEmpty()) {
      return fallback;
    }
    String normalised = value.trim().toLowerCase();
    return "1".equals(normalised) || "true".equals(normalised) || "yes".equals(normalised);
  }

  public static boolean getBool(String key, boolean fallback) {
    return asBool(get(key), fallback);
  }

  public static int getInt(String key, int fallback) {
    String value = get(key);
    if (value.isEmpty()) {
      return fallback;
    }
    try {
      return Integer.parseInt(value);
    } catch (NumberFormatException e) {
      return fallback;
    }
  }

  /** True only when {@link #get(String)} returns a blank string. */
  public static boolean isBlank(String key) {
    return get(key).isEmpty();
  }
}
