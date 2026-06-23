"""Build and parse Reqres GET /api/users list responses."""
from __future__ import annotations

from typing import Any

from config.users_constants import FIRST_PAGE


def users_list_query(page_or_options: int | dict[str, Any] = FIRST_PAGE) -> dict[str, Any]:
    if isinstance(page_or_options, dict):
        page = page_or_options.get("page", FIRST_PAGE)
        query: dict[str, Any] = {"page": page}
        if "perPage" in page_or_options:
            query["per_page"] = page_or_options["perPage"]
        if "delay" in page_or_options:
            query["delay"] = page_or_options["delay"]
        return query
    return {"page": page_or_options}


def extract_users_list(response_body: Any) -> dict[str, Any]:
    if not isinstance(response_body, dict):
        raise TypeError("users list response body must be a JSON object")
    data = response_body.get("data", [])
    users = data if isinstance(data, list) else []
    return {
        "page": int(response_body.get("page", 0)),
        "perPage": int(response_body.get("per_page", 0)),
        "total": int(response_body.get("total", 0)),
        "totalPages": int(response_body.get("total_pages", 0)),
        "users": users,
    }
