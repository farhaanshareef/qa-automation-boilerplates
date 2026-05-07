"""Project-wide .env loader.

Importing this module loads `.env` from the repository root into ``os.environ``.
Values already present in the OS environment win over .env values, mirroring the
JS branch's contract and matching python-dotenv's default precedence.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Final

from dotenv import load_dotenv

_PROJECT_ROOT: Final[Path] = Path(__file__).resolve().parents[2]
_LOADED: bool = False


def load_env(force: bool = False) -> Path:
    """Load `.env` from the repo root.

    Returns the path that was loaded (whether or not it existed).
    Calling this multiple times is a no-op unless ``force=True``.
    """
    global _LOADED
    env_path = _PROJECT_ROOT / ".env"
    if _LOADED and not force:
        return env_path
    # override=False: respect existing env vars (prod runners), matches JS behaviour.
    load_dotenv(dotenv_path=env_path, override=False)
    _LOADED = True
    return env_path


def project_root() -> Path:
    return _PROJECT_ROOT


def env(key: str, default: str | None = None) -> str | None:
    """Convenience reader. Returns ``default`` (or None) if the var is unset/empty."""
    value = os.environ.get(key)
    if value is None or value == "":
        return default
    return value


def env_bool(key: str, default: bool = False) -> bool:
    """Reader that interprets `1/true/yes/on` as True (case-insensitive)."""
    value = os.environ.get(key)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_int(key: str, default: int) -> int:
    value = os.environ.get(key)
    if value is None or value == "":
        return default
    try:
        return int(value)
    except ValueError:
        return default


# Auto-load on import so any module that needs env vars just does
# `from src.reporting.env_loader import env`.
load_env()
