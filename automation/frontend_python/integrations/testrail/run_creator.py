"""Create TestRail runs — mirrors testrail/runCreator/runCreator.js."""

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
        project_id: str,
        mapping_store: MappingStore,
        run_name: str,
        environment: str,
    ) -> None:
        self._client = client
        self._project_id = project_id
        self._mapping_store = mapping_store
        self._run_name = run_name
        self._environment = environment

    def create_run(self, case_ids: list[int]) -> dict[str, Any]:
        name = self._build_run_name()
        run = self._client.add_run(
            self._project_id,
            {
                "name": name,
                "include_all": False,
                "case_ids": case_ids,
            },
        )
        run_context: dict[str, Any] = {
            "runId": run["id"],
            "runUrl": run.get("url"),
            "runName": name,
            "caseIds": case_ids,
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }
        self._mapping_store.save_run_context(run_context)
        return run_context

    def _build_run_name(self) -> str:
        ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
        return f"{self._run_name} - {self._environment} - {ts}"
