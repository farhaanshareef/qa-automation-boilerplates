"""TestRail v2 REST client — minimal, requests-based, no third-party SDK."""

from __future__ import annotations

import json
from typing import Any
from urllib.parse import urljoin

import requests
from requests.auth import HTTPBasicAuth


class TestRailClient:
    """Thin wrapper for the TestRail v2 API.

    Methods exposed match the JS branch one-for-one to keep the integration
    contract identical:

      * ``get_sections(project_id)``
      * ``add_section(project_id, payload)``
      * ``get_cases(project_id, section_id)``
      * ``add_case(section_id, payload)``
      * ``update_case(case_id, payload)``
      * ``add_run(project_id, payload)``
      * ``add_results_for_cases(run_id, payload)``
    """

    def __init__(self, url: str, username: str, password: str, timeout_s: int = 30) -> None:
        if not url:
            raise ValueError("TestRail URL is required")
        self.base_url = url.rstrip("/")
        self.session = requests.Session()
        self.session.auth = HTTPBasicAuth(username, password)
        self.session.headers.update(
            {"Content-Type": "application/json", "Accept": "application/json"}
        )
        self.timeout_s = timeout_s

    # ---- internal -----------------------------------------------------

    def _api_url(self, endpoint: str) -> str:
        return urljoin(self.base_url + "/", f"index.php?/api/v2/{endpoint.lstrip('/')}")

    def _request(self, method: str, endpoint: str, **kwargs: Any) -> Any:
        resp = self.session.request(
            method, self._api_url(endpoint), timeout=self.timeout_s, **kwargs
        )
        if resp.status_code >= 400:
            body = resp.text
            try:
                body = json.dumps(resp.json(), indent=2)
            except Exception:  # noqa: BLE001
                pass
            raise RuntimeError(
                f"TestRail {method} {endpoint} -> {resp.status_code}\n{body}"
            )
        if not resp.text:
            return None
        return resp.json()

    def _get_paginated(self, endpoint: str, item_key: str) -> list[dict]:
        """Walk TestRail's v2 pagination envelope."""
        url = endpoint
        items: list[dict] = []
        while url:
            data = self._request("GET", url)
            if isinstance(data, list):
                # Older endpoints returned a flat list.
                return data
            items.extend(data.get(item_key, []) or [])
            next_link = (data.get("_links") or {}).get("next")
            if not next_link:
                return items
            # ``next`` is a relative URL like ``/api/v2/get_sections/1?offset=250``.
            url = next_link.split("/api/v2/", 1)[-1]
        return items

    # ---- sections -----------------------------------------------------

    def get_sections(self, project_id: str | int) -> list[dict]:
        return self._get_paginated(f"get_sections/{project_id}", "sections")

    def add_section(self, project_id: str | int, payload: dict) -> dict:
        return self._request("POST", f"add_section/{project_id}", json=payload)

    # ---- cases --------------------------------------------------------

    def get_cases(self, project_id: str | int, section_id: int | None = None) -> list[dict]:
        endpoint = f"get_cases/{project_id}"
        if section_id is not None:
            endpoint += f"&section_id={section_id}"
        return self._get_paginated(endpoint, "cases")

    def add_case(self, section_id: int, payload: dict) -> dict:
        return self._request("POST", f"add_case/{section_id}", json=payload)

    def update_case(self, case_id: int, payload: dict) -> dict:
        return self._request("POST", f"update_case/{case_id}", json=payload)

    # ---- runs / results ----------------------------------------------

    def add_run(self, project_id: str | int, payload: dict) -> dict:
        return self._request("POST", f"add_run/{project_id}", json=payload)

    def add_results_for_cases(self, run_id: int, payload: dict) -> Any:
        return self._request("POST", f"add_results_for_cases/{run_id}", json=payload)
