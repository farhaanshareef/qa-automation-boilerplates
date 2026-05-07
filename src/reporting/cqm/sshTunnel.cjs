'use strict';

// SSH local-port-forward to the bastion. Returns a handle that exposes the
// dynamically-allocated localPort plus a close() method.
//
// Mirrors the contract the BE-Automation cqmDirect reporter uses: open a
// tunnel from a local 127.0.0.1 port to the remote DB host:port, hand the
// caller back a port number to feed mysql2.

const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { Client: SshClient } = require('ssh2');

function resolveKeyPath(keyPath, projectRoot) {
  if (path.isAbsolute(keyPath)) return keyPath;
  return path.resolve(projectRoot, keyPath);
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
  if (!sshHost) throw new Error('SshTunnel.open: sshHost is required');
  if (!sshUser) throw new Error('SshTunnel.open: sshUser is required');
  if (!sshKeyPath) throw new Error('SshTunnel.open: sshKeyPath is required');
  if (!dbHost) throw new Error('SshTunnel.open: dbHost is required');
  if (!dbPort) throw new Error('SshTunnel.open: dbPort is required');

  const resolved = resolveKeyPath(sshKeyPath, projectRoot || process.cwd());
  if (!fs.existsSync(resolved)) {
    throw new Error(`SSH private key not found: ${resolved}`);
  }
  const privateKey = fs.readFileSync(resolved);
  const localPort = await pickFreePort();

  const client = new SshClient();
  await new Promise((resolve, reject) => {
    client
      .on('ready', resolve)
      .on('error', reject)
      .connect({
        host: sshHost,
        port: sshPort,
        username: sshUser,
        privateKey,
        readyTimeout: 30000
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
        /* ignore */
      }
      try {
        client.end();
      } catch {
        /* ignore */
      }
    }
  };
}

module.exports = { open };
