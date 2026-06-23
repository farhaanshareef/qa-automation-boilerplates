"""Typed accessor for all environment-driven configuration."""
from __future__ import annotations

import os


class MissingBaseUrlError(RuntimeError):
    """Raised when a required base URL is absent from .env."""


def _required_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise MissingBaseUrlError(
            f"{name} is not set. Copy automation/api/.env.example to automation/api/.env and populate it."
        )
    return value


def _number_env(name: str, fallback: float) -> float:
    raw = os.environ.get(name, "").strip()
    if not raw:
        return fallback
    parsed = float(raw)
    if parsed <= 0:
        raise ValueError(f"{name} must be a positive number.")
    return parsed


def _flag_enabled(name: str) -> bool:
    value = os.environ.get(name, "").strip().lower()
    return value in {"1", "true", "yes"}


def reqres_base_url() -> str:
    return _required_env("REQRES_BASE_URL").rstrip("/")


def reqres_api_key() -> str:
    for name in ("REQRES_API_KEY", "API_KEY"):
        val = os.environ.get(name, "").strip()
        if val:
            return val
    return ""


def has_reqres_api_key() -> bool:
    return bool(reqres_api_key())


def request_timeout_s() -> float:
    return _number_env("REQUEST_TIMEOUT_S", 15.0)


def request_timeout_ms() -> float:
    return request_timeout_s() * 1000.0


def max_response_time_s() -> float:
    return _number_env("MAX_RESPONSE_TIME_S", 3.0)


def max_response_time_ms() -> float:
    return max_response_time_s() * 1000.0


def mingleat_base_url() -> str:
    return _required_env("MINGLEAT_BASE_URL").rstrip("/")


def mingleat_bearer_token() -> str:
    return os.environ.get("MINGLEAT_BEARER_TOKEN", "").strip()


def has_mingleat_bearer_token() -> bool:
    return bool(mingleat_bearer_token())


def run_mingleat_enabled() -> bool:
    return _flag_enabled("RUN_MINGLEAT")


def mingleat_suite_enabled() -> bool:
    if not run_mingleat_enabled():
        return False
    if not os.environ.get("MINGLEAT_BASE_URL", "").strip():
        return False
    return has_mingleat_bearer_token()


def mingleat_skip_reason() -> str | None:
    if not run_mingleat_enabled():
        return "RUN_MINGLEAT is not 1 in automation/api/.env"
    if not os.environ.get("MINGLEAT_BASE_URL", "").strip():
        return "MINGLEAT_BASE_URL is not set in automation/api/.env"
    if not has_mingleat_bearer_token():
        return "MINGLEAT_BEARER_TOKEN is not set in automation/api/.env"
    return None


def use_mock() -> bool:
    return os.environ.get("USE_MOCK", "0").strip() == "1"
