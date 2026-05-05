"""reqres.in surface helpers — skip markers and client factory."""
from __future__ import annotations

import logging

import pytest
import requests

from clients.reqres_client import ReqresClient
from settings import reqres_api_key, reqres_base_url

logger = logging.getLogger(__name__)


def _probe_live() -> tuple[bool, str]:
    if not reqres_api_key():
        return False, "REQRES_API_KEY is empty (set it in automation/api/.env)"
    try:
        url = reqres_base_url()
    except Exception as exc:
        return False, f"REQRES_BASE_URL missing: {exc}"
    try:
        r = requests.get(
            f"{url}/api/users/2",
            timeout=5,
            headers={"x-api-key": reqres_api_key()},
        )
    except requests.RequestException as exc:
        return False, f"unreachable: {exc.__class__.__name__}: {exc}"
    if r.status_code == 401:
        return False, "401 — API key rejected"
    return True, "ok"


_LIVE_OK, _LIVE_REASON = _probe_live()

requires_live_reqres = pytest.mark.skipif(
    not _LIVE_OK,
    reason=f"live reqres.in unavailable ({_LIVE_REASON}); see automation/api/.env.example",
)


def fresh_client() -> ReqresClient:
    """Return a new ``ReqresClient`` with a fresh ``requests.Session``."""
    return ReqresClient()
