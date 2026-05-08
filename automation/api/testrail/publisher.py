"""Thin wrapper around ``add_results_for_cases`` (mirror of resultPublisher.cjs)."""
from __future__ import annotations

from typing import Any

from .client import TestRailClient


class ResultPublisher:
    def __init__(self, *, client: TestRailClient, run_id: int | str) -> None:
        self.client = client
        self.run_id = run_id

    def publish(self, results: list[dict[str, Any]]) -> Any:
        if not results:
            return None
        return self.client.add_results_for_cases(self.run_id, results)
