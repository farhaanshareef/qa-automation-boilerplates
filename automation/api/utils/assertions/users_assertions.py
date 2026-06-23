"""Reqres users list/get assertions."""
from __future__ import annotations

from typing import Any

from utils.assertions.core_assertions import as_object
from utils.users_list_helpers import extract_users_list


def assert_pagination_meta(response_body: Any, expected: dict[str, Any] | None = None) -> dict[str, Any]:
    expected = expected or {}
    listed = extract_users_list(response_body)
    for field in ("page", "perPage", "total", "totalPages"):
        if field in expected:
            assert listed[field] == expected[field], f"pagination {field}"
    if "maxDataLength" in expected:
        assert len(listed["users"]) <= expected["maxDataLength"], "data array length"
    return listed


def assert_user_body(response_body: Any, expected_id: int) -> None:
    body = as_object(response_body)
    data = as_object(body["data"])
    assert data["id"] == expected_id, "user id matches"
    assert isinstance(data["email"], str)
    assert isinstance(data["first_name"], str)
    assert isinstance(data["last_name"], str)
    assert isinstance(data["avatar"], str)
