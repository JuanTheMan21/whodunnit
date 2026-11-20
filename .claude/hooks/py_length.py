#!/usr/bin/env python3
"""PostToolUse: warn when a Python file crosses 200 lines.

Warn-only by design — it never blocks a write. Emits the warning as
additionalContext so Claude reads it and can act on it in the same turn.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

LIMIT = 200
# Vendored / generated code we do not own.
SKIP_PARTS = {"venv", ".venv", "node_modules", "__pycache__", "site-packages"}


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return 0

    raw = (payload.get("tool_input") or {}).get("file_path") or ""
    if not raw.endswith(".py"):
        return 0

    path = Path(raw)
    if not path.is_file() or SKIP_PARTS & set(path.parts):
        return 0

    try:
        count = sum(1 for _ in path.open("r", encoding="utf-8", errors="replace"))
    except OSError:
        return 0

    if count <= LIMIT:
        return 0

    over = count - LIMIT
    json.dump(
        {
            "hookSpecificOutput": {
                "hookEventName": "PostToolUse",
                "additionalContext": (
                    f"FILE LENGTH WARNING: {path.name} is {count} lines "
                    f"({over} over the project's {LIMIT}-line limit for Python files). "
                    "This is a warning, not a block — the write succeeded. "
                    "Consider splitting it along its natural seams before adding more. "
                    "If a split is out of scope for the current task, say so and move on."
                ),
            }
        },
        sys.stdout,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
