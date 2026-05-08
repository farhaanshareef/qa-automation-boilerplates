"""TestRail case importer (port of api-js/testrail/importer/caseImporter.cjs).

Walks parsed ``TestCase`` objects, ensures one TestRail section exists per
``module``, then either creates or updates a case per ``case_id``. Persists
the resulting ``case_id → testrail_case_id`` mapping via ``MappingStore``.
"""
from __future__ import annotations

from typing import Any

from .client import TestRailClient
from .mapping_store import MappingStore
from .parser import TestCase

_DEFAULT_TYPE_ID = 6
_TYPE_ID_SECURITY = 8
_TYPE_ID_PERFORMANCE = 9
_PRIORITY_LOW = 1
_PRIORITY_MEDIUM = 2
_PRIORITY_HIGH = 3
_PRIORITY_CRITICAL = 4


class CaseImporter:
    def __init__(
        self,
        *,
        client: TestRailClient,
        project_id: int | str,
        mapping_store: MappingStore,
        custom_qaname_id: int | None = None,
        template_id: int | None = None,
    ) -> None:
        self.client = client
        self.project_id = project_id
        self.mapping_store = mapping_store
        self.custom_qaname_id = custom_qaname_id
        self.template_id = template_id

    def import_cases(self, test_cases: list[TestCase]) -> dict[str, int]:
        sections = self._ensure_sections(test_cases)
        existing_cases = self.client.get_cases(self.project_id)
        mapping = self.mapping_store.load_mapping()

        for case in test_cases:
            section = sections[case.module]
            section_id = section["id"]
            existing = self._find_existing_case(existing_cases, case, section_id)
            payload = self._to_payload(case)

            if existing:
                updated = self.client.update_case(existing["id"], payload)
                mapping[case.case_id] = (
                    updated["id"] if updated and "id" in updated else existing["id"]
                )
            else:
                created = self.client.add_case(section_id, payload)
                mapping[case.case_id] = created["id"]
                existing_cases.append(created)

        self.mapping_store.save_mapping(mapping)
        return mapping

    def _ensure_sections(
        self, test_cases: list[TestCase]
    ) -> dict[str, dict[str, Any]]:
        sections = self.client.get_sections(self.project_id)
        section_by_name: dict[str, dict[str, Any]] = {
            section["name"]: section for section in sections
        }

        # Preserve insertion order, dedupe.
        modules: list[str] = []
        seen: set[str] = set()
        for case in test_cases:
            if case.module not in seen:
                seen.add(case.module)
                modules.append(case.module)

        for module_name in modules:
            if module_name not in section_by_name:
                created = self.client.add_section(self.project_id, module_name)
                section_by_name[module_name] = created
        return section_by_name

    @staticmethod
    def _find_existing_case(
        existing_cases: list[dict[str, Any]], case: TestCase, section_id: int
    ) -> dict[str, Any] | None:
        for existing in existing_cases:
            refs = (existing.get("refs") or "").split(",")
            same_ref = case.case_id in (ref.strip() for ref in refs)
            same_title_section = (
                existing.get("title") == case.title
                and existing.get("section_id") == section_id
            )
            if same_ref or same_title_section:
                return existing
        return None

    def _to_payload(self, case: TestCase) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "title": case.title,
            "refs": case.case_id,
            "type_id": self._type_id_for(case.type),
            "priority_id": self._priority_id_for(case.priority or case.label),
            "custom_preconds": self._build_preconditions(case),
            "custom_steps": "\n".join(case.steps),
            "custom_expected": case.expected_result,
        }
        if self.custom_qaname_id is not None:
            payload["custom_qaname"] = self.custom_qaname_id
        if self.template_id is not None:
            payload["template_id"] = self.template_id
        return payload

    @staticmethod
    def _build_preconditions(case: TestCase) -> str:
        lines: list[str] = []
        if case.actor:
            lines.append(f"Actor: {case.actor}")
        if case.label:
            lines.append(f"Label: {case.label}")
        if case.description:
            lines.append(f"Description: {case.description}")
        return "\n".join(lines)

    @staticmethod
    def _type_id_for(case_type: str) -> int:
        normalised = (case_type or "").lower()
        if "security" in normalised:
            return _TYPE_ID_SECURITY
        if "performance" in normalised:
            return _TYPE_ID_PERFORMANCE
        return _DEFAULT_TYPE_ID

    @staticmethod
    def _priority_id_for(priority: str) -> int:
        normalised = (priority or "").lower()
        if "critical" in normalised:
            return _PRIORITY_CRITICAL
        if "high" in normalised:
            return _PRIORITY_HIGH
        if "low" in normalised:
            return _PRIORITY_LOW
        return _PRIORITY_MEDIUM
