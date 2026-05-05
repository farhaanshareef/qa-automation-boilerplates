"""TestRail HTTP client — mirrors testrail/client/testRailClient.js."""

from __future__ import annotations

import time
from typing import Any, cast

import requests
from requests.auth import HTTPBasicAuth


class TestRailClient:
    def __init__(self, url: str, username: str, password: str, *, retries: int = 2) -> None:
        self._retries = retries
        base = (url or "").rstrip("/")
        self._session = requests.Session()
        self._session.auth = HTTPBasicAuth(username, password)
        self._session.headers["Content-Type"] = "application/json"
        self._api_base = f"{base}/index.php?/api/v2"

    def request(self, method: str, endpoint: str, body: dict[str, Any] | None = None) -> Any:
        last_exc: Exception | None = None
        for attempt in range(self._retries + 1):
            try:
                resp = self._session.request(
                    method,
                    f"{self._api_base}{endpoint}",
                    json=body,
                    timeout=60,
                )
                if resp.status_code in (429, 500, 502, 503, 504) and attempt < self._retries:
                    time.sleep(0.5 * (attempt + 1))
                    continue
                if not resp.ok:
                    details = resp.text[:500]
                    raise RuntimeError(f"TestRail API {method} {endpoint} failed: {resp.status_code} {details}")
                if resp.content:
                    return resp.json()
                return {}
            except (requests.RequestException, RuntimeError) as exc:
                last_exc = exc
                if attempt >= self._retries or not self._should_retry(exc):
                    break
                time.sleep(0.5 * (attempt + 1))
        raise RuntimeError(str(last_exc)) from last_exc

    def _should_retry(self, exc: BaseException) -> bool:
        if isinstance(exc, requests.Response):
            return exc.status_code in (429, 500, 502, 503, 504)
        if isinstance(exc, RuntimeError) and "429" in str(exc):
            return True
        if isinstance(exc, requests.RequestException):
            return True
        return False

    def get_projects(self) -> list[dict[str, Any]]:
        data = self.request("GET", "/get_projects")
        if isinstance(data, list):
            return cast(list[dict[str, Any]], data)
        projects = data.get("projects") if isinstance(data, dict) else None
        return cast(list[dict[str, Any]], projects or [])

    def get_sections(self, project_id: str) -> list[dict[str, Any]]:
        data = self.request("GET", f"/get_sections/{project_id}")
        if isinstance(data, list):
            return cast(list[dict[str, Any]], data)
        sections = data.get("sections") if isinstance(data, dict) else None
        return cast(list[dict[str, Any]], sections or [])

    def add_section(self, project_id: str, name: str) -> dict[str, Any]:
        return cast(dict[str, Any], self.request("POST", f"/add_section/{project_id}", {"name": name}))

    def get_cases(self, project_id: str) -> list[dict[str, Any]]:
        data = self.request("GET", f"/get_cases/{project_id}")
        if isinstance(data, list):
            return cast(list[dict[str, Any]], data)
        cases = data.get("cases") if isinstance(data, dict) else None
        return cast(list[dict[str, Any]], cases or [])

    def add_case(self, section_id: int, payload: dict[str, Any]) -> dict[str, Any]:
        return cast(dict[str, Any], self.request("POST", f"/add_case/{section_id}", payload))

    def update_case(self, case_id: int, payload: dict[str, Any]) -> dict[str, Any]:
        return cast(dict[str, Any], self.request("POST", f"/update_case/{case_id}", payload))

    def add_run(self, project_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        return cast(dict[str, Any], self.request("POST", f"/add_run/{project_id}", payload))

    def add_results_for_cases(self, run_id: int, results: list[dict[str, Any]]) -> Any:
        return self.request("POST", f"/add_results_for_cases/{run_id}", {"results": results})
