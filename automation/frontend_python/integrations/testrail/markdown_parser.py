"""Markdown test case parser — mirrors testrail/mdParser/markdownTestCaseParser.js."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path


@dataclass
class ParsedTestCase:
    case_id: str
    title: str
    description: str
    module: str
    actor: str
    label: str
    type: str
    priority: str
    steps: list[str]
    expected_result: str


class MarkdownTestCaseParser:
    def parse_file(self, file_path: Path) -> list[ParsedTestCase]:
        content = file_path.read_text(encoding="utf-8")
        return self.parse(content)

    def parse(self, content: str) -> list[ParsedTestCase]:
        blocks = [b.strip() for b in re.split(r"^---$", content, flags=re.MULTILINE)]
        out: list[ParsedTestCase] = []
        for block in blocks:
            if "## Test Case ID:" not in block:
                continue
            out.append(self._parse_block(block))
        return out

    def _parse_block(self, block: str) -> ParsedTestCase:
        tc = ParsedTestCase(
            case_id=self._extract_single_line(block, "Test Case ID"),
            title=self._extract_single_line(block, "Title"),
            description=self._extract_single_line(block, "Description"),
            module=self._extract_single_line(block, "Module"),
            actor=self._extract_single_line(block, "Actor"),
            label=self._extract_single_line(block, "Label"),
            type=self._extract_single_line(block, "Type"),
            priority=self._extract_single_line(block, "Priority"),
            steps=self._extract_list_field(block, "Steps"),
            expected_result=self._extract_text_field(block, "Expected Result"),
        )
        if not tc.description:
            tc = ParsedTestCase(
                case_id=tc.case_id,
                title=tc.title,
                description=tc.title,
                module=tc.module,
                actor=tc.actor,
                label=tc.label,
                type=tc.type,
                priority=tc.priority,
                steps=tc.steps,
                expected_result=tc.expected_result,
            )
        return tc

    def _extract_single_line(self, block: str, field_name: str) -> str:
        pattern = re.compile(rf"(?:^|\n)(?:##\s*)?{re.escape(field_name)}:\s*(.+)", re.I)
        m = pattern.search(block)
        return m.group(1).strip() if m else ""

    def _extract_list_field(self, block: str, field_name: str) -> list[str]:
        field_text = self._extract_section(block, field_name)
        if not field_text:
            return []
        lines: list[str] = []
        for line in field_text.split("\n"):
            cleaned = re.sub(r"^\d+\.\s*", "", line)
            cleaned = re.sub(r"^-\s*", "", cleaned).strip()
            if cleaned:
                lines.append(cleaned)
        return lines

    def _extract_text_field(self, block: str, field_name: str) -> str:
        return self._extract_section(block, field_name).strip()

    def _extract_section(self, block: str, field_name: str) -> str:
        pattern = re.compile(
            rf"{re.escape(field_name)}:\s*\n([\s\S]*?)(?=\n[A-Za-z ]+:|$)",
            re.I,
        )
        m = pattern.search(block)
        return m.group(1).strip() if m else ""
