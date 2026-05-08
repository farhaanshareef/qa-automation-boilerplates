"""AWS Secrets Manager → CQM publish path.

Python-native equivalent of the JS reference's call into ``@test/integrations``:
the JS package fetches DB credentials from AWS Secrets Manager, opens an SSH
tunnel via the bastion, and runs the same INSERTs the DIRECT path uses. We
re-implement the same flow with ``boto3`` + ``sshtunnel`` + ``PyMySQL`` so
nothing depends on the private VentureDive npm package.
"""
from __future__ import annotations

import json
import logging
import pathlib
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Iterator

import boto3
import pymysql
from sshtunnel import SSHTunnelForwarder

from .direct import (
    DirectDbConfig,
    insert_automation_run,
    insert_test_executions,
    lookup_component_id_by_key,
)
from .utils import (
    DEFAULT_DB_PORT,
    DEFAULT_SSH_PORT,
    env_first,
    must_env,
    parse_positive_int,
    resolve_secret_path,
)

logger = logging.getLogger(__name__)

_SSH_TUNNEL_TIMEOUT_S = 20.0
_DEFAULT_DB_KEYS_HOST = ("host", "DB_HOST", "dbHost", "endpoint")
_DEFAULT_DB_KEYS_PORT = ("port", "DB_PORT", "dbPort")
_DEFAULT_DB_KEYS_USER = ("username", "user", "DB_USER", "dbUser")
_DEFAULT_DB_KEYS_PASSWORD = ("password", "DB_PASSWORD", "dbPassword")
_DEFAULT_DB_KEYS_NAME = ("dbname", "database", "DB_NAME", "dbName")


@dataclass
class AwsCqmConfig:
    secret_name: str
    region: str
    aws_access_key_id: str
    aws_secret_access_key: str
    aws_session_token: str
    ssh_host: str
    ssh_port: int
    ssh_user: str
    ssh_key_path: str


def resolve_aws_config(layer_root: pathlib.Path) -> AwsCqmConfig:
    secret_name = must_env("AWS_SECRET_NAME", "secret_name")
    region = must_env("AWS_REGION", "region")
    access_key = must_env("AWS_ACCESS_KEY_ID", "aws_access_key_id")
    secret_key = must_env("AWS_SECRET_ACCESS_KEY", "aws_secret_access_key")
    session_token = env_first("AWS_SESSION_TOKEN", "aws_session_token")
    ssh_host = must_env("SSH_HOST", "sshHost")
    ssh_user = must_env("SSH_USER", "sshUser")
    ssh_key_raw = must_env("SSH_KEY_PATH", "sshKeyPath")
    ssh_key_path = resolve_secret_path(ssh_key_raw, layer_root)
    ssh_port = parse_positive_int(env_first("SSH_PORT", "sshPort"), DEFAULT_SSH_PORT)
    return AwsCqmConfig(
        secret_name=secret_name,
        region=region,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        aws_session_token=session_token,
        ssh_host=ssh_host,
        ssh_port=ssh_port,
        ssh_user=ssh_user,
        ssh_key_path=ssh_key_path,
    )


def fetch_secret_payload(cfg: AwsCqmConfig) -> dict:
    """Fetch the secret JSON from AWS Secrets Manager."""
    if not pathlib.Path(cfg.ssh_key_path).exists():
        raise RuntimeError(
            f"CQM AWS-DB: SSH key not found at {cfg.ssh_key_path}"
        )
    client_kwargs = {
        "region_name": cfg.region,
        "aws_access_key_id": cfg.aws_access_key_id,
        "aws_secret_access_key": cfg.aws_secret_access_key,
    }
    if cfg.aws_session_token:
        client_kwargs["aws_session_token"] = cfg.aws_session_token

    client = boto3.client("secretsmanager", **client_kwargs)
    response = client.get_secret_value(SecretId=cfg.secret_name)
    if "SecretString" in response and response["SecretString"]:
        try:
            return json.loads(response["SecretString"])
        except json.JSONDecodeError as exc:
            raise RuntimeError(
                f"AWS Secrets Manager: payload at '{cfg.secret_name}' is not valid JSON: {exc}"
            ) from exc
    raise RuntimeError(
        f"AWS Secrets Manager: no SecretString returned for '{cfg.secret_name}'."
    )


def _pick(payload: dict, keys: tuple[str, ...], *, default: str | int = "") -> str | int:
    for key in keys:
        if key in payload and payload[key] not in (None, ""):
            return payload[key]
    return default


def _to_direct_config(secret: dict, cfg: AwsCqmConfig) -> DirectDbConfig:
    db_host = str(_pick(secret, _DEFAULT_DB_KEYS_HOST, default=""))
    db_port_raw = _pick(secret, _DEFAULT_DB_KEYS_PORT, default=DEFAULT_DB_PORT)
    db_user = str(_pick(secret, _DEFAULT_DB_KEYS_USER, default=""))
    db_password = str(_pick(secret, _DEFAULT_DB_KEYS_PASSWORD, default=""))
    db_name = str(_pick(secret, _DEFAULT_DB_KEYS_NAME, default=""))

    if not db_host or not db_user or not db_name:
        raise RuntimeError(
            "AWS Secrets Manager: secret payload missing one of host/user/dbname. "
            f"Available keys: {sorted(secret.keys())}"
        )

    try:
        db_port = int(db_port_raw)
    except (TypeError, ValueError):
        db_port = DEFAULT_DB_PORT

    return DirectDbConfig(
        ssh_host=cfg.ssh_host,
        ssh_port=cfg.ssh_port,
        ssh_user=cfg.ssh_user,
        ssh_key_path=cfg.ssh_key_path,
        db_host=db_host,
        db_port=db_port,
        db_user=db_user,
        db_password=db_password,
        db_name=db_name,
    )


@contextmanager
def open_aws_connection(
    layer_root: pathlib.Path,
) -> Iterator[pymysql.connections.Connection]:
    """Open SSH tunnel to bastion + MySQL via AWS-Secrets-managed creds."""
    cfg = resolve_aws_config(layer_root)
    secret = fetch_secret_payload(cfg)
    direct_cfg = _to_direct_config(secret, cfg)

    tunnel = SSHTunnelForwarder(
        (cfg.ssh_host, cfg.ssh_port),
        ssh_username=cfg.ssh_user,
        ssh_pkey=cfg.ssh_key_path,
        remote_bind_address=(direct_cfg.db_host, direct_cfg.db_port),
    )
    tunnel.daemon_forward_servers = True
    tunnel.start()
    conn: pymysql.connections.Connection | None = None
    try:
        conn = pymysql.connect(
            host="127.0.0.1",
            port=tunnel.local_bind_port,
            user=direct_cfg.db_user,
            password=direct_cfg.db_password,
            database=direct_cfg.db_name,
            charset="utf8mb4",
            cursorclass=pymysql.cursors.DictCursor,
            connect_timeout=int(_SSH_TUNNEL_TIMEOUT_S),
        )
        yield conn
    finally:
        try:
            if conn is not None:
                conn.close()
        except Exception:
            logger.debug("CQM AWS: MySQL close raised", exc_info=True)
        try:
            tunnel.stop()
        except Exception:
            logger.debug("CQM AWS: SSH tunnel stop raised", exc_info=True)


# Re-export so the reporter can import a single namespace.
__all__ = [
    "AwsCqmConfig",
    "fetch_secret_payload",
    "insert_automation_run",
    "insert_test_executions",
    "lookup_component_id_by_key",
    "open_aws_connection",
    "resolve_aws_config",
]
