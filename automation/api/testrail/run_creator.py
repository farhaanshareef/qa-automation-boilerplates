"""Create a fresh TestRail run and persist its context.

Port of api-js/testrail/runCreator/runCreator.cjs.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .client import TestRailClient
from .mapping_store import MappingStore


class RunCreator:
    def __init__(
        self,
        *,
        client: TestRailClient,
        project_id: int | str,
        mapping_store: MappingStore,
        run_name: str,
        environment: str,
    ) -> None:
        self.client = client
        self.project_id = project_id
        self.mapping_store = mapping_store
        self.run_name = run_name
        self.environment = environment

    def create_run(self, case_ids: list[int]) -> dict[str, Any]:
        run_name = self._build_run_name()
        run = self.client.add_run(
            self.project_id,
            {"name": run_name, "include_all": False, "case_ids": case_ids},
        )
        run_context: dict[str, Any] = {
            "runId": run["id"],
            "runUrl": run.get("url", ""),
            "runName": run_name,
            "caseIds": case_ids,
            "createdAt": datetime.now(timezone.utc)
            .isoformat(timespec="seconds")
            .replace("+00:00", "Z"),
        }
        self.mapping_store.save_run_context(run_context)
        return run_context

    def _build_run_name(self) -> str:
        timestamp = (
            datetime.now(timezone.utc)
            .isoformat(timespec="seconds")
            .replace("T", " ")
            .replace("+00:00", "")
        )
        return f"{self.run_name} - {self.environment} - {timestamp}"
