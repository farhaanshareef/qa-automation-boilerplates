"""Reqres.in — user write endpoints (POST, PUT, DELETE).

Covers TC-REQRES-009, TC-REQRES-011, TC-REQRES-015.
Spec: FR-04..FR-07; documents/input/SPEC-REQRES_API.md §2.1, §3.3, §3.4, §5.
"""
from __future__ import annotations

from payloads.reqres_payloads import CREATE_USER_PAYLOAD, UPDATE_USER_PAYLOAD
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
def test_tc_reqres_015_delete_user() -> None:
    """TC-REQRES-015 — DELETE /api/users/2 returns 204 (FR-07)."""
    r = fresh_client().delete_user(2)

    assert r.status_code == 204, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert r.text == "" or r.content == b"", f"Expected empty body, got: {r.text[:200]}"
