package com.company.project.reporting.cqm;

import com.company.project.reporting.EnvLoader;
import java.io.File;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;

/**
 * Direct-DB CQM publishing path — SSH tunnel + plain MySQL JDBC, no AWS calls.
 * <p>
 * Java port of the {@code direct} branch in
 * {@code automation/api-js/reporters/cqmDirect.cjs}. Activates when
 * {@code CQM_DIRECT_DB=1} OR all of {@code DB_HOST/DB_USER/DB_PASSWORD/DB_NAME}
 * are set.
 */
public final class DirectCqmPublisher {

  /** Resolved bag of env-driven knobs for the direct path. */
  public static final class Config {
    public final String sshHost;
    public final int sshPort;
    public final String sshUser;
    public final File sshKeyPath;
    public final String dbHost;
    public final int dbPort;
    public final String dbUser;
    public final String dbPassword;
    public final String dbName;

    Config(
        String sshHost, int sshPort, String sshUser, File sshKeyPath,
        String dbHost, int dbPort, String dbUser, String dbPassword, String dbName) {
      this.sshHost = sshHost;
      this.sshPort = sshPort;
      this.sshUser = sshUser;
      this.sshKeyPath = sshKeyPath;
      this.dbHost = dbHost;
      this.dbPort = dbPort;
      this.dbUser = dbUser;
      this.dbPassword = dbPassword;
      this.dbName = dbName;
    }
  }

  private DirectCqmPublisher() {}

  // ---- Routing predicates (mirror cqmDirect.cjs) -------------------------

  private static String explicitFlag() {
    return EnvLoader.get("CQM_DIRECT_DB").toLowerCase();
  }

  /** {@code CQM_DIRECT_DB=1/true/yes} → force direct, skip AWS entirely. */
  public static boolean directDbForced() {
    String f = explicitFlag();
    return "1".equals(f) || "true".equals(f) || "yes".equals(f);
  }

  /** {@code CQM_DIRECT_DB=0/false/no} → AWS only, no fallback. */
  public static boolean directDbDisabledExplicitly() {
    String f = explicitFlag();
    return "0".equals(f) || "false".equals(f) || "no".equals(f);
  }

  /** All four DB_* vars are populated. */
  public static boolean directDbAvailable() {
    return !EnvLoader.firstOf("DB_HOST", "MYSQL_HOST").isEmpty()
        && !EnvLoader.firstOf("DB_USER", "MYSQL_USER").isEmpty()
        && !EnvLoader.firstOf("DB_PASSWORD", "MYSQL_PASSWORD", "DB_PASS").isEmpty()
        && !EnvLoader.firstOf("DB_NAME", "MYSQL_DATABASE").isEmpty();
  }

  // ---- Config resolution -------------------------------------------------

  public static Config resolveConfig() {
    String sshKeyRaw = EnvLoader.firstOf("SSH_KEY_PATH", "SSH_PEM_PATH", "SONAR_SSH_PEM_PATH");
    File sshKeyPath;
    if (sshKeyRaw.isEmpty()) {
      sshKeyPath = null;
    } else {
      File raw = new File(sshKeyRaw);
      sshKeyPath = raw.isAbsolute() ? raw : new File(System.getProperty("user.dir"), sshKeyRaw);
    }

    int sshPort = parsePositiveInt(EnvLoader.firstOf("SSH_PORT", "SONAR_SSH_PORT"), 22);
    int dbPort = parsePositiveInt(EnvLoader.firstOf("DB_PORT", "MYSQL_PORT"), 3306);

    return new Config(
        EnvLoader.firstOf("SSH_HOST", "SONAR_SSH_HOST"),
        sshPort,
        EnvLoader.firstOf("SSH_USER", "SONAR_SSH_USER"),
        sshKeyPath,
        EnvLoader.firstOf("DB_HOST", "MYSQL_HOST"),
        dbPort,
        EnvLoader.firstOf("DB_USER", "MYSQL_USER"),
        EnvLoader.firstOf("DB_PASSWORD", "MYSQL_PASSWORD", "DB_PASS"),
        EnvLoader.firstOf("DB_NAME", "MYSQL_DATABASE"));
  }

  public static void validate(Config cfg) {
    List<String> missing = new ArrayList<>();
    if (cfg.sshHost == null || cfg.sshHost.isEmpty()) missing.add("SSH_HOST");
    if (cfg.sshUser == null || cfg.sshUser.isEmpty()) missing.add("SSH_USER");
    if (cfg.sshKeyPath == null) missing.add("SSH_KEY_PATH");
    if (cfg.dbHost == null || cfg.dbHost.isEmpty()) missing.add("DB_HOST");
    if (cfg.dbUser == null || cfg.dbUser.isEmpty()) missing.add("DB_USER");
    if (cfg.dbName == null || cfg.dbName.isEmpty()) missing.add("DB_NAME");
    if (!missing.isEmpty()) {
      throw new IllegalStateException("CQM direct-DB mode missing env: " + String.join(", ", missing));
    }
    if (cfg.sshKeyPath != null && !cfg.sshKeyPath.exists()) {
      throw new IllegalStateException("CQM direct-DB: SSH key not found at " + cfg.sshKeyPath);
    }
  }

  // ---- Tunnel + connect --------------------------------------------------

  /**
   * Open the bastion tunnel, connect MySQL through it, and return both so the
   * caller can close them deterministically.
   */
  public static Handle open(Config cfg) throws Exception {
    SshTunnel tunnel =
        SshTunnel.open(cfg.sshHost, cfg.sshPort, cfg.sshUser, cfg.sshKeyPath, cfg.dbHost, cfg.dbPort);

    String url =
        "jdbc:mysql://127.0.0.1:" + tunnel.localPort() + "/" + cfg.dbName + "?useSSL=false&allowPublicKeyRetrieval=true";
    Properties p = new Properties();
    p.setProperty("user", cfg.dbUser);
    p.setProperty("password", cfg.dbPassword);
    p.setProperty("connectTimeout", "15000");
    Connection conn;
    try {
      conn = DriverManager.getConnection(url, p);
    } catch (SQLException e) {
      tunnel.close();
      throw e;
    }
    return new Handle(tunnel, conn);
  }

  /** Returned by {@link #open(Config)}; close it in a try-with-resources. */
  public static final class Handle implements AutoCloseable {
    public final SshTunnel tunnel;
    public final Connection conn;

    Handle(SshTunnel tunnel, Connection conn) {
      this.tunnel = tunnel;
      this.conn = conn;
    }

    @Override
    public void close() {
      try { if (conn != null && !conn.isClosed()) conn.close(); } catch (SQLException ignored) {}
      if (tunnel != null) tunnel.close();
    }
  }

  private static int parsePositiveInt(String value, int fallback) {
    if (value == null || value.isEmpty()) return fallback;
    try {
      int n = Integer.parseInt(value);
      return n > 0 ? n : fallback;
    } catch (NumberFormatException e) {
      return fallback;
    }
  }
}
