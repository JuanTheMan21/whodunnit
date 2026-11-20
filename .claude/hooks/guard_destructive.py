#!/usr/bin/env python3
"""PreToolUse guard: block destructive shell commands.

Reads a PreToolUse hook payload on stdin. Exit 2 blocks the tool call and
sends stderr back to Claude as the reason.

The git rules are the important ones right now: phase_3_5_test/ is untracked
and three backend files are dirty, so `git checkout -- .` or `git clean` would
destroy days of work that git cannot recover.
"""

from __future__ import annotations

import json
import re
import sys

# (pattern, why) — matched case-insensitively against the whole command string.
BLOCKED: list[tuple[str, str]] = [
    # --- recursive / forced deletion -------------------------------------
    (r"\brm\s+(-[a-z]*[rf][a-z]*\s+)+", "recursive or forced rm"),
    (r"\bRemove-Item\b[^|;]*-Recurse", "Remove-Item -Recurse"),
    (r"\bRemove-Item\b[^|;]*-Force", "Remove-Item -Force"),
    (r"\bdel\s+/[sq]", "del /s or del /q"),
    (r"\brmdir\s+/s", "rmdir /s"),
    (r"\brd\s+/s", "rd /s"),
    # --- git history / worktree destruction -------------------------------
    (r"\bgit\s+clean\b", "git clean discards untracked files permanently"),
    (r"\bgit\s+reset\s+--hard\b", "git reset --hard discards working tree changes"),
    (r"\bgit\s+checkout\s+(--\s+)?[.*]", "git checkout -- . discards all local edits"),
    (r"\bgit\s+restore\b", "git restore discards local edits"),
    (r"\bgit\s+push\b[^|;]*(--force|-f\b)", "force push rewrites remote history"),
    (r"\bgit\s+branch\s+(-D|--delete\s+--force)", "force branch deletion"),
    (r"\bgit\s+stash\b(?![^|;]*\bsave\b)(?![^|;]*-m\b)", "unlabelled git stash is easy to lose"),
    # --- truncation --------------------------------------------------------
    (
        r">\s*(?!/dev/null)(?!\$)[\w./\\-]+\.(py|md|json|txt|ya?ml|toml|jsx?|html)\b",
        "shell redirection truncates the file; use the Write or Edit tool",
    ),
]

# Paths that must never be written to or deleted from a shell command.
PROTECTED = [
    (r"\.env\b(?!\.example)", ".env holds your GROQ_API_KEY"),
    (r"\bcorpus[/\\]", "corpus/ is the committed RAG source material"),
    (r"\bDECISION_LOG\.md\b", "DECISION_LOG.md is append-only; use /log-decision"),
    (r"\bchroma_db[/\\]", "chroma_db/ takes a long time to rebuild"),
]

# A command only counts as mutating if it runs a write verb or redirects into a
# real file. fd redirects (2>&1) and /dev/null do not count, so read-only
# commands like `grep x DECISION_LOG.md 2>/dev/null` are not blocked.
MUTATING = re.compile(
    r"(^|[\s;&|(])(rm|del|mv|move|cp|copy|Remove-Item|Set-Content|Out-File|Clear-Content"
    r"|truncate|tee)\s"
    r"|(?<![0-9&>])>>?\s*(?!/dev/null|&|\$null)[^|&\s]",
    re.IGNORECASE,
)


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        return 0

    command = (payload.get("tool_input") or {}).get("command") or ""
    if not command.strip():
        return 0

    for pattern, why in BLOCKED:
        if re.search(pattern, command, re.IGNORECASE):
            print(
                f"BLOCKED by guard_destructive: {why}.\n"
                f"  command: {command}\n"
                "Ask the user to run this themselves if it is genuinely intended.",
                file=sys.stderr,
            )
            return 2

    if MUTATING.search(command):
        for pattern, why in PROTECTED:
            if re.search(pattern, command, re.IGNORECASE):
                print(
                    f"BLOCKED by guard_destructive: protected path - {why}.\n  command: {command}",
                    file=sys.stderr,
                )
                return 2

    return 0


if __name__ == "__main__":
    sys.exit(main())
