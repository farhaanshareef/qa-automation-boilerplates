"""Reqres auth assertions."""
from __future__ import annotations

from typing import Any

from config.auth_constants import REGISTER_SUCCESS_ID
from utils.assertions.core_assertions import as_object


def assert_register_success(response_body: Any) -> None:
    body = as_object(response_body)
    assert body["id"] == REGISTER_SUCCESS_ID, "register returns id"
    assert isinstance(body["token"], str), "register returns token"
