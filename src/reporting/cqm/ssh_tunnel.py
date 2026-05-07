"""SSH-bastion port forward used by both the AWS and DIRECT CQM paths.

The CQM MySQL endpoint is in a private VPC; we tunnel through the bastion at
``SSH_HOST`` using ``SSH_KEY_PATH``. Returns a context manager that yields the
local forwarded port.
"""

from __future__ import annotations

import contextlib
from pathlib import Path
from typing import Iterator

from sshtunnel import SSHTunnelForwarder

from src.reporting.env_loader import env, env_int, project_root
from src.utilities.logger import log


@contextlib.contextmanager
def open_tunnel(
    remote_host: str,
    remote_port: int,
    *,
    ssh_host: str | None = None,
    ssh_port: int | None = None,
    ssh_user: str | None = None,
    ssh_key_path: str | Path | None = None,
) -> Iterator[int]:
    """Open an SSH tunnel and yield the local port that points at the remote."""
    ssh_host = ssh_host or env("SSH_HOST")
    ssh_user = ssh_user or env("SSH_USER", "ubuntu")
    ssh_key_path = ssh_key_path or env("SSH_KEY_PATH", "bastionhost-ohio.pem")
    ssh_port = ssh_port or env_int("SSH_PORT", 22)

    if not ssh_host:
        raise RuntimeError("SSH_HOST not set — cannot open bastion tunnel.")

    key_path = Path(ssh_key_path)
    if not key_path.is_absolute():
        key_path = (project_root() / key_path).resolve()
    if not key_path.exists():
        raise RuntimeError(
            f"SSH key not found at {key_path}. Place bastionhost-ohio.pem at "
            "the project root (or set SSH_KEY_PATH to an absolute path)."
        )

    log.info(
        f"[ssh] Opening tunnel via {ssh_user}@{ssh_host}:{ssh_port} -> "
        f"{remote_host}:{remote_port}"
    )
    forwarder = SSHTunnelForwarder(
        (ssh_host, ssh_port),
        ssh_username=ssh_user,
        ssh_pkey=str(key_path),
        remote_bind_address=(remote_host, remote_port),
        local_bind_address=("127.0.0.1", 0),
        set_keepalive=10.0,
    )
    forwarder.start()
    try:
        local_port = forwarder.local_bind_port
        log.info(f"[ssh] Tunnel established -> 127.0.0.1:{local_port}")
        yield local_port
    finally:
        try:
            forwarder.stop()
        except Exception:  # noqa: BLE001
            pass
