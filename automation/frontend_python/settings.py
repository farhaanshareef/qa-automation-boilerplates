"""Typed accessors for Playwright UI tests (secrets-and-env kit alignment)."""

from __future__ import annotations

import os


def e2e_base_url() -> str:
    """Base URL for the app under test; required for live runs."""
    value = (os.environ.get("E2E_BASE_URL") or os.environ.get("BASE_URL") or "").strip()
    if not value:
        msg = "Set E2E_BASE_URL (preferred) or BASE_URL in automation/frontend_python/.env or repo root .env"
        raise RuntimeError(msg)
    return value


def headless() -> bool:
    raw = (os.environ.get("HEADLESS") or "true").strip().lower()
    return raw in ("1", "true", "yes")
