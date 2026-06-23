"""Core HTTP assertions shared across API modules."""
from __future__ import annotations

import json
from datetime import datetime
from typing import Any

import jsonschema

from settings import max_response_time_ms
from utils.http.request_handler import HttpResponse

_SERVER_GENERATED_KEYS = frozenset({"id", "createdAt", "updatedAt", "token"})


def assert_status(response: HttpResponse, expected_status: int) -> None:
    assert response.status == expected_status, (
        f"{response.method} {response.path} returned {response.status}: {response.text[:500]}"
    )


def assert_json_content_type(response: HttpResponse) -> None:
    content_type = response.headers.get("content-type", response.headers.get("Content-Type", ""))
    assert content_type.startswith("application/json"), (
        f"{response.method} {response.path} Content-Type expected application/json, got {content_type!r}"
    )


def assert_response_time(response: HttpResponse, max_ms: float | None = None) -> None:
    threshold = max_response_time_ms() if max_ms is None else max_ms
    assert response.duration_ms <= threshold, (
        f"{response.method} {response.path} took {response.duration_ms:.0f}ms (limit {threshold:.0f}ms)"
    )


def as_object(value: Any) -> dict[str, Any]:
    assert isinstance(value, dict), "response body should be a JSON object"
    assert not isinstance(value, list), "response body should not be an array"
    return value


def assert_request_echoed_in_response(
    payload: dict[str, Any],
    response: HttpResponse,
    *,
    ignore: set[str] | None = None,
) -> None:
    body = as_object(response.body)
    ignored = _SERVER_GENERATED_KEYS | (ignore or set())
    for key, value in payload.items():
        if key in ignored:
            continue
        assert key in body, f"response body should include '{key}'"
        assert body[key] == value, f"response should echo '{key}'"


def validate_schema(body: Any, schema: dict[str, Any]) -> None:
    jsonschema.validate(instance=body, schema=schema)


def assert_schema(response: HttpResponse, schema: dict[str, Any]) -> None:
    validate_schema(response.body, schema)


def expect_iso_timestamp(value: Any) -> None:
    assert isinstance(value, str), "timestamp should be a string"
    datetime.fromisoformat(value.replace("Z", "+00:00"))
