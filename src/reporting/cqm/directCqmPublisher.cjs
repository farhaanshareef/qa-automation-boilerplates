'use strict';

// DIRECT CQM publisher: SSH tunnel to bastion + MySQL connection using DB_*
// credentials in .env. No AWS Secrets Manager involved.

const mysql = require('mysql2/promise');
const sshTunnel = require('./sshTunnel.cjs');
const { trimmed, asBool, PROJECT_ROOT } = require('../envLoader.cjs');

function resolveDirectDbConfig() {
  const sshHost = trimmed('SSH_HOST');
  const sshPort = Number(trimmed('SSH_PORT')) || 22;
  const sshUser = trimmed('SSH_USER');
  const sshKeyPath = trimmed('SSH_KEY_PATH');
  const dbHost = trimmed('DB_HOST');
  const dbPort = Number(trimmed('DB_PORT')) || 3306;
  const dbUser = trimmed('DB_USER');
  const dbPassword = trimmed('DB_PASSWORD');
  const dbName = trimmed('DB_NAME');
  return { sshHost, sshPort, sshUser, sshKeyPath, dbHost, dbPort, dbUser, dbPassword, dbName };
}

function validate(cfg) {
  const missing = [];
  for (const k of ['sshHost', 'sshUser', 'sshKeyPath', 'dbHost', 'dbUser', 'dbPassword', 'dbName']) {
    if (!cfg[k]) missing.push(envNameOf(k));
  }
  if (missing.length > 0) {
    throw new Error(`DirectCqmPublisher: missing env values: ${missing.join(', ')}`);
  }
}

function envNameOf(key) {
  return {
    sshHost: 'SSH_HOST',
    sshUser: 'SSH_USER',
    sshKeyPath: 'SSH_KEY_PATH',
    dbHost: 'DB_HOST',
    dbUser: 'DB_USER',
    dbPassword: 'DB_PASSWORD',
    dbName: 'DB_NAME'
  }[key] || key;
}

function directDbAvailable() {
  const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
  return required.every((k) => Boolean(trimmed(k)));
}

function directDbForced() {
  const v = (process.env.CQM_DIRECT_DB || '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function directDbDisabledExplicitly() {
  const v = (process.env.CQM_DIRECT_DB || '').trim().toLowerCase();
  return v === '0' || v === 'false' || v === 'no';
}

async function open(cfg) {
  const tunnel = await sshTunnel.open({
    sshHost: cfg.sshHost,
    sshPort: cfg.sshPort,
    sshUser: cfg.sshUser,
    sshKeyPath: cfg.sshKeyPath,
    dbHost: cfg.dbHost,
    dbPort: cfg.dbPort,
    projectRoot: PROJECT_ROOT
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
    async close() {
      try { await conn.end(); } catch { /* ignore */ }
      try { await tunnel.close(); } catch { /* ignore */ }
    }
  };
}

module.exports = {
  resolveDirectDbConfig,
  validate,
  directDbAvailable,
  directDbForced,
  directDbDisabledExplicitly,
  open
};
