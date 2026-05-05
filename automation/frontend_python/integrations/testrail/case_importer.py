"""Import / update TestRail cases from markdown — mirrors testrail/importer/caseImporter.js."""

from __future__ import annotations

from typing import Any

from .client import TestRailClient
from .mapping_store import MappingStore
from .markdown_parser import ParsedTestCase


class CaseImporter:
    def __init__(
        self,
        *,
        client: TestRailClient,
        project_id: str,
        mapping_store: MappingStore,
    ) -> None:
        self._client = client
        self._project_id = project_id
        self._mapping_store = mapping_store

    def import_cases(self, test_cases: list[ParsedTestCase]) -> dict[str, int]:
        sections = self._ensure_sections(test_cases)
        existing_cases = self._client.get_cases(self._project_id)
        mapping = self._mapping_store.load_mapping()

        for tc in test_cases:
            section = sections[tc.module]
            section_id = int(section["id"])
            existing = self._find_existing_case(existing_cases, tc, section_id)
            payload = self._to_payload(tc)

            if existing:
                case_id = int(existing["id"])
                updated = self._client.update_case(case_id, payload)
                mapping[tc.case_id] = int(updated.get("id", case_id))
            else:
                created = self._client.add_case(section_id, payload)
                new_id = int(created["id"])
                mapping[tc.case_id] = new_id
                existing_cases.append(created)

        self._mapping_store.save_mapping(mapping)
        return mapping

    def _ensure_sections(self, test_cases: list[ParsedTestCase]) -> dict[str, dict[str, Any]]:
        sections = self._client.get_sections(self._project_id)
        by_name: dict[str, dict[str, Any]] = {s["name"]: s for s in sections}
        modules = {tc.module for tc in test_cases if tc.module}
        for name in modules:
            if name not in by_name:
                created = self._client.add_section(self._project_id, name)
                by_name[name] = created
        return by_name

    def _find_existing_case(
        self,
        existing_cases: list[dict[str, Any]],
        test_case: ParsedTestCase,
        section_id: int,
    ) -> dict[str, Any] | None:
        for ec in existing_cases:
            refs_raw = (ec.get("refs") or "") if isinstance(ec.get("refs"), str) else ""
            refs = [r.strip() for r in refs_raw.split(",") if r.strip()]
            same_ref = test_case.case_id in refs
            same_title = ec.get("title") == test_case.title and int(ec.get("section_id", 0)) == section_id
            if same_ref or same_title:
                return ec
        return None

    def _to_payload(self, test_case: ParsedTestCase) -> dict[str, Any]:
        return {
            "title": test_case.title,
            "refs": test_case.case_id,
            "type_id": self._type_id_for(test_case.type),
            "priority_id": self._priority_id_for(test_case.priority or test_case.label),
            "custom_preconds": self._build_preconditions(test_case),
            "custom_steps": "\n".join(test_case.steps),
            "custom_expected": test_case.expected_result,
        }

    def _build_preconditions(self, test_case: ParsedTestCase) -> str:
        lines: list[str] = []
        if test_case.actor:
            lines.append(f"Actor: {test_case.actor}")
        if test_case.label:
            lines.append(f"Label: {test_case.label}")
        if test_case.description:
            lines.append(f"Description: {test_case.description}")
        return "\n".join(lines)

    def _type_id_for(self, type_name: str) -> int:
        t = (type_name or "").lower()
        if "security" in t:
            return 8
        if "performance" in t:
            return 9
        return 6

    def _priority_id_for(self, priority: str) -> int:
        p = (priority or "").lower()
        if "critical" in p:
            return 4
        if "high" in p:
            return 3
        if "low" in p:
            return 1
        return 2
