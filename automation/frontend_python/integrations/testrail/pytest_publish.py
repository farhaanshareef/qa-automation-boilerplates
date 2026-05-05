"""Collect pytest results and publish to TestRail (parity with reporters/testrailReporter.js)."""

from __future__ import annotations

import logging
import math
import re
from dataclasses import dataclass, field
from typing import Any

from .client import TestRailClient
from .config import load_testrail_paths, testrail_config_dict, testrail_enabled
from .mapping_store import MappingStore
from .result_publisher import ResultPublisher

logger = logging.getLogger(__name__)

_AUTOMATION_ID = re.compile(r"[A-Z]+-[A-Z]+-\d+")


@dataclass
class _Accumulated:
    nodeid: str
    outcome: str
    duration_s: float
    longrepr: str = ""
    user_properties: list[tuple[str, Any]] = field(default_factory=list)


class PytestTestRailCollector:
    """Tracks last call outcome per automation id (same semantics as JS Map)."""

    def __init__(self) -> None:
        self._by_automation: dict[str, _Accumulated] = {}
        # Playwright matched titles; pytest nodeids are often function names — also scan docstrings.
        self._node_extra_ids: dict[str, list[str]] = {}

    def register_case_ids_for_node(self, nodeid: str, extra_ids: list[str]) -> None:
        merged: list[str] = []
        for aid in _AUTOMATION_ID.findall(nodeid) + extra_ids:
            if aid not in merged:
                merged.append(aid)
        self._node_extra_ids[nodeid] = merged

    def add_report(
        self,
        *,
        nodeid: str,
        when: str,
        outcome: str,
        duration: float,
        longrepr: str,
        user_properties: list[tuple[str, Any]],
    ) -> None:
        if when != "call":
            return
        seen: list[str] = []
        for aid in self._node_extra_ids.get(nodeid, []) + _AUTOMATION_ID.findall(nodeid):
            if aid not in seen:
                seen.append(aid)
        for aid in seen:
            self._by_automation[aid] = _Accumulated(
                nodeid=nodeid,
                outcome=outcome,
                duration_s=duration,
                longrepr=longrepr or "",
                user_properties=user_properties,
            )

    def publish_if_enabled(self) -> None:
        if not testrail_enabled():
            return
        paths = load_testrail_paths()
        cfg = testrail_config_dict(paths)
        if not all([cfg["url"], cfg["username"], cfg["password"], cfg["project_id"]]):
            logger.warning("[TestRail] Integration enabled but TESTRAIL_* env incomplete. Skipping publish.")
            return

        store = MappingStore(paths.mapping_file, paths.run_context_file)
        mapping_raw = store.load_mapping()
        mapping: dict[str, int] = {str(k): int(v) for k, v in mapping_raw.items()}
        run_ctx = store.load_run_context()
        run_id = run_ctx.get("runId")
        if not run_id:
            logger.warning("[TestRail] No runId in runContext.json. Run testrail_create_run first.")
            return

        client = TestRailClient(cfg["url"], cfg["username"], cfg["password"])
        rows: list[dict[str, Any]] = []
        for automation_id, acc in self._by_automation.items():
            case_id = mapping.get(automation_id)
            if not case_id:
                logger.warning("[TestRail] No mapping for %s — skipping.", automation_id)
                continue
            rows.append(
                {
                    "case_id": case_id,
                    "status_id": _status_id(acc.outcome),
                    "comment": _build_comment(automation_id, acc),
                    "elapsed": _elapsed(acc.duration_s),
                }
            )

        if not rows:
            logger.warning("[TestRail] No mapped automation Case IDs in node ids. Nothing to publish.")
            return

        try:
            ResultPublisher(client=client, run_id=int(run_id)).publish(rows)
            logger.info("[TestRail] Published %s result(s) to run %s.", len(rows), run_id)
        except (OSError, RuntimeError, ValueError) as exc:
            logger.warning("[TestRail] Failed to publish: %s", exc)


def _status_id(outcome: str) -> int:
    if outcome == "passed":
        return 1
    if outcome == "skipped":
        return 2
    return 5


def _elapsed(duration_s: float) -> str:
    seconds = max(1.0, math.ceil(float(duration_s or 0.0)))
    return f"{int(seconds)}s"


def _build_comment(automation_id: str, acc: _Accumulated) -> str:
    title = acc.nodeid
    if acc.outcome == "passed":
        parts = [
            "Automated test passed.",
            "",
            f"Automation Case ID: {automation_id}",
            f"Test: {title}",
        ]
        return "\n".join(parts)
    err = acc.longrepr.strip() or "No error details available."
    return "\n".join(
        [
            f"Automated test {acc.outcome}.",
            "",
            f"Automation Case ID: {automation_id}",
            f"Test: {title}",
            "",
            "Error:",
            err,
        ]
    )
