"""CQM date / failure text helpers — mirrors reporters/cqmReporter.js helpers."""

from __future__ import annotations

import re
from datetime import datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def cqm_enabled() -> bool:
    import os

    v = (os.environ.get("CQM_INTEGRATION") or "0").strip().lower()
    return v in ("1", "true", "yes")


def env_value(primary: str, secondary: str | None = None) -> str:
    import os

    p = (os.environ.get(primary) or "").strip()
    if p:
        return p
    if secondary:
        s = (os.environ.get(secondary) or "").strip()
        if s:
            return s
    return ""


def must_env(primary: str, secondary: str | None = None) -> str:
    v = env_value(primary, secondary)
    if not v:
        alt = f" (or {secondary})" if secondary else ""
        raise RuntimeError(f"Missing required env var: {primary}{alt}")
    return v


def parse_ssh_port(raw: str) -> int:
    try:
        p = int(raw)
        return p if p > 0 else 22
    except ValueError:
        return 22


def resolve_component_key() -> str:
    explicit = env_value("COMPONENT_KEY")
    if explicit:
        return explicit
    ui = env_value("COMPONENT_KEY_UI")
    if ui:
        return ui
    return must_env("COMPONENT_KEY_API")


def resolve_commit_id(get_git_commit_id: object | None = None) -> str:
    explicit = env_value("COMMIT_ID", "CQM_COMMIT_ID")
    if explicit:
        return explicit
    if callable(get_git_commit_id):
        return str(get_git_commit_id())
    return "unknown"


def format_datetime_cqm(dt: datetime) -> str:
    import os

    tz_name = (os.environ.get("CQM_TIMEZONE") or "Asia/Karachi").strip()
    try:
        tz = ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        tz = ZoneInfo("UTC")
    local = dt.astimezone(tz)
    return local.strftime("%Y-%m-%d %H:%M:%S")


def clean_failure_reason(message: str) -> str:
    no_ansi = re.sub(r"\x1b\[[0-9;]*m", "", message)
    lines = no_ansi.split("\n")
    filtered = [ln for ln in lines if re.search(r"Expected|Received|Error|Timed out|expect", ln, re.I)]
    joined = " ".join(filtered[:2]).strip()
    return (joined or no_ansi[:250]).strip()


def format_scenario_title(nodeid: str) -> str:
    # strip pytest param markers like @[...] if present in user names
    return re.sub(r"\s+@\S+", "", nodeid).strip()
