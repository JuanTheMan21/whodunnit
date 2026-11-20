#!/usr/bin/env python3
"""PreToolUse guard: keep the folder structure intuitive.

Blocks Write calls that would create files outside the declared layout, drop a
loose .py at the repo root, or introduce a non-snake_case Python module.

Only applies to files that do not exist yet — edits to existing files are never
blocked, so this can never strand you mid-refactor.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

# Directory prefixes (repo-relative, forward slashes) that may hold new files.
# backend/ subpackages are open; loose files directly in backend/ are checked
# separately below. frontend/ is open so tooling config (tsconfig, capacitor)
# can land at its root.
ALLOWED_PREFIXES = (
    ".claude/",
    ".github/",
    "backend/",
    "docs/",
    "frontend/",
    "phase_3_5_test/",
    "scripts/",
    "supabase/",
    "web/",
)

# Individual files that are allowed to sit at the repo root.
ALLOWED_ROOT_FILES = {
    ".env.example",
    ".gitignore",
    ".graphifyignore",
    ".python-version",
    "CLAUDE.md",
    "DECISION_LOG.md",
    "HANDOFF.md",
    "README.md",
    "TASKS.md",
    "pyproject.toml",
    "requirements-dev.txt",
}

# Files allowed directly under backend/ (not in a subpackage).
ALLOWED_BACKEND_FILES = {
    "main.py",
    "generator.py",
    "http_client.py",
    "requirements.txt",
    ".env",
    ".env.example",
}

SNAKE_CASE = re.compile(r"^[a-z_][a-z0-9_]*\.py$")


def deny(reason: str) -> int:
    print(f"BLOCKED by path_guard: {reason}", file=sys.stderr)
    return 2


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return 0

    raw = (payload.get("tool_input") or {}).get("file_path") or ""
    if not raw:
        return 0

    target = Path(raw)
    if target.exists():
        return 0  # editing something that already exists is always fine

    project = Path(payload.get("cwd") or os.environ.get("CLAUDE_PROJECT_DIR") or ".")
    try:
        rel = target.resolve().relative_to(project.resolve()).as_posix()
    except ValueError:
        return 0  # outside the project (scratchpad, plans) — not our business

    name = Path(rel).name
    depth = rel.count("/")

    if depth == 0:
        if name in ALLOWED_ROOT_FILES:
            return 0
        if name.endswith(".py"):
            return deny(
                f"'{name}' is a loose Python file at the repo root. Put it in a package: "
                "backend/, scripts/, or phase_3_5_test/."
            )
        return deny(
            f"'{name}' is a new file at the repo root. Root is reserved for "
            f"{', '.join(sorted(ALLOWED_ROOT_FILES))}. Use docs/, scripts/, or web/."
        )

    if rel.startswith("backend/") and depth == 1:
        if name in ALLOWED_BACKEND_FILES:
            return 0
        return deny(
            f"'{rel}' sits loose in backend/. Put it in a subpackage: "
            "agents/, game/, rag/, tests/, or a new package."
        )

    if not rel.startswith(ALLOWED_PREFIXES):
        return deny(
            f"'{rel}' is outside the declared layout. Allowed roots: {', '.join(ALLOWED_PREFIXES)}"
        )

    if name.endswith(".py") and not SNAKE_CASE.match(name):
        return deny(f"'{name}' is not snake_case. Python modules use lower_snake_case.py.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
