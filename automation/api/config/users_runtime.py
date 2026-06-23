"""Session-scoped id for the Reqres users write chain."""

_created_user_id: str | None = None


def set_created_user_id(user_id: str) -> None:
    global _created_user_id
    _created_user_id = user_id


def get_created_user_id() -> str | None:
    return _created_user_id


def require_created_user_id() -> str:
    if _created_user_id is None:
        raise RuntimeError("created user id is not set — run TC-REQRES-009 first")
    return _created_user_id


def reset_created_user_id() -> None:
    global _created_user_id
    _created_user_id = None
