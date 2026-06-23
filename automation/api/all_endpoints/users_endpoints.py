USERS = "/api/users"


def user_by_id(user_id: int | str) -> str:
    return f"{USERS}/{user_id}"
