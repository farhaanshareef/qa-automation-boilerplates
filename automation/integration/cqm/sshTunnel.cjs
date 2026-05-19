'use strict';

// SSH local-port-forward to the bastion host that fronts the CQM (Sonar
// metrics) RDS instance. Returns a handle with the dynamically-allocated
// local port and a close() method. Used by both AWS- and direct-mode
// publishers.

const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { Client: SshClient } = require('ssh2');

const SSH_READY_TIMEOUT_MS = 30000;

function resolveKeyPath(keyPath, projectRoot) {
  if (!keyPath) return keyPath;

  const candidates = [];
  if (path.isAbsolute(keyPath)) {
    candidates.push(keyPath);
  } else {
    const fileName = path.basename(keyPath);
    const roots = [
      projectRoot,
      process.cwd(),
      path.resolve(__dirname, '..'),
      path.resolve(__dirname, '../..')
    ].filter(Boolean);
    for (const root of roots) {
      candidates.push(path.resolve(root, keyPath));
      candidates.push(path.resolve(root, fileName));
    }
    candidates.push(path.resolve(__dirname, '..', fileName));
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0] || keyPath;
}

function pickFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function open({ sshHost, sshPort = 22, sshUser, sshKeyPath, dbHost, dbPort, projectRoot }) {
  if (!sshHost) throw new Error('sshTunnel.open: sshHost is required');
  if (!sshUser) throw new Error('sshTunnel.open: sshUser is required');
  if (!sshKeyPath) throw new Error('sshTunnel.open: sshKeyPath is required');
  if (!dbHost) throw new Error('sshTunnel.open: dbHost is required');
  if (!dbPort) throw new Error('sshTunnel.open: dbPort is required');

  const resolvedKey = resolveKeyPath(sshKeyPath, projectRoot);
  if (!fs.existsSync(resolvedKey)) {
    throw new Error(`SSH private key not found: ${resolvedKey}`);
  }

  const privateKey = fs.readFileSync(resolvedKey);
  const localPort = await pickFreePort();
  const client = new SshClient();

  await new Promise((resolve, reject) => {
    const onError = (err) => {
      client.removeAllListeners();
      reject(err);
    };
    client
      .once('ready', () => {
        client.removeListener('error', onError);
        resolve();
      })
      .once('error', onError)
      .connect({
        host: sshHost,
        port: sshPort,
        username: sshUser,
        privateKey,
        readyTimeout: SSH_READY_TIMEOUT_MS
      });
  });

  const server = net.createServer((socket) => {
    client.forwardOut('127.0.0.1', localPort, dbHost, dbPort, (err, stream) => {
      if (err) {
        socket.end();
        return;
      }
      socket.pipe(stream).pipe(socket);
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(localPort, '127.0.0.1', resolve);
  });

  return {
    localPort,
    async close() {
      try {
        await new Promise((resolve) => server.close(resolve));
      } catch {
        // best-effort
      }
      try {
        client.end();
      } catch {
        // best-effort
      }
    }
  };
}

module.exports = { open };
