"""DIRECT CQM path — DB credentials straight from .env, SSH tunnel via bastion.

Used as the AWS-fallback in ``cqm_plugin.py`` and as the only path when
``CQM_DIRECT_DB=1`` is set.
"""

from __future__ import annotations

import contextlib
from dataclasses import dataclass
from typing import Iterator

import pymysql

from src.reporting.cqm import cqm_db
from src.reporting.cqm.ssh_tunnel import open_tunnel
from src.reporting.env_loader import env, env_bool, env_int
from src.utilities.logger import log


@dataclass(frozen=True)
class DirectDbConfig:
    host: str | None
    port: int
    user: str | None
    password: str | None
    database: str | None


def resolve_config() -> DirectDbConfig:
    return DirectDbConfig(
        host=env("DB_HOST"),
        port=env_int("DB_PORT", 3306),
        user=env("DB_USER"),
        password=env("DB_PASSWORD"),
        database=env("DB_NAME"),
    )


def is_available(cfg: DirectDbConfig | None = None) -> bool:
    cfg = cfg or resolve_config()
    return all([cfg.host, cfg.port, cfg.user, cfg.password is not None, cfg.database])


def is_forced() -> bool:
    return (env("CQM_DIRECT_DB") or "").strip() == "1"


def is_disabled_explicitly() -> bool:
    return (env("CQM_DIRECT_DB") or "").strip() == "0"


def validate(cfg: DirectDbConfig) -> None:
    missing = [
        k for k, v in {
            "DB_HOST": cfg.host,
            "DB_USER": cfg.user,
            "DB_PASSWORD": cfg.password,
            "DB_NAME": cfg.database,
        }.items() if not v
    ]
    if missing:
        raise RuntimeError(
            f"DIRECT path requires {', '.join(missing)} in .env. "
            "Either populate them or set CQM_DIRECT_DB=0 to disable the fallback."
        )


@contextlib.contextmanager
def open_session() -> Iterator[tuple[pymysql.connections.Connection, int]]:
    """Context manager — yields ``(connection, local_tunnel_port)``."""
    cfg = resolve_config()
    validate(cfg)
    with open_tunnel(cfg.host, cfg.port) as local_port:
        conn = cqm_db.open_connection(
            host="127.0.0.1",
            port=local_port,
            user=cfg.user,
            password=cfg.password,
            database=cfg.database,
        )
        try:
            log.info(f"[directCqmPublisher] DB connection established (local tunnel port={local_port}).")
            yield conn, local_port
        finally:
            try:
                conn.close()
            except Exception:  # noqa: BLE001
                pass


def env_bool_alias(*names: str, default: bool = False) -> bool:
    """Tiny convenience: read the first set bool-ish env var amongst ``names``."""
    for name in names:
        if env(name) is not None:
            return env_bool(name, default)
    return default
