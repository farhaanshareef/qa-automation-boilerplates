"""Reqres auth payloads."""

REGISTER_VALID = {
    "email": "eve.holt@reqres.in",
    "password": "pistol",
}

REGISTER_MISSING_PASSWORD = {
    "email": "eve.holt@reqres.in",
}

REGISTER_UNKNOWN_EMAIL = {
    "email": "unknown.user@example.com",
    "password": "anypass123",
}

LOGIN_VALID = {
    "email": "eve.holt@reqres.in",
    "password": "cityslicka",
}

LOGIN_MISSING_PASSWORD = {
    "email": "peter@klaven",
}
