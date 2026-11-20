#!/usr/bin/env python3
"""PostToolUse: autoformat and lint the Python file that was just written.

Runs `ruff format` then `ruff check --fix` on the single touched file. Anything
ruff could not fix automatically is fed back to Claude as additionalContext.

No-ops silently when ruff is not installed, so the hook never gets in the way of
a machine that has not run `pip install -r requirements-dev.txt` yet.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

SKIP_PARTS = {"venv", ".venv", "node_modules", "__pycache__", "site-packages"}
TIMEOUT = 30


def run(ruff: str, args: list[str], target: Path) -> str:
    try:
        proc = subprocess.run(
            [ruff, *args, str(target)],
            capture_output=True,
            text=True,
            timeout=TIMEOUT,
        )
    except (subprocess.SubprocessError, OSError):
        return ""
    return (proc.stdout or "") + (proc.stderr or "")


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

    ruff = shutil.which("ruff")
    if not ruff:
        return 0

    run(ruff, ["format", "--quiet"], path)
    run(ruff, ["check", "--fix", "--quiet"], path)
    remaining = run(ruff, ["check", "--quiet", "--output-format", "concise"], path).strip()

    if not remaining:
        return 0

    json.dump(
        {
            "hookSpecificOutput": {
                "hookEventName": "PostToolUse",
                "additionalContext": (
                    f"RUFF: {path.name} was auto-formatted, but these issues need a "
                    f"human decision:\n{remaining}\n"
                    "Fix them now if they are in scope for the current task."
                ),
            }
        },
        sys.stdout,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
