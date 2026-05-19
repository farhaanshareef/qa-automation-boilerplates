'use strict';

// Direct CQM publisher — bypasses AWS Secrets Manager. Reads DB_* env vars,
// opens the SSH tunnel, and connects mysql2 through it. Used when:
//   - CQM_DIRECT_DB=1 forces it, OR
//   - AWS env vars are incomplete but DB_* are populated.

const mysql = require('mysql2/promise');
const sshTunnel = require('./sshTunnel.cjs');
const { trimmed, firstOf, WORKSPACE_ROOT } = require('../env/envLoader.cjs');

function resolveDirectDbConfig() {
  return {
    sshHost: firstOf('SSH_HOST', 'SONAR_SSH_HOST'),
    sshPort: Number(firstOf('SSH_PORT', 'SONAR_SSH_PORT')) || 22,
    sshUser: firstOf('SSH_USER', 'SONAR_SSH_USER'),
    sshKeyPath: firstOf('SSH_KEY_PATH', 'SSH_PEM_PATH', 'SONAR_SSH_PEM_PATH'),
    dbHost: firstOf('DB_HOST', 'MYSQL_HOST'),
    dbPort: Number(firstOf('DB_PORT', 'MYSQL_PORT')) || 3306,
    dbUser: firstOf('DB_USER', 'MYSQL_USER'),
    dbPassword: firstOf('DB_PASSWORD', 'MYSQL_PASSWORD', 'DB_PASS'),
    dbName: firstOf('DB_NAME', 'MYSQL_DATABASE')
  };
}

function describeMissing(cfg) {
  const map = {
    sshHost: 'SSH_HOST',
    sshUser: 'SSH_USER',
    sshKeyPath: 'SSH_KEY_PATH',
    dbHost: 'DB_HOST',
    dbUser: 'DB_USER',
    dbPassword: 'DB_PASSWORD',
    dbName: 'DB_NAME'
  };
  return Object.keys(map)
    .filter((k) => !cfg[k])
    .map((k) => map[k]);
}

function validate(cfg) {
  const missing = describeMissing(cfg);
  if (missing.length > 0) {
    throw new Error(`CQM direct-DB mode missing env: ${missing.join(', ')}`);
  }
}

function directDbAvailable() {
  return describeMissing(resolveDirectDbConfig()).length === 0;
}

function directDbForced() {
  const v = (process.env.CQM_DIRECT_DB || '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function directDbDisabledExplicitly() {
  const v = (process.env.CQM_DIRECT_DB || '').trim().toLowerCase();
  return v === '0' || v === 'false' || v === 'no';
}

async function open(cfg = resolveDirectDbConfig(), { projectRoot } = {}) {
  validate(cfg);
  const tunnel = await sshTunnel.open({
    sshHost: cfg.sshHost,
    sshPort: cfg.sshPort,
    sshUser: cfg.sshUser,
    sshKeyPath: cfg.sshKeyPath,
    dbHost: cfg.dbHost,
    dbPort: cfg.dbPort,
    projectRoot: projectRoot || WORKSPACE_ROOT
  });
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: tunnel.localPort,
    user: cfg.dbUser,
    password: cfg.dbPassword,
    database: cfg.dbName,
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

module.exports = {
  resolveDirectDbConfig,
  validate,
  describeMissing,
  directDbAvailable,
  directDbForced,
  directDbDisabledExplicitly,
  open
};
