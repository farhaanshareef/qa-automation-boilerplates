from all_endpoints.users_endpoints import USERS, user_by_id
from config.users_runtime import get_created_user_id, require_created_user_id, set_created_user_id
from utils.users_list_helpers import users_list_query


def users_list_path() -> str:
    return USERS


def user_path(user_id: int | str) -> str:
    return user_by_id(user_id)


__all__ = [
    "get_created_user_id",
    "require_created_user_id",
    "set_created_user_id",
    "user_path",
    "users_list_path",
    "users_list_query",
]
