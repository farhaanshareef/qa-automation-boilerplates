'use strict';

// AWS CQM publisher — pulls DB credentials from AWS Secrets Manager, then
// opens the same SSH tunnel + MySQL connection as the direct path.
//
// Two backends are supported (load lazily; whichever is installed wins):
//
//   1. `@aws-sdk/client-secrets-manager` — preferred, pure JS, no private
//      registry. This is what Mobile-Automation used.
//   2. `@test/integrations` — VentureDive's internal package that ALSO talks
//      to Secrets Manager and exposes higher-level helpers. This is what
//      Backend-Automation and OrangeHRM-Automation used. Kept for backwards
//      compatibility so the hybrid layer can still run on machines that
//      already have it set up.

const mysql = require('mysql2/promise');
const sshTunnel = require('./sshTunnel.cjs');
const { trimmed } = require('../env/envLoader.cjs');

const REQUIRED_ENV = [
  'AWS_SECRET_NAME',
  'AWS_REGION',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'SSH_HOST',
  'SSH_USER',
  'SSH_KEY_PATH'
];

function awsPathConfigured() {
  return REQUIRED_ENV.every((key) => Boolean(trimmed(key)));
}

function tryRequireAwsSdk() {
  try {
    return require('@aws-sdk/client-secrets-manager');
  } catch {
    return null;
  }
}

function tryRequireTestIntegrations() {
  const candidates = [
    '@test/integrations/src/integrations/db_connection',
    '@test/integrations/src/integrations/db_connection.js',
    '@test/integrations/lib/integrations/db_connection',
    '@test/integrations/lib/integrations/db_connection.js'
  ];
  for (const id of candidates) {
    try {
      return require(id);
    } catch {
      // try next
    }
  }
  return null;
}

async function fetchDbSecretWithAwsSdk() {
  const sdk = tryRequireAwsSdk();
  if (!sdk) {
    throw new Error('@aws-sdk/client-secrets-manager is not installed');
  }
  const { SecretsManagerClient, GetSecretValueCommand } = sdk;
  const region = trimmed('AWS_REGION');
  const secretName = trimmed('AWS_SECRET_NAME');
  const credentials = {
    accessKeyId: trimmed('AWS_ACCESS_KEY_ID'),
    secretAccessKey: trimmed('AWS_SECRET_ACCESS_KEY')
  };
  const sessionToken = trimmed('AWS_SESSION_TOKEN');
  if (sessionToken) credentials.sessionToken = sessionToken;

  const client = new SecretsManagerClient({ region, credentials });
  const output = await client.send(new GetSecretValueCommand({ SecretId: secretName }));
  if (!output.SecretString) {
    throw new Error('Secrets Manager returned no SecretString');
  }
  const parsed = JSON.parse(output.SecretString);
  return {
    dbHost: parsed.host || parsed.dbHost,
    dbPort: Number(parsed.port || parsed.dbPort) || 3306,
    dbUser: parsed.username || parsed.user || parsed.dbUser,
    dbPassword: parsed.password || parsed.dbPassword,
    dbName: parsed.dbname || parsed.database || parsed.dbName
  };
}

async function open({ projectRoot } = {}) {
  if (!awsPathConfigured()) {
    const missing = REQUIRED_ENV.filter((key) => !trimmed(key));
    throw new Error(`AWS CQM path: missing env: ${missing.join(', ')}`);
  }

  const sshHost = trimmed('SSH_HOST');
  const sshPort = Number(trimmed('SSH_PORT')) || 22;
  const sshUser = trimmed('SSH_USER');
  const sshKeyPath = trimmed('SSH_KEY_PATH');

  // Prefer @aws-sdk if available (cleaner, no private registry dep).
  let dbCreds;
  if (tryRequireAwsSdk()) {
    dbCreds = await fetchDbSecretWithAwsSdk();
  } else {
    const integ = tryRequireTestIntegrations();
    if (!integ) {
      throw new Error(
        'AWS CQM path requires either @aws-sdk/client-secrets-manager or @test/integrations to be installed.'
      );
    }
    // Older integrations module: hand back a full db handle directly.
    const db = await integ.setupDatabaseConnection(
      trimmed('AWS_SECRET_NAME'),
      trimmed('AWS_REGION'),
      trimmed('AWS_ACCESS_KEY_ID'),
      trimmed('AWS_SECRET_ACCESS_KEY'),
      trimmed('AWS_SESSION_TOKEN'),
      sshHost,
      sshPort,
      sshUser,
      sshKeyPath
    );
    if (!db) {
      throw new Error('@test/integrations.setupDatabaseConnection returned null');
    }
    return {
      conn: db,
      tunnel: { localPort: 'managed-by-test-integrations' },
      legacy: integ,
      async close() {
        try {
          if (typeof db.end === 'function') db.end();
        } catch {
          // best-effort
        }
      }
    };
  }

  const missingSecret = ['dbHost', 'dbUser', 'dbPassword', 'dbName'].filter((key) => !dbCreds[key]);
  if (missingSecret.length > 0) {
    throw new Error(`AWS Secrets payload is missing fields: ${missingSecret.join(', ')}`);
  }

  const tunnel = await sshTunnel.open({
    sshHost,
    sshPort,
    sshUser,
    sshKeyPath,
    dbHost: dbCreds.dbHost,
    dbPort: dbCreds.dbPort,
    projectRoot
  });
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: tunnel.localPort,
    user: dbCreds.dbUser,
    password: dbCreds.dbPassword,
    database: dbCreds.dbName,
    connectTimeout: 30000
  });
  return {
    conn,
    tunnel,
    legacy: null,
    async close() {
      try {
        await conn.end();
      } catch {
        // best-effort
      }
      try {
        await tunnel.close();
      } catch {
        // best-effort
      }
    }
  };
}

module.exports = { awsPathConfigured, open, fetchDbSecretWithAwsSdk };
