"""Reusable assertion helpers for the API test suite."""
from __future__ import annotations

import json
import logging
from typing import Any

import requests

from settings import max_response_time_s

logger = logging.getLogger(__name__)

_SERVER_GENERATED_KEYS = frozenset({"id", "createdAt", "updatedAt", "token"})


def assert_response_time(
    response: requests.Response,
    *,
    max_seconds: float | None = None,
) -> None:
    """Assert the response completed within the SLA threshold."""
    threshold = max_seconds if max_seconds is not None else max_response_time_s()
    elapsed = response.elapsed.total_seconds()
    assert elapsed <= threshold, (
        f"Response time {elapsed:.2f}s exceeds SLA {threshold:.1f}s "
        f"for {response.request.method} {response.request.url}"
    )


def assert_request_echoed_in_response(
    payload: dict[str, Any],
    response: requests.Response,
    *,
    ignore: set[str] | None = None,
) -> None:
    """Assert the server echoed every non-server-generated field from the payload."""
    ignore_keys = _SERVER_GENERATED_KEYS | (ignore or set())
    body = response.json()
    for key, value in payload.items():
        if key in ignore_keys:
            continue
        assert key in body, f"Key '{key}' missing in response body: {_truncate(body)}"
        assert body[key] == value, (
            f"Payload mismatch for '{key}': sent {value!r}, got {body[key]!r}"
        )


def assert_json_content_type(response: requests.Response) -> None:
    """Assert the Content-Type header indicates JSON."""
    ct = response.headers.get("Content-Type", "")
    assert ct.startswith("application/json"), (
        f"Expected Content-Type application/json, got '{ct}'"
    )


def _truncate(obj: Any, limit: int = 500) -> str:
    text = json.dumps(obj, default=str)
    return text[:limit] + ("…" if len(text) > limit else "")
