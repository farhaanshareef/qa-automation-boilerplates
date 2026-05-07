package com.company.project.reporting.cqm;

import com.company.project.reporting.EnvLoader;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsSessionCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.secretsmanager.SecretsManagerClient;
import software.amazon.awssdk.services.secretsmanager.model.GetSecretValueRequest;
import software.amazon.awssdk.services.secretsmanager.model.GetSecretValueResponse;

/**
 * AWS-first CQM publishing path.
 * <p>
 * Equivalent of {@code reporters/cqmReporter.cjs#runAwsPath} +
 * {@code @test/integrations/.../db_connection} from BE-Automation. Differences
 * from the Node version:
 * <ul>
 *   <li>The BE-Automation Node code calls a private VentureDive package
 *       ({@code @test/integrations}) which wraps Secrets Manager + SSH tunnel.
 *       Java doesn't have that package, so we use the official AWS SDK
 *       directly to fetch the secret, then forward the resolved DB credentials
 *       to {@link DirectCqmPublisher#open(DirectCqmPublisher.Config)}.</li>
 *   <li>Same env contract: {@code AWS_SECRET_NAME}, {@code AWS_REGION},
 *       {@code AWS_ACCESS_KEY_ID}, {@code AWS_SECRET_ACCESS_KEY},
 *       optional {@code AWS_SESSION_TOKEN}, plus the SSH bastion vars.</li>
 *   <li>The secret stored in Secrets Manager is expected to be a JSON object
 *       with at least {@code host / port / username / password / dbname} keys
 *       (the standard RDS credentials secret shape).</li>
 * </ul>
 */
public final class AwsCqmPublisher {

  private static final ObjectMapper MAPPER = new ObjectMapper();

  private AwsCqmPublisher() {}

  /** True only when every required AWS + SSH env var is non-blank. */
  public static boolean awsPathConfigured() {
    String[] required = {
      "AWS_SECRET_NAME",
      "AWS_REGION",
      "AWS_ACCESS_KEY_ID",
      "AWS_SECRET_ACCESS_KEY",
      "SSH_HOST",
      "SSH_USER",
      "SSH_KEY_PATH"
    };
    for (String key : required) {
      if (EnvLoader.get(key).isEmpty()) {
        return false;
      }
    }
    return true;
  }

  /**
   * Fetch the DB secret from AWS Secrets Manager, then open the tunneled JDBC
   * connection. Returns the same {@link DirectCqmPublisher.Handle} so the
   * insert code can be shared verbatim.
   */
  public static DirectCqmPublisher.Handle open() throws Exception {
    String secretName = EnvLoader.get("AWS_SECRET_NAME");
    String region = EnvLoader.get("AWS_REGION");
    String accessKeyId = EnvLoader.get("AWS_ACCESS_KEY_ID");
    String secretAccessKey = EnvLoader.get("AWS_SECRET_ACCESS_KEY");
    String sessionToken = EnvLoader.get("AWS_SESSION_TOKEN");

    StaticCredentialsProvider creds =
        sessionToken.isEmpty()
            ? StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKeyId, secretAccessKey))
            : StaticCredentialsProvider.create(
                AwsSessionCredentials.create(accessKeyId, secretAccessKey, sessionToken));

    String secretJson;
    try (SecretsManagerClient client =
        SecretsManagerClient.builder().region(Region.of(region)).credentialsProvider(creds).build()) {
      GetSecretValueResponse resp =
          client.getSecretValue(GetSecretValueRequest.builder().secretId(secretName).build());
      secretJson = resp.secretString();
    }

    if (secretJson == null || secretJson.isEmpty()) {
      throw new IllegalStateException(
          "AWS Secrets Manager returned no secret string for " + secretName + ". Check IAM / VPN.");
    }

    JsonNode node = MAPPER.readTree(secretJson);
    String dbHost = textOr(node, "host", "DB_HOST");
    int dbPort = intOr(node, "port", 3306);
    String dbUser = textOr(node, "username", "DB_USER");
    String dbPassword = textOr(node, "password", "DB_PASSWORD");
    String dbName = textOr(node, "dbname", "DB_NAME");

    if (dbHost.isEmpty() || dbUser.isEmpty() || dbPassword.isEmpty() || dbName.isEmpty()) {
      throw new IllegalStateException(
          "AWS secret "
              + secretName
              + " is missing one of host/username/password/dbname (or env fallbacks). Got: "
              + node.toPrettyString().replaceAll("\"password\"\\s*:\\s*\"[^\"]+\"", "\"password\":\"***\""));
    }

    DirectCqmPublisher.Config tunnelCfg =
        new DirectCqmPublisher.Config(
            EnvLoader.get("SSH_HOST"),
            EnvLoader.getInt("SSH_PORT", 22),
            EnvLoader.get("SSH_USER"),
            resolveSshKey(),
            dbHost,
            dbPort,
            dbUser,
            dbPassword,
            dbName);
    DirectCqmPublisher.validate(tunnelCfg);

    return DirectCqmPublisher.open(tunnelCfg);
  }

  private static File resolveSshKey() {
    String raw = EnvLoader.get("SSH_KEY_PATH");
    if (raw.isEmpty()) {
      return null;
    }
    File f = new File(raw);
    return f.isAbsolute() ? f : new File(System.getProperty("user.dir"), raw);
  }

  private static String textOr(JsonNode node, String fieldName, String envFallbackKey) {
    JsonNode v = node.get(fieldName);
    if (v != null && v.isTextual() && !v.asText().isEmpty()) return v.asText();
    return EnvLoader.get(envFallbackKey);
  }

  private static int intOr(JsonNode node, String fieldName, int fallback) {
    JsonNode v = node.get(fieldName);
    if (v == null) return fallback;
    if (v.isInt()) return v.asInt();
    if (v.isTextual()) {
      try {
        return Integer.parseInt(v.asText());
      } catch (NumberFormatException ignored) {
        return fallback;
      }
    }
    return fallback;
  }
}
