"""Keeps backend/llm/client.py and its phase_3_5_test vendor copy from drifting.

phase_3_5_test must not import from backend/ (CLAUDE.md), so the sandbox
generator carries its own copy of the client instead of importing it. T6
deletes the copy when the sandbox itself is retired.
"""

from __future__ import annotations

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent


def test_vendored_copy_is_byte_identical_to_the_original():
    original = (REPO_ROOT / "backend" / "llm" / "client.py").read_bytes()
    vendored = (REPO_ROOT / "phase_3_5_test" / "llm_client.py").read_bytes()
    assert original == vendored
