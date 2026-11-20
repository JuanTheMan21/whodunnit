#!/usr/bin/env python3
"""PreToolUse guard: a frozen spec cannot be edited casually.

docs/SPEC.md carries a machine-readable status line near the top:

    **Status:** DRAFT
    **Status:** FROZEN v1.0 - 2026-08-15

While it reads DRAFT, edits pass through. Once it reads FROZEN, edits are
blocked and the only way through is /amend-spec, which forces a DECISION_LOG.md
entry and a version bump first.

/amend-spec sets CLAUDE_SPEC_AMEND=1 for the duration of the sanctioned edit.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

SPEC_NAME = "SPEC.md"
STATUS = re.compile(r"^\s*\*{0,2}Status:?\*{0,2}\s*:?\s*(.+)$", re.IGNORECASE | re.MULTILINE)
HEADER_SCAN_LINES = 20


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return 0

    raw = (payload.get("tool_input") or {}).get("file_path") or ""
    path = Path(raw)
    if path.name != SPEC_NAME or "docs" not in path.parts:
        return 0

    if os.environ.get("CLAUDE_SPEC_AMEND") == "1":
        return 0  # /amend-spec is driving; it has already done the ceremony

    if not path.is_file():
        return 0  # first creation is always allowed

    try:
        head = "".join(path.open("r", encoding="utf-8").readlines()[:HEADER_SCAN_LINES])
    except OSError:
        return 0

    match = STATUS.search(head)
    if not match:
        return 0

    status = match.group(1).strip().strip("*` ")
    if not status.upper().startswith("FROZEN"):
        return 0

    print(
        f"BLOCKED by spec_freeze: docs/SPEC.md is {status}.\n"
        "A frozen spec is the contract - code conforms to it, not the other way round.\n"
        "If the code disagrees with the spec, report it as a bug; do not edit the spec.\n"
        "If the DESIGN genuinely needs to change, run /amend-spec, which will:\n"
        "  1. record the decision and its rationale in DECISION_LOG.md\n"
        "  2. bump the frozen version\n"
        "  3. then apply the edit",
        file=sys.stderr,
    )
    return 2


if __name__ == "__main__":
    sys.exit(main())
