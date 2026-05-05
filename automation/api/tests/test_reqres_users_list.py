"""Reqres.in — user list and delay endpoints.

Covers TC-REQRES-001..004, TC-REQRES-016.
Spec: FR-01, FR-08; documents/input/SPEC-REQRES_API.md §2.1, §3.2, §5.
"""
from __future__ import annotations

import time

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


@requires_live_reqres
def test_tc_reqres_002_list_users_page_1() -> None:
    """TC-REQRES-002 — GET /api/users?page=1 returns first page (FR-01, boundary)."""
    r = fresh_client().list_users(page=1)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    validate_schema(body, "reqres_users_list.schema.json")

    assert body["page"] == 1
    assert len(body["data"]) > 0, "First page should have at least one user"


@requires_live_reqres
def test_tc_reqres_003_list_users_beyond_last_page() -> None:
    """TC-REQRES-003 — GET /api/users?page=3 returns empty data (FR-01, boundary)."""
    r = fresh_client().list_users(page=3)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    assert body["page"] == 3
    assert body["data"] == [], f"Expected empty data for page beyond last, got: {body['data']}"
    assert "per_page" in body
    assert "total" in body
    assert "total_pages" in body


@requires_live_reqres
def test_tc_reqres_004_list_users_page_zero() -> None:
    """TC-REQRES-004 — GET /api/users?page=0 boundary (FR-01, contract TBD)."""
    r = fresh_client().list_users(page=0)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    assert "page" in body
    assert "data" in body
    assert isinstance(body["data"], list)


@requires_live_reqres
def test_tc_reqres_016_delayed_response() -> None:
    """TC-REQRES-016 — GET /api/users?delay=3 honours delay parameter (FR-08)."""
    start = time.monotonic()
    r = fresh_client().list_users(delay=3)
    elapsed = time.monotonic() - start

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r, max_seconds=15.0)

    assert elapsed >= 3.0, f"Expected >= 3s delay, got {elapsed:.2f}s"

    body = r.json()
    validate_schema(body, "reqres_users_list.schema.json")
