"""AWS-first CQM path — DB credentials fetched from AWS Secrets Manager.

Falls back to DIRECT in ``cqm_plugin.py`` if anything here throws.
"""

from __future__ import annotations

import contextlib
import json
from typing import Iterator

import boto3
import pymysql

from src.reporting.cqm import cqm_db
from src.reporting.cqm.ssh_tunnel import open_tunnel
from src.reporting.env_loader import env, env_int
from src.utilities.logger import log


def is_configured() -> bool:
    return all([
        env("AWS_SECRET_NAME"),
        env("AWS_REGION"),
        env("AWS_ACCESS_KEY_ID"),
        env("AWS_SECRET_ACCESS_KEY"),
    ])


def fetch_secret() -> dict:
    region = env("AWS_REGION", "us-east-2")
    secret_name = env("AWS_SECRET_NAME")
    if not secret_name:
        raise RuntimeError("AWS_SECRET_NAME is not set.")

    log.info(f"[awsCqmPublisher] Fetching secret '{secret_name}' from {region}…")
    client = boto3.client(
        "secretsmanager",
        region_name=region,
        aws_access_key_id=env("AWS_ACCESS_KEY_ID"),
        aws_secret_access_key=env("AWS_SECRET_ACCESS_KEY"),
        aws_session_token=env("AWS_SESSION_TOKEN"),
    )
    response = client.get_secret_value(SecretId=secret_name)
    raw = response.get("SecretString")
    if not raw:
        raise RuntimeError(f"AWS Secrets Manager returned no SecretString for '{secret_name}'.")
    return json.loads(raw)


@contextlib.contextmanager
def open_session() -> Iterator[tuple[pymysql.connections.Connection, int]]:
    """Context manager — yields ``(connection, local_tunnel_port)``.

    Raises whatever the AWS / SSH / MySQL stacks throw — caller is responsible
    for falling back to DIRECT.
    """
    secret = fetch_secret()
    db_host = secret.get("host") or secret.get("DB_HOST") or env("DB_HOST")
    db_port = int(secret.get("port") or secret.get("DB_PORT") or env_int("DB_PORT", 3306))
    db_user = secret.get("username") or secret.get("DB_USER") or env("DB_USER")
    db_password = secret.get("password") or secret.get("DB_PASSWORD") or env("DB_PASSWORD")
    db_name = secret.get("dbname") or secret.get("DB_NAME") or env("DB_NAME")

    if not all([db_host, db_user, db_password, db_name]):
        raise RuntimeError(
            "AWS Secrets Manager response did not contain enough DB credentials "
            "and no .env DB_* fallback was set."
        )

    with open_tunnel(db_host, db_port) as local_port:
        conn = cqm_db.open_connection(
            host="127.0.0.1",
            port=local_port,
            user=db_user,
            password=db_password,
            database=db_name,
        )
        try:
            log.info(
                f"[awsCqmPublisher] DB connection established (local tunnel port={local_port})."
            )
            yield conn, local_port
        finally:
            try:
                conn.close()
            except Exception:  # noqa: BLE001
                pass
