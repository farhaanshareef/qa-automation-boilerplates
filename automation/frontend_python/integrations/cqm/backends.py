"""Pluggable CQM database backend (replace Node @test/integrations)."""

from __future__ import annotations

import importlib
import logging
import os
import subprocess
from typing import Any, Protocol, runtime_checkable

logger = logging.getLogger(__name__)


@runtime_checkable
class CqmBackend(Protocol):
    """Implement in your private package and set CQM_BACKEND_MODULE."""

    def connect(self) -> Any:
        """Return an opaque connection handle."""

    def get_component_id_by_key(self, db: Any, component_key: str) -> int:
        ...

    def insert_automation_run(
        self,
        db: Any,
        *,
        component_id: int,
        commit_id: str,
        total_cases: int,
        passed: int,
        failed: int,
        skipped: int,
        execution_start: str,
        execution_end: str,
        recorded_at: str,
    ) -> int:
        """Returns automation_run id."""

    def insert_test_execution_records(
        self,
        db: Any,
        results: list[dict[str, Any]],
        automation_run_id: int,
    ) -> None:
        ...

    def close(self, db: Any) -> None:
        ...


def _git_commit_short() -> str:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "HEAD"],
            cwd=os.getcwd(),
            stderr=subprocess.DEVNULL,
            timeout=5,
        )
        return out.decode().strip()[:40]
    except (OSError, subprocess.SubprocessError):
        return "unknown"


def load_backend() -> CqmBackend | None:
    """CQM_USE_STUB=1 → in-memory logger; else CQM_BACKEND_MODULE=dotted.path:ClassName."""
    use_stub = (os.environ.get("CQM_USE_STUB") or "").strip().lower() in ("1", "true", "yes")
    if use_stub:
        return _StubBackend()

    spec = (os.environ.get("CQM_BACKEND_MODULE") or "").strip()
    if not spec:
        return None

    if ":" in spec:
        mod_name, _, cls_name = spec.partition(":")
    else:
        mod_name, cls_name = spec, "CqmBackend"

    module = importlib.import_module(mod_name)
    cls = getattr(module, cls_name)
    return cls()  # type: ignore[no-any-return]


class _StubBackend:
    """Logs payloads only — for local verification without AWS/SSH."""

    def connect(self) -> str:
        logger.info("[CQM stub] connect()")
        return "stub"

    def get_component_id_by_key(self, db: Any, component_key: str) -> int:  # noqa: ARG002
        return 0

    def insert_automation_run(
        self,
        db: Any,  # noqa: ARG002
        *,
        component_id: int,
        commit_id: str,
        total_cases: int,
        passed: int,
        failed: int,
        skipped: int,
        execution_start: str,
        execution_end: str,
        recorded_at: str,
    ) -> int:
        logger.info(
            "[CQM stub] automation_run component=%s commit=%s passed=%s failed=%s skipped=%s total=%s window=%s..%s recorded=%s",
            component_id,
            commit_id,
            passed,
            failed,
            skipped,
            total_cases,
            execution_start,
            execution_end,
            recorded_at,
        )
        return 1

    def insert_test_execution_records(
        self,
        db: Any,  # noqa: ARG002
        results: list[dict[str, Any]],
        automation_run_id: int,
    ) -> None:
        logger.info("[CQM stub] %s test rows for automation_run_id=%s", len(results), automation_run_id)

    def close(self, db: Any) -> None:  # noqa: ARG002
        logger.info("[CQM stub] close()")
