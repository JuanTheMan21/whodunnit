"""Pytest configuration for the backend test suite.

The backend uses top-level imports (`from llm.client import ...`) and tests run from
the repo root, so put `backend/` on sys.path here rather than in each test.
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))
