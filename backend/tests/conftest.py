"""Pytest configuration for the backend test suite.

The backend uses top-level imports (`from game.models import Case`) and is meant
to be run with `backend/` as the working directory. Tests run from the repo root,
so put `backend/` on sys.path here rather than sprinkling path hacks in tests.
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

# Pre-pytest scripts. Each runs its work at module level — connecting to a live
# server, calling the LLM, or invoking the graph with a stale state dict — so pytest
# executes them merely by importing them, and collection fails.
#
# TASKS.md T3 converts these to real tests. Delete an entry here as it lands.
collect_ignore = [
    "graph_test.py",  # stale state dict: KeyError 'is_killer'
    "test_ws.py",  # dead: hardcoded expired session id
]
