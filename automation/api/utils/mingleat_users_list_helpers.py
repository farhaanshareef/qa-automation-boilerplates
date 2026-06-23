"""Parse and validate Mingleat GET /api/v1/users list responses."""
from __future__ import annotations

from typing import Any


def extract_mingleat_users_list(response_body: Any) -> dict[str, Any]:
    if not isinstance(response_body, dict):
        raise TypeError("Mingleat users list response body must be a JSON object")
    data = response_body.get("data", {})
    data_dict = data if isinstance(data, dict) else {}
    pagination = data_dict.get("pagination", {})
    pagination_dict = pagination if isinstance(pagination, dict) else {}
    items = data_dict.get("items", [])
    items_list = items if isinstance(items, list) else []
    return {
        "success": bool(response_body.get("success")),
        "items": items_list,
        "page": int(pagination_dict.get("page", 0)),
        "pageSize": int(pagination_dict.get("pageSize", 0)),
        "totalRecords": int(pagination_dict.get("totalRecords", 0)),
        "totalPages": int(pagination_dict.get("totalPages", 0)),
    }


def get_mingleat_full_names(items: list[dict[str, Any]]) -> list[str]:
    return [str(item.get("fullName", "")) for item in items]


def is_name_list_sorted(names: list[str], direction: str) -> bool:
    sorted_names = sorted(names, key=str.casefold)
    expected = list(reversed(sorted_names)) if direction == "desc" else sorted_names
    return names == expected


def all_items_match_search_term(items: list[dict[str, Any]], search_term: str) -> bool:
    needle = search_term.strip().casefold()
    if not needle:
        return len(items) == 0
    for item in items:
        full_name = str(item.get("fullName", "")).casefold()
        email = str(item.get("email", "")).casefold()
        if needle not in full_name and needle not in email:
            return False
    return True
