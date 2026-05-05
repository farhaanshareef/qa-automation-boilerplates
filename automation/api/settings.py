"""Typed accessor for all environment-driven configuration.

Every base URL, credential, and tuning knob the API suite reads lives here.
Tests, clients, and payloads call these functions — never ``os.environ`` inline.
"""
from __future__ import annotations

import os


class MissingBaseUrl(RuntimeError):
    """Raised when a required base URL is absent from .env."""


def reqres_base_url() -> str:
    url = os.environ.get("REQRES_BASE_URL", "").strip().rstrip("/")
    if not url:
        raise MissingBaseUrl(
            "REQRES_BASE_URL is not set. "
            "Populate it in automation/api/.env (see .env.example)."
        )
    return url


def reqres_api_key() -> str:
    for name in ("REQRES_API_KEY", "API_KEY"):
        val = os.environ.get(name, "").strip()
        if val:
            return val
    return ""


def request_timeout_s() -> float:
    return float(os.environ.get("REQUEST_TIMEOUT_S", "15"))


def max_response_time_s() -> float:
    return float(os.environ.get("MAX_RESPONSE_TIME_S", "3.0"))


def use_mock() -> bool:
    return os.environ.get("USE_MOCK", "0").strip() == "1"
