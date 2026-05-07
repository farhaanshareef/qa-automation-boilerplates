"""Parser for ``testrail/testcases.md`` — the source-of-truth for case import.

The format mirrors the JS branch: a flat list of cases separated by ``---``
horizontal rules. Each case is a small bag of key/value pairs:

```
## Section: Android - Echo Box
TC-ID: TC-MOBILE-001
Title: Echo Box screen opens from landing screen
Preconditions: TheApp.apk is installed and on the landing screen.
Steps:
1. Tap "Echo Box".
Expected:
The Echo Box screen title is visible.

---

## Section: Android - Echo Box
TC-ID: TC-MOBILE-002
...
```

Field names are case-insensitive. Whitespace is normalised. Sections may
appear multiple times — they're grouped by their TC-ID (1 case == 1 entry).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path


_HR = re.compile(r"^[\s]*-{3,}[\s]*$", re.MULTILINE)
_KV = re.compile(r"^([A-Za-z_][\w \-]*)\s*:\s*(.*)$")


@dataclass
class TestCaseDoc:
    section: str
    tc_id: str
    title: str
    preconditions: str = ""
    steps: list[str] = field(default_factory=list)
    expected: str = ""

    def steps_text(self) -> str:
        return "\n".join(self.steps)

    def to_payload(self) -> dict:
        """Build the JSON body for TestRail's ``add_case`` / ``update_case`` calls."""
        body = {
            "title": self.title,
            "custom_preconds": self.preconditions or "",
            "custom_steps": self.steps_text(),
            "custom_expected": self.expected,
        }
        return body


def _trim_block(lines: list[str]) -> str:
    return "\n".join(line.rstrip() for line in lines).strip()


def _parse_block(block: str) -> TestCaseDoc | None:
    if not block.strip():
        return None
    section = ""
    tc_id = ""
    title = ""
    preconditions: list[str] = []
    steps_lines: list[str] = []
    expected_lines: list[str] = []
    current = "preamble"

    for raw_line in block.splitlines():
        line = raw_line.rstrip()
        if not line.strip() and current == "preamble":
            continue
        # Heading-style section: "## Section: Android - Echo Box" or "## Android - Echo Box".
        if line.lstrip().startswith("##"):
            heading = line.lstrip("# ").strip()
            if heading.lower().startswith("section:"):
                heading = heading.split(":", 1)[1].strip()
            section = heading
            continue
        kv_match = _KV.match(line)
        if kv_match:
            key = kv_match.group(1).strip().lower().replace(" ", "_")
            value = kv_match.group(2).strip()
            if key in {"tc-id", "tc_id", "case-id", "case_id"}:
                tc_id = value
                current = "preamble"
                continue
            if key == "section":
                section = value
                continue
            if key == "title":
                title = value
                current = "preamble"
                continue
            if key == "preconditions":
                preconditions = [value] if value else []
                current = "preconditions"
                continue
            if key == "steps":
                if value:
                    steps_lines.append(value)
                current = "steps"
                continue
            if key == "expected":
                if value:
                    expected_lines.append(value)
                current = "expected"
                continue
        # Body lines belong to the most recently opened section.
        if current == "preconditions":
            preconditions.append(line)
        elif current == "steps":
            steps_lines.append(line)
        elif current == "expected":
            expected_lines.append(line)

    if not tc_id or not title:
        return None

    return TestCaseDoc(
        section=section or "Uncategorised",
        tc_id=tc_id,
        title=title,
        preconditions=_trim_block(preconditions),
        steps=[s for s in (line.strip() for line in steps_lines) if s],
        expected=_trim_block(expected_lines),
    )


def parse_file(path: Path) -> list[TestCaseDoc]:
    text = Path(path).read_text(encoding="utf-8")
    blocks = _HR.split(text)
    cases: list[TestCaseDoc] = []
    for block in blocks:
        case = _parse_block(block)
        if case is not None:
            cases.append(case)
    return cases
