"""CQM helper functions shared by AWS / DIRECT publish paths and the reporter."""
from __future__ import annotations

import logging
import os
import re
import subprocess
from datetime import datetime, timezone
from typing import Iterable
from zoneinfo import ZoneInfo

logger = logging.getLogger(__name__)

DEFAULT_CQM_TIMEZONE = "Asia/Karachi"
DEFAULT_SSH_PORT = 22
DEFAULT_DB_PORT = 3306
FAILURE_REASON_HARD_LIMIT = 250
FAILURE_REASON_LINE_LIMIT = 2

_ANSI_RE = re.compile(r"\x1b\[.*?m")
_FAILURE_KEYWORDS_RE = re.compile(
    r"Expected|Received|Error|Timed out|expect|AssertionError|assert",
    re.IGNORECASE,
)


def env_first(*keys: str) -> str:
    """Return the first non-empty stripped environment variable."""
    for key in keys:
        raw = os.environ.get(key, "")
        if isinstance(raw, str) and raw.strip():
            return raw.strip()
    return ""


def resolve_secret_path(raw_path: str, layer_root: "os.PathLike[str]") -> str:
    """Resolve a (possibly relative) secret-file path against several locations.

    Search order (first existing wins):

    1. Absolute path or path relative to CWD.
    2. ``<layer_root>/<raw_path>``           — e.g. ``automation/api/<raw>``.
    3. ``<layer_root.parent>/<raw_path>``    — e.g. ``automation/<raw>``.
    4. ``<layer_root.parent.parent>/<raw_path>``  — repo root.

    Returns the absolute path of the first existing candidate, or the raw
    path resolved against ``layer_root`` if none exist (so the caller's
    ``not exists`` error message still names a sensible location).
    """
    import pathlib

    if not raw_path:
        return raw_path
    raw = pathlib.Path(raw_path)
    if raw.is_absolute() and raw.exists():
        return str(raw)

    layer = pathlib.Path(layer_root)
    candidates = [
        raw,
        layer / raw,
        layer.parent / raw,
        layer.parent.parent / raw,
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate.resolve())
    # Default to the layer-root candidate so error messages stay deterministic.
    return str((layer / raw).resolve())


def must_env(*keys: str) -> str:
    value = env_first(*keys)
    if not value:
        primary = keys[0]
        rest = f" (or {', '.join(keys[1:])})" if len(keys) > 1 else ""
        raise RuntimeError(f"Missing required env var: {primary}{rest}")
    return value


def cqm_enabled() -> bool:
    return os.environ.get("CQM_INTEGRATION", "").strip().lower() in {"1", "true", "yes"}


def parse_positive_int(value: str | None, fallback: int) -> int:
    if value is None:
        return fallback
    try:
        n = int(str(value).strip())
        return n if n > 0 else fallback
    except (TypeError, ValueError):
        return fallback


def resolve_component_key() -> str:
    explicit = env_first("COMPONENT_KEY")
    if explicit:
        return explicit
    api_specific = env_first("COMPONENT_KEY_API")
    if api_specific:
        return api_specific
    return must_env("COMPONENT_KEY_UI")


def resolve_commit_id() -> str:
    explicit = env_first("COMMIT_ID", "CQM_COMMIT_ID")
    if explicit:
        return explicit
    return get_current_git_commit_id()


def get_current_git_commit_id() -> str:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "HEAD"],
            stderr=subprocess.DEVNULL,
        )
        return out.decode("utf-8").strip()
    except (subprocess.CalledProcessError, FileNotFoundError, OSError):
        return "unknown"


def format_datetime(dt: datetime) -> str:
    """Return ``YYYY-MM-DD HH:MM:SS`` in the configured timezone."""
    tz_name = env_first("CQM_TIMEZONE") or DEFAULT_CQM_TIMEZONE
    try:
        tz = ZoneInfo(tz_name)
    except Exception:  # pragma: no cover - defensive against bad tz names
        tz = ZoneInfo(DEFAULT_CQM_TIMEZONE)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(tz).strftime("%Y-%m-%d %H:%M:%S")


def clean_failure_reason(message: str | None) -> str:
    no_ansi = _ANSI_RE.sub("", message or "")
    lines = no_ansi.split("\n")
    filtered = [line for line in lines if _FAILURE_KEYWORDS_RE.search(line)]
    candidate = " ".join(filtered[:FAILURE_REASON_LINE_LIMIT]).strip()
    if candidate:
        return candidate
    return no_ansi[:FAILURE_REASON_HARD_LIMIT].strip()


def format_scenario_title(record: dict) -> str:
    base = record.get("full_title") or record.get("title") or ""
    return re.sub(r"\s+@\S+", "", base).strip()


def aws_path_configured() -> bool:
    required = (
        "AWS_SECRET_NAME",
        "AWS_REGION",
        "AWS_ACCESS_KEY_ID",
        "AWS_SECRET_ACCESS_KEY",
        "SSH_HOST",
        "SSH_USER",
        "SSH_KEY_PATH",
    )
    return all(env_first(key) for key in required)


def status_label(status: str) -> str:
    if status in ("passed", "pass"):
        return "Passed"
    if status in ("skipped", "skip", "pending"):
        return "Skipped"
    return "Failed"


def to_cqm_record(
    raw: dict,
    *,
    started_at: datetime,
    ended_at: datetime,
    recorded_at: datetime,
) -> dict:
    """Convert one orchestrator-shape record into a CQM DB row dict.

    Input keys (loose): ``status``, ``full_title``/``title``, ``error_message``.
    """
    label = status_label(raw.get("status", ""))
    return {
        "test_case_name": format_scenario_title(raw),
        "test_case_status": label,
        "failure_reason": (
            clean_failure_reason(raw.get("error_message") or "Unknown error")
            if label == "Failed"
            else None
        ),
        "test_start_time": format_datetime(started_at),
        "test_end_time": format_datetime(ended_at),
        "recorded_at": format_datetime(recorded_at),
    }


def summarize_counts(cqm_rows: Iterable[dict]) -> tuple[int, int, int]:
    passed = failed = skipped = 0
    for row in cqm_rows:
        label = row.get("test_case_status")
        if label == "Passed":
            passed += 1
        elif label == "Skipped":
            skipped += 1
        else:
            failed += 1
    return passed, failed, skipped
