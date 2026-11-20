"""One real completion through the shared LLM client.

Needs OPENROUTER_API_KEY in backend/.env (or
already in the environment). Skipped if none is present, or if python-dotenv
isn't installed (CI's requirements-dev.txt doesn't carry it, so the import
must stay inside the test body — a module-level import would break
collection under `pytest -m "not integration"`). Replaces the old
direct-call script, which called a dead model directly at import time.
"""

from __future__ import annotations

import os
from pathlib import Path

import pytest

from llm.client import LLMClient

pytestmark = pytest.mark.integration


def test_one_real_completion():
    dotenv = pytest.importorskip("dotenv")
    dotenv.load_dotenv(Path(__file__).resolve().parent.parent / ".env")

    has_key = bool(os.getenv("OPENROUTER_API_KEY"))
    if not has_key:
        pytest.skip("no LLM provider key set (OPENROUTER_API_KEY etc.)")

    client = LLMClient()

    reply = client.complete("Reply with exactly the single word: PONG", tier="light")

    assert isinstance(reply, str)
    assert reply.strip()
    print(f"\n[integration] reply={reply!r}")
    print(f"[integration] usage={client.usage}")
