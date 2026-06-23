"""Mingleat users list assertions."""
from __future__ import annotations

from typing import Any

from utils.mingleat_users_list_helpers import (
    all_items_match_search_term,
    extract_mingleat_users_list,
    get_mingleat_full_names,
    is_name_list_sorted,
)


def assert_mingleat_pagination(response_body: Any, expected: dict[str, Any] | None = None) -> dict[str, Any]:
    expected = expected or {}
    listed = extract_mingleat_users_list(response_body)
    assert listed["success"] is True, "success should be true"
    for field in ("page", "pageSize", "totalRecords", "totalPages"):
        if field in expected:
            assert listed[field] == expected[field], f"pagination {field}"
    if "maxItemCount" in expected:
        assert len(listed["items"]) <= expected["maxItemCount"], "items length"
    if "minItemCount" in expected:
        assert len(listed["items"]) >= expected["minItemCount"], "items length"
    return listed


def assert_mingleat_server_sorted_by_name(response_body: Any, direction: str) -> dict[str, Any]:
    listed = assert_mingleat_pagination(response_body)
    names = get_mingleat_full_names(listed["items"])
    assert is_name_list_sorted(names, direction), f"items should be sorted {direction} by name"
    return listed


def assert_mingleat_search_results(response_body: Any, search_term: str) -> dict[str, Any]:
    listed = assert_mingleat_pagination(response_body)
    assert all_items_match_search_term(listed["items"], search_term), (
        f'every item should match search term "{search_term}"'
    )
    return listed


def assert_mingleat_empty_search(response_body: Any) -> dict[str, Any]:
    listed = assert_mingleat_pagination(
        response_body,
        {"totalRecords": 0, "totalPages": 0, "maxItemCount": 0},
    )
    assert listed["items"] == [], "items should be empty"
    return listed


def assert_mingleat_items_have_status(response_body: Any, status: str) -> dict[str, Any]:
    listed = assert_mingleat_pagination(response_body)
    for item in listed["items"]:
        assert item["status"] == status, f"user {item['id']} status"
    return listed


def assert_mingleat_validation_error(response_body: Any) -> dict[str, Any]:
    body = response_body if isinstance(response_body, dict) else {}
    assert body.get("success") is False, "success should be false"
    error = body.get("error", {})
    assert isinstance(error, dict) and error.get("code") == "ERR_VALIDATION", "validation error code"
    return body
