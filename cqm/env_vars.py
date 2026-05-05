"""
Resolve CQM / SSH settings from environment (.env).

Uses the kit variable names with sensible fallbacks for alternate spellings.
"""

from __future__ import annotations

import os
from pathlib import Path

import pytz


def env_first(*keys: str, default: str = "") -> str:
    """First non-empty trimmed value among ``keys``."""
    for key in keys:
        raw = os.environ.get(key)
        if raw is None:
            continue
        val = raw.strip()
        if val:
            return val
    return default


def resolve_commit_id() -> str:
    return env_first("COMMIT_ID", "MASTER_BRANCH_COMMIT_ID", "CQM_COMMIT_ID")


def resolve_component_raw() -> str:
    """Prefer COMPONENT_ID (numeric FK); else COMPONENT_KEY."""
    return env_first("COMPONENT_ID", "COMPONENT_KEY")


def resolve_ssh_host() -> str:
    return env_first("SSH_HOST", "SONAR_SSH_HOST")


def resolve_ssh_user() -> str:
    return env_first("SSH_USER", "SONAR_SSH_USER")


def resolve_ssh_pem_raw() -> str:
    return env_first("SSH_PEM_PATH", "SSH_KEY_PATH", "SONAR_SSH_PEM_PATH")


def resolve_ssh_pem_path(project_root: Path) -> str:
    pem = resolve_ssh_pem_raw()
    if pem and not os.path.isabs(pem):
        return str(project_root / pem)
    return pem


def resolve_db_host() -> str:
    return env_first("DB_HOST", "MYSQL_HOST")


def resolve_db_user() -> str:
    return env_first("DB_USER", "MYSQL_USER")


def resolve_db_name() -> str:
    return env_first("DB_NAME", "MYSQL_DATABASE")


def resolve_db_password() -> str:
    """Password may be empty; never fall back to a wrong key silently."""
    for key in ("DB_PASSWORD", "MYSQL_PASSWORD", "DB_PASS"):
        if os.environ.get(key) is not None:
            return os.environ.get(key, "") or ""
    return ""


def resolve_db_port() -> str:
    return env_first("DB_PORT", "MYSQL_PORT", default="3306")


def resolve_cqm_timezone_name() -> str:
    return env_first("CQM_TIMEZONE", default="Asia/Karachi")


def cqm_timezone():
    """pytz timezone for CQM timestamps (from ``CQM_TIMEZONE``)."""
    name = resolve_cqm_timezone_name()
    try:
        return pytz.timezone(name)
    except pytz.exceptions.UnknownTimeZoneError:
        return pytz.timezone("Asia/Karachi")
