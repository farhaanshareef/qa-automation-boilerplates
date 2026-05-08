"""Reqres.in — auth endpoints (register).

Covers TC-REQRES-020.
Spec: FR-11; documents/input/SPEC-REQRES_API.md §2.3, §3.5.
"""
from __future__ import annotations

from payloads.reqres_payloads import REGISTER_VALID
from utils.assertions import assert_json_content_type, assert_response_time
from utils.reqres import fresh_client, requires_live_reqres
from utils.schema import validate_schema


@requires_live_reqres
def test_tc_reqres_020_register_success() -> None:
    """TC-REQRES-020 — POST /api/register with valid credentials succeeds (FR-11)."""
    r = fresh_client().register(REGISTER_VALID)

    assert r.status_code == 200, (r.status_code, r.text[:500])
    assert_response_time(r)
    assert_json_content_type(r)

    body = r.json()
    validate_schema(body, "reqres_register_success.schema.json")

    assert body["id"] == 4, f"Expected id=4, got {body['id']}"
    assert body["token"], "Token should be non-empty"
