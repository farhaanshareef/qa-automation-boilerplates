package com.company.project.reporting.cqm;

import com.jcraft.jsch.JSch;
import com.jcraft.jsch.JSchException;
import com.jcraft.jsch.Session;
import java.io.File;
import java.util.Properties;

/**
 * Local-port-forwarding SSH tunnel to the CQM bastion.
 * <p>
 * Java equivalent of the {@code ssh2.forwardOut(...)} usage in
 * {@code automation/api-js/reporters/cqmDirect.cjs}. We forward a randomly
 * assigned local TCP port (jsch picks one when given {@code 0}) to the remote
 * MySQL host:port through the bastion. The MySQL JDBC driver then connects to
 * {@code 127.0.0.1:<localPort>} the way a normal local DB would respond.
 *
 * <p>{@link #close()} tears the session down. Keep one tunnel per publish.
 */
public class SshTunnel implements AutoCloseable {

  private final Session session;
  private final int localPort;

  private SshTunnel(Session session, int localPort) {
    this.session = session;
    this.localPort = localPort;
  }

  public static SshTunnel open(
      String sshHost, int sshPort, String sshUser, File sshKey, String remoteHost, int remotePort)
      throws JSchException {
    JSch jsch = new JSch();
    jsch.addIdentity(sshKey.getAbsolutePath());

    Session session = jsch.getSession(sshUser, sshHost, sshPort);
    Properties cfg = new Properties();
    // The bastion is internal and we don't ship its host key with the project,
    // so disable strict host-key checking. This matches the BE-Automation
    // ssh2 setup which also does not pin a fingerprint.
    cfg.put("StrictHostKeyChecking", "no");
    session.setConfig(cfg);
    session.setServerAliveInterval(30_000);
    session.connect(20_000);

    int assignedPort = session.setPortForwardingL(0, remoteHost, remotePort);
    return new SshTunnel(session, assignedPort);
  }

  public int localPort() {
    return localPort;
  }

  public boolean isConnected() {
    return session.isConnected();
  }

  @Override
  public void close() {
    if (session != null && session.isConnected()) {
      session.disconnect();
    }
  }
}
