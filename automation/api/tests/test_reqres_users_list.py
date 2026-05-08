"""Reqres.in — user list endpoints.

Covers TC-REQRES-001.
Spec: FR-01; documents/input/SPEC-REQRES_API.md §2.1, §3.2, §5.
"""
from __future__ import annotations

from utils.assertions import assert_json_content_type, assert_response_time
from utils.reqres import fresh_client, requires_live_reqres
from utils.schema import validate_schema


@requires_live_reqres
def test_tc_reqres_001_list_users_page_2() -> None:
    """TC-REQRES-001 — GET /api/users?page=2 returns paginated user list (FR-01)."""
    r = fresh_client().list_users(page=2)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_users_list.schema.json")

    assert body["page"] == 2
    assert body["per_page"] == 6
    assert isinstance(body["total"], int)
    assert isinstance(body["total_pages"], int)
    assert isinstance(body["data"], list)
    assert len(body["data"]) <= body["per_page"]

    for user in body["data"]:
        for key in ("id", "email", "first_name", "last_name", "avatar"):
            assert key in user, f"Missing key '{key}' in user: {user}"
