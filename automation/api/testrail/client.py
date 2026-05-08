"""TestRail v2 HTTP client (Python port of api-js/testrail/client/testRailClient.cjs).

Uses ``requests`` with HTTP basic auth (TestRail expects username + API key).
Bounded retries on 5xx and 429.
"""
from __future__ import annotations

import logging
import time
from typing import Any

import requests

logger = logging.getLogger(__name__)

DEFAULT_RETRIES = 2
DEFAULT_BACKOFF_MS = 500


class TestRailClient:
    """Thin wrapper around TestRail's v2 REST API."""

    def __init__(
        self,
        *,
        url: str,
        username: str,
        password: str,
        retries: int = DEFAULT_RETRIES,
        timeout: float = 30.0,
        session: requests.Session | None = None,
    ) -> None:
        self.url = self._normalise_url(url)
        self.api_base = f"{self.url}/index.php?/api/v2"
        self.auth = (username, password)
        self.retries = retries
        self.timeout = timeout
        self.session = session or requests.Session()

    @staticmethod
    def _normalise_url(url: str) -> str:
        return (url or "").rstrip("/")

    def _request(self, method: str, endpoint: str, body: Any | None = None) -> Any:
        last_error: Exception | None = None
        for attempt in range(self.retries + 1):
            try:
                response = self.session.request(
                    method=method.upper(),
                    url=f"{self.api_base}{endpoint}",
                    auth=self.auth,
                    json=body if body is not None else None,
                    headers={"Content-Type": "application/json"},
                    timeout=self.timeout,
                )
                if response.status_code >= 400:
                    raise _HTTPError(
                        method=method,
                        endpoint=endpoint,
                        status=response.status_code,
                        text=response.text,
                    )
                if not response.text:
                    return None
                return response.json()
            except (_HTTPError, requests.RequestException) as exc:
                last_error = exc
                if attempt == self.retries or not self._should_retry(exc):
                    break
                time.sleep((DEFAULT_BACKOFF_MS / 1000.0) * (attempt + 1))

        raise _wrap_error(method, endpoint, last_error)

    @staticmethod
    def _should_retry(error: Exception) -> bool:
        if isinstance(error, _HTTPError):
            status = error.status
            return status >= 500 or status == 429
        return True

    def get_projects(self) -> list[dict[str, Any]]:
        data = self._request("GET", "/get_projects")
        if isinstance(data, list):
            return data
        return data.get("projects", []) if isinstance(data, dict) else []

    def get_project_by_name(self, project_name: str) -> dict[str, Any] | None:
        for project in self.get_projects():
            if project.get("name", "").lower() == project_name.lower():
                return project
        return None

    def get_sections(self, project_id: int | str) -> list[dict[str, Any]]:
        data = self._request("GET", f"/get_sections/{project_id}")
        if isinstance(data, list):
            return data
        return data.get("sections", []) if isinstance(data, dict) else []

    def add_section(self, project_id: int | str, name: str) -> dict[str, Any]:
        return self._request("POST", f"/add_section/{project_id}", {"name": name})

    def get_cases(self, project_id: int | str) -> list[dict[str, Any]]:
        data = self._request("GET", f"/get_cases/{project_id}")
        if isinstance(data, list):
            return data
        return data.get("cases", []) if isinstance(data, dict) else []

    def add_case(self, section_id: int | str, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", f"/add_case/{section_id}", payload)

    def update_case(self, case_id: int | str, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", f"/update_case/{case_id}", payload)

    def delete_case(self, case_id: int | str) -> Any:
        return self._request("POST", f"/delete_case/{case_id}")

    def add_run(self, project_id: int | str, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", f"/add_run/{project_id}", payload)

    def add_results_for_cases(
        self, run_id: int | str, results: list[dict[str, Any]]
    ) -> Any:
        return self._request(
            "POST", f"/add_results_for_cases/{run_id}", {"results": results}
        )


class _HTTPError(RuntimeError):
    def __init__(self, *, method: str, endpoint: str, status: int, text: str) -> None:
        super().__init__(
            f"TestRail API {method} {endpoint} failed: {status} {text[:500]}"
        )
        self.method = method
        self.endpoint = endpoint
        self.status = status
        self.text = text


def _wrap_error(method: str, endpoint: str, error: Exception | None) -> RuntimeError:
    if isinstance(error, _HTTPError):
        return error
    if error is None:
        return RuntimeError(f"TestRail API {method} {endpoint} failed: unknown error")
    return RuntimeError(
        f"TestRail API {method} {endpoint} failed: {error.__class__.__name__}: {error}"
    )
