"""Publish results to a TestRail run — mirrors testrail/resultPublisher/resultPublisher.js."""

from __future__ import annotations

from typing import Any

from .client import TestRailClient


class ResultPublisher:
    def __init__(self, *, client: TestRailClient, run_id: int) -> None:
        self._client = client
        self._run_id = run_id

    def publish(self, results: list[dict[str, Any]]) -> Any:
        if not results:
            return None
        return self._client.add_results_for_cases(self._run_id, results)
