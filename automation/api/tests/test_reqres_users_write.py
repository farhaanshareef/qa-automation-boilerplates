"""Reqres.in — user write endpoints (POST, PUT, PATCH, DELETE).

Covers TC-REQRES-009..015.
Spec: FR-04..FR-07; documents/input/SPEC-REQRES_API.md §2.1, §3.3, §3.4, §5.
"""
from __future__ import annotations

import pytest

from payloads.reqres_payloads import (
    CREATE_USER_PAYLOAD,
    PATCH_USER_PAYLOAD,
    UPDATE_USER_PAYLOAD,
    create_user_payload,
)
from utils.assertions import (
    assert_json_content_type,
    assert_request_echoed_in_response,
    assert_response_time,
)
from utils.reqres import fresh_client, requires_live_reqres
from utils.schema import validate_schema


@requires_live_reqres
def test_tc_reqres_009_create_user() -> None:
    """TC-REQRES-009 — POST /api/users creates user and echoes payload (FR-04)."""
    payload = CREATE_USER_PAYLOAD
    r = fresh_client().create_user(payload)

    assert r.status_code == 201, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)
    assert_request_echoed_in_response(payload, r)

    body = r.json()
    validate_schema(body, "reqres_user_create.schema.json")
    assert body["id"], "Server should generate a non-empty id"
    assert body["createdAt"], "Server should generate createdAt timestamp"


@requires_live_reqres
@pytest.mark.parametrize(
    "payload, case_id",
    [
        pytest.param({"name": "", "job": ""}, "10a", id="empty_name_job"),
        pytest.param({}, "10b", id="empty_body"),
        pytest.param({"name": "x" * 1001, "job": "y"}, "10c", id="long_name"),
    ],
)
def test_tc_reqres_010_create_user_boundary(payload: dict[str, str], case_id: str) -> None:
    """TC-REQRES-010 — POST /api/users boundary cases (FR-04, C-01)."""
    r = fresh_client().create_user(payload)

    assert r.status_code == 201, (
        f"Sub-case {case_id}: expected 201, got {r.status_code}: {r.text[:500]}"
    )
    assert_response_time(r)

    body = r.json()
    assert "id" in body, f"Sub-case {case_id}: missing 'id' in response"
    assert "createdAt" in body, f"Sub-case {case_id}: missing 'createdAt' in response"


@requires_live_reqres
def test_tc_reqres_011_put_user() -> None:
    """TC-REQRES-011 — PUT /api/users/2 replaces user (FR-05)."""
    payload = UPDATE_USER_PAYLOAD
    r = fresh_client().update_user(2, payload)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_request_echoed_in_response(payload, r)

    body = r.json()
    validate_schema(body, "reqres_user_update.schema.json")
    assert body["updatedAt"], "Server should generate updatedAt timestamp"


@requires_live_reqres
def test_tc_reqres_012_put_user_empty_body() -> None:
    """TC-REQRES-012 — PUT /api/users/2 with empty body boundary (FR-05, C-01)."""
    r = fresh_client().update_user(2, {})

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    assert "updatedAt" in body, f"Missing 'updatedAt' in response: {body}"


@requires_live_reqres
def test_tc_reqres_013_patch_user() -> None:
    """TC-REQRES-013 — PATCH /api/users/2 partial update (FR-06)."""
    payload = PATCH_USER_PAYLOAD
    r = fresh_client().patch_user(2, payload)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_request_echoed_in_response(payload, r)

    body = r.json()
    validate_schema(body, "reqres_user_update.schema.json")
    assert body["updatedAt"], "Server should generate updatedAt timestamp"


@requires_live_reqres
def test_tc_reqres_014_patch_user_empty_body() -> None:
    """TC-REQRES-014 — PATCH /api/users/2 with empty body boundary (FR-06, C-01)."""
    r = fresh_client().patch_user(2, {})

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)

    body = r.json()
    assert "updatedAt" in body, f"Missing 'updatedAt' in response: {body}"


@requires_live_reqres
def test_tc_reqres_015_delete_user() -> None:
    """TC-REQRES-015 — DELETE /api/users/2 returns 204 (FR-07)."""
    r = fresh_client().delete_user(2)

    assert r.status_code == 204, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert r.text == "" or r.content == b"", f"Expected empty body, got: {r.text[:200]}"
