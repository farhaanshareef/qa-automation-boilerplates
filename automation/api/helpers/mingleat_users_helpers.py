from all_endpoints.mingleat_endpoints import MINGLEAT_USERS_V1
from config.mingleat_users_constants import MINGLEAT_FIRST_PAGE, MINGLEAT_PAGE_SIZE_DEFAULT


def mingleat_users_list_query(
    *,
    page: int = MINGLEAT_FIRST_PAGE,
    page_size: int = MINGLEAT_PAGE_SIZE_DEFAULT,
    q: str | None = None,
    role_ids: list[str] | str | None = None,
    statuses: list[str] | str | None = None,
    sort_by: str | None = None,
    sort_order: str | None = None,
) -> dict[str, int | str]:
    query: dict[str, int | str] = {"page": page, "pageSize": page_size}
    if q:
        query["q"] = q
    if role_ids is not None and role_ids != "":
        query["roleIds"] = ",".join(role_ids) if isinstance(role_ids, list) else role_ids
    if statuses is not None and statuses != "":
        query["statuses"] = ",".join(statuses) if isinstance(statuses, list) else statuses
    if sort_by:
        query["sortBy"] = sort_by
    if sort_order:
        query["sortOrder"] = sort_order
    return query


def mingleat_users_list_path() -> str:
    return MINGLEAT_USERS_V1
