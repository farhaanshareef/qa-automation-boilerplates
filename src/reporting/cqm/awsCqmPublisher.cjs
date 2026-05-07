'use strict';

// AWS CQM publisher: fetch DB credentials from AWS Secrets Manager, then open
// the same SSH tunnel + MySQL connection as the direct path. Lets the team
// rotate DB credentials in one place instead of every developer's .env.

const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const mysql = require('mysql2/promise');
const sshTunnel = require('./sshTunnel.cjs');
const { trimmed, PROJECT_ROOT } = require('../envLoader.cjs');

function awsPathConfigured() {
  const required = [
    'AWS_SECRET_NAME',
    'AWS_REGION',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'SSH_HOST',
    'SSH_USER',
    'SSH_KEY_PATH'
  ];
  return required.every((k) => Boolean(trimmed(k)));
}

async function fetchDbSecret() {
  const region = trimmed('AWS_REGION');
  const secretName = trimmed('AWS_SECRET_NAME');
  const credentials = {
    accessKeyId: trimmed('AWS_ACCESS_KEY_ID'),
    secretAccessKey: trimmed('AWS_SECRET_ACCESS_KEY')
  };
  const sessionToken = trimmed('AWS_SESSION_TOKEN');
  if (sessionToken) credentials.sessionToken = sessionToken;

  const client = new SecretsManagerClient({ region, credentials });
  const out = await client.send(new GetSecretValueCommand({ SecretId: secretName }));
  if (!out.SecretString) {
    throw new Error('Secrets Manager returned no SecretString');
  }
  let parsed;
  try {
    parsed = JSON.parse(out.SecretString);
  } catch (err) {
    throw new Error(`Secret JSON parse failed: ${err.message}`);
  }
  return {
    dbHost: parsed.host || parsed.dbHost,
    dbPort: Number(parsed.port || parsed.dbPort) || 3306,
    dbUser: parsed.username || parsed.user || parsed.dbUser,
    dbPassword: parsed.password || parsed.dbPassword,
    dbName: parsed.dbname || parsed.database || parsed.dbName
  };
}

async function open() {
  const sshHost = trimmed('SSH_HOST');
  const sshPort = Number(trimmed('SSH_PORT')) || 22;
  const sshUser = trimmed('SSH_USER');
  const sshKeyPath = trimmed('SSH_KEY_PATH');

  const dbCreds = await fetchDbSecret();
  const missing = ['dbHost', 'dbUser', 'dbPassword', 'dbName'].filter((k) => !dbCreds[k]);
  if (missing.length > 0) {
    throw new Error(`Secret payload is missing fields: ${missing.join(', ')}`);
  }

  const tunnel = await sshTunnel.open({
    sshHost,
    sshPort,
    sshUser,
    sshKeyPath,
    dbHost: dbCreds.dbHost,
    dbPort: dbCreds.dbPort,
    projectRoot: PROJECT_ROOT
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
    async close() {
      try { await conn.end(); } catch { /* ignore */ }
      try { await tunnel.close(); } catch { /* ignore */ }
    }
  };
}

module.exports = { awsPathConfigured, open, fetchDbSecret };
