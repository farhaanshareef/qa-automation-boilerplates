"""HTTP client for the reqres.in API.

One class, one method per endpoint. Tests call ``client.method(...)`` — never
``requests.get(...)`` inline.
"""
from __future__ import annotations

import requests

from settings import reqres_api_key, reqres_base_url, request_timeout_s


class ReqresClient:
    """Thin wrapper around reqres.in endpoints."""

    USERS_PATH = "/api/users"
    UNKNOWN_PATH = "/api/unknown"
    REGISTER_PATH = "/api/register"
    LOGIN_PATH = "/api/login"

    def __init__(
        self,
        base_url: str | None = None,
        api_key: str | None = None,
        session: requests.Session | None = None,
    ) -> None:
        self.base_url = (base_url or reqres_base_url()).rstrip("/")
        self.api_key = api_key if api_key is not None else reqres_api_key()
        self.session = session or requests.Session()

    def _headers(
        self, *, json_body: bool = False, include_api_key: bool = True
    ) -> dict[str, str]:
        h: dict[str, str] = {"Accept": "application/json"}
        if json_body:
            h["Content-Type"] = "application/json"
        if include_api_key and self.api_key:
            h["x-api-key"] = self.api_key
        return h

    def _timeout(self) -> float:
        return request_timeout_s()

    # --- Users ---

    def list_users(self, *, page: int | None = None, delay: int | None = None) -> requests.Response:
        params: dict[str, int] = {}
        if page is not None:
            params["page"] = page
        if delay is not None:
            params["delay"] = delay
        return self.session.get(
            f"{self.base_url}{self.USERS_PATH}",
            headers=self._headers(),
            params=params,
            timeout=self._timeout(),
        )

    def get_user(self, user_id: int | str) -> requests.Response:
        return self.session.get(
            f"{self.base_url}{self.USERS_PATH}/{user_id}",
            headers=self._headers(),
            timeout=self._timeout(),
        )

    def create_user(self, payload: dict[str, str]) -> requests.Response:
        return self.session.post(
            f"{self.base_url}{self.USERS_PATH}",
            json=payload,
            headers=self._headers(json_body=True),
            timeout=self._timeout(),
        )

    def update_user(self, user_id: int | str, payload: dict[str, str]) -> requests.Response:
        return self.session.put(
            f"{self.base_url}{self.USERS_PATH}/{user_id}",
            json=payload,
            headers=self._headers(json_body=True),
            timeout=self._timeout(),
        )

    def patch_user(self, user_id: int | str, payload: dict[str, str]) -> requests.Response:
        return self.session.patch(
            f"{self.base_url}{self.USERS_PATH}/{user_id}",
            json=payload,
            headers=self._headers(json_body=True),
            timeout=self._timeout(),
        )

    def delete_user(self, user_id: int | str) -> requests.Response:
        return self.session.delete(
            f"{self.base_url}{self.USERS_PATH}/{user_id}",
            headers=self._headers(),
            timeout=self._timeout(),
        )

    # --- Resources (unknown) ---

    def list_resources(self) -> requests.Response:
        return self.session.get(
            f"{self.base_url}{self.UNKNOWN_PATH}",
            headers=self._headers(),
            timeout=self._timeout(),
        )

    def get_resource(self, resource_id: int | str) -> requests.Response:
        return self.session.get(
            f"{self.base_url}{self.UNKNOWN_PATH}/{resource_id}",
            headers=self._headers(),
            timeout=self._timeout(),
        )

    # --- Auth ---

    def register(self, payload: dict[str, str]) -> requests.Response:
        return self.session.post(
            f"{self.base_url}{self.REGISTER_PATH}",
            json=payload,
            headers=self._headers(json_body=True),
            timeout=self._timeout(),
        )

    def login(self, payload: dict[str, str]) -> requests.Response:
        return self.session.post(
            f"{self.base_url}{self.LOGIN_PATH}",
            json=payload,
            headers=self._headers(json_body=True),
            timeout=self._timeout(),
        )
