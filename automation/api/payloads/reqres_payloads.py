"""Payload factories for the reqres.in API surface.

Static constants for documented examples; Faker-driven defaults for smoke /
parameterized / boundary runs.
"""
from __future__ import annotations

from faker import Faker

__all__ = [
    "CREATE_USER_PAYLOAD",
    "UPDATE_USER_PAYLOAD",
    "PATCH_USER_PAYLOAD",
    "LOGIN_VALID",
    "LOGIN_MISSING_PASSWORD",
    "REGISTER_VALID",
    "REGISTER_MISSING_PASSWORD",
    "REGISTER_UNKNOWN_EMAIL",
    "create_user_payload",
    "update_user_payload",
]

_faker = Faker()

CREATE_USER_PAYLOAD: dict[str, str] = {"name": "morpheus", "job": "leader"}
UPDATE_USER_PAYLOAD: dict[str, str] = {"name": "morpheus", "job": "zion resident"}
PATCH_USER_PAYLOAD: dict[str, str] = {"job": "zion resident"}

LOGIN_VALID: dict[str, str] = {"email": "eve.holt@reqres.in", "password": "cityslicka"}
LOGIN_MISSING_PASSWORD: dict[str, str] = {"email": "peter@klaven"}

REGISTER_VALID: dict[str, str] = {"email": "eve.holt@reqres.in", "password": "pistol"}
REGISTER_MISSING_PASSWORD: dict[str, str] = {"email": "eve.holt@reqres.in"}
REGISTER_UNKNOWN_EMAIL: dict[str, str] = {"email": "unknown.user@example.com", "password": "anypass123"}


def create_user_payload(
    *, name: str | None = None, job: str | None = None
) -> dict[str, str]:
    """Build a user-creation payload with optional overrides."""
    return {
        "name": name or _faker.first_name(),
        "job": job or _faker.job(),
    }


def update_user_payload(
    *, name: str | None = None, job: str | None = None
) -> dict[str, str]:
    """Build a user-update payload with optional overrides."""
    return {
        "name": name or _faker.first_name(),
        "job": job or _faker.job(),
    }
