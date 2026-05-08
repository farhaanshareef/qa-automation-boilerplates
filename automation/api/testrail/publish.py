"""High-level orchestration: in-memory test result records → TestRail.

Port of api-js/testrail/publishRecords.cjs.

Records are tool-agnostic dicts with at least:

* ``full_title`` (or ``title``) — used to extract the TC-ID via ``AUTOMATION_ID_PATTERN``
* ``status``                    — ``passed`` / ``failed`` / ``skipped`` / ``rate_limited``
* ``duration_ms`` (optional)    — converted to ``Ns`` for TestRail's ``elapsed`` field
* ``error_message`` (optional)
* ``file_path`` (optional)
"""
from __future__ import annotations

import logging
import math
import os
import re
from dataclasses import dataclass, field
from typing import Any, Iterable

from .client import TestRailClient
from .config import load_testrail_config
from .mapping_store import MappingStore
from .publisher import ResultPublisher

logger = logging.getLogger(__name__)

# Match TestRail-style automation ids embedded in pytest test names, e.g.
# `TC-REQRES-001`, `TC-API-042`. Same regex as the JS reference.
AUTOMATION_ID_PATTERN = re.compile(r"[A-Z]+-[A-Z]+-\d+")

TESTRAIL_STATUS_PASSED = 1
TESTRAIL_STATUS_FAILED = 5

_PASSED_STATES = frozenset({"passed", "pass"})
# TestRail's status_id 3 ("Untested") is rejected by add_results_for_cases.
# Skipped tests must NOT be posted at all — they remain "Untested" naturally.
_SKIPPED_STATES = frozenset({"skipped", "pending", "skip"})


def extract_automation_ids(title: str) -> list[str]:
    return AUTOMATION_ID_PATTERN.findall(title or "")


def is_skipped_status(status: str) -> bool:
    return status in _SKIPPED_STATES


def status_id_for(status: str) -> int:
    if status in _PASSED_STATES:
        return TESTRAIL_STATUS_PASSED
    # `rate_limited` and any unknown failure → still Failed for TestRail.
    return TESTRAIL_STATUS_FAILED


def elapsed_for(duration_ms: float | int | None) -> str:
    seconds = max(1, math.ceil((duration_ms or 0) / 1000.0))
    return f"{seconds}s"


def build_comment(record: dict[str, Any], automation_id: str) -> str:
    status = record.get("status", "")
    lines: list[str] = []
    if status in _PASSED_STATES:
        lines.append("Automated test passed.")
    elif status == "rate_limited":
        lines.append(
            "Automated test failed: upstream rate/quota limit (e.g. HTTP 429). "
            "Fix API key / plan or wait for quota reset."
        )
    else:
        lines.append("Automated test failed.")

    lines.append("")
    lines.append(f"Automation Case ID: {automation_id}")
    lines.append(f"Test: {record.get('full_title') or record.get('title') or ''}")

    file_path = record.get("file_path")
    if file_path:
        lines.append(f"File: {file_path}")

    error_message = record.get("error_message")
    if error_message and status not in _PASSED_STATES:
        lines.append("")
        lines.append("Error:")
        lines.append(error_message)

    return "\n".join(lines)


@dataclass
class PublishOutcome:
    """Result of ``publish_records_to_testrail``."""

    published: int = 0
    run_id: int | None = None
    skipped_reason: str | None = None
    rejected_examples: list[str] = field(default_factory=list)


def to_testrail_result(
    record: dict[str, Any],
    automation_id: str,
    testrail_case_id: int | None,
    *,
    custom_executionername_id: int | None = None,
) -> dict[str, Any] | None:
    if not testrail_case_id:
        logger.warning(
            "[TestRail] No mapping found for automation Case ID %s. Skipping result.",
            automation_id,
        )
        return None

    result: dict[str, Any] = {
        "case_id": testrail_case_id,
        "status_id": status_id_for(record.get("status", "")),
        "comment": build_comment(record, automation_id),
        "elapsed": elapsed_for(record.get("duration_ms", 0)),
    }
    if custom_executionername_id is not None:
        result["custom_executionername"] = custom_executionername_id
    return result


def should_publish_from_env() -> bool:
    from .config import as_bool

    return as_bool(os.environ.get("TESTRAIL_INTEGRATION")) or as_bool(
        os.environ.get("PYTEST_TESTRAIL_PUBLISH")
    )


def publish_records_to_testrail(records: Iterable[dict[str, Any]]) -> PublishOutcome:
    """Post a batch of pytest result records to the run in ``runContext.json``."""
    config = load_testrail_config()
    missing = config.missing_required()
    if missing:
        return PublishOutcome(
            skipped_reason=f"missing TestRail config: {', '.join(missing)}"
        )

    records_list = list(records)
    if not records_list:
        return PublishOutcome(skipped_reason="no test result rows to publish")

    executed = [r for r in records_list if not is_skipped_status(r.get("status", ""))]
    skipped_count = len(records_list) - len(executed)
    if skipped_count:
        logger.info(
            "[TestRail] Filtered %d skipped record(s) — TestRail rejects status_id 3 (Untested); "
            "those cases will remain Untested in the run.",
            skipped_count,
        )

    if not executed:
        return PublishOutcome(
            skipped_reason="all records were skipped — nothing to post (cases stay Untested)"
        )

    mapping_store = MappingStore(config.mapping_file, config.run_context_file)
    mapping = mapping_store.load_mapping()
    run_context = mapping_store.load_run_context()

    results_by_case: dict[str, dict[str, Any]] = {}
    for record in executed:
        title = record.get("full_title") or record.get("title") or ""
        for automation_id in extract_automation_ids(title):
            result = to_testrail_result(
                record,
                automation_id,
                mapping.get(automation_id),
                custom_executionername_id=config.custom_executionername_id,
            )
            if result is not None:
                results_by_case[automation_id] = result

    if not results_by_case:
        return PublishOutcome(
            skipped_reason=(
                "no mapped TC-* ids in titles "
                "(check pytest test names vs caseMapping.json)"
            )
        )

    run_id = run_context.get("runId")
    if not run_id:
        return PublishOutcome(skipped_reason="no run id in runContext.json")

    client = TestRailClient(
        url=config.url,
        username=config.username,
        password=config.password,
    )
    publisher = ResultPublisher(client=client, run_id=run_id)
    payload = list(results_by_case.values())
    api_response = publisher.publish(payload)
    rejected = _collect_rejected_rows(api_response)

    outcome = PublishOutcome(published=len(payload), run_id=run_id)
    if rejected:
        # Mirror the JS reference: raise so the caller can surface the failure.
        sample = "; ".join(
            f"{row.get('case_id', '?')}: {row.get('error', '?')}" for row in rejected[:3]
        )
        raise RuntimeError(
            f"TestRail add_results_for_cases rejected {len(rejected)}/{len(payload)} "
            f"row(s). Examples: {sample}"
        )
    return outcome


def _collect_rejected_rows(api_response: Any) -> list[dict[str, Any]]:
    if api_response is None:
        return []
    rows = (
        api_response
        if isinstance(api_response, list)
        else api_response.get("results")
        if isinstance(api_response, dict)
        else None
    )
    if not isinstance(rows, list):
        return []
    return [
        row
        for row in rows
        if isinstance(row, dict) and isinstance(row.get("error"), str) and row["error"]
    ]
