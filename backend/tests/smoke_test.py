"""End-to-end smoke test against a live server: new-game -> interrogate -> accuse.

Needs a running backend (and a working LLM key, since /new-game generates a case).
Point it elsewhere with SMOKE_BASE_URL. Skips cleanly when the server is unreachable.
"""

from __future__ import annotations

import asyncio
import json
import os

import httpx
import pytest

BASE_URL = os.environ.get("SMOKE_BASE_URL", "http://localhost:8000")
WS_URL = BASE_URL.replace("http", "ws", 1)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def server() -> str:
    try:
        httpx.get(BASE_URL, timeout=3.0)
    except httpx.TransportError:
        pytest.skip(f"no server reachable at {BASE_URL}")
    return BASE_URL


async def _interrogate(session_id: str, suspect_id: int) -> dict:
    import websockets  # runtime dep; not in requirements-dev, so import lazily

    url = f"{WS_URL}/interrogate/{session_id}/{suspect_id}"
    async with websockets.connect(url) as ws:
        await ws.send(json.dumps({"card_type": "ALIBI"}))
        return json.loads(await ws.recv())


def test_new_game_interrogate_accuse(server: str) -> None:
    pytest.importorskip("websockets")

    r = httpx.post(f"{server}/new-game", timeout=60.0)
    r.raise_for_status()
    data = r.json()
    session_id = data["session_id"]
    first_suspect_id = data["suspects"][0]["id"]

    # Spoiler guard: server-only fields must not leak before /accuse.
    for suspect in data["suspects"]:
        assert not {"alibi", "alibi_witness_id", "cover_story_hole"} & suspect.keys()
    assert "killer_id" not in data
    assert "true_timeline" not in data

    reply = asyncio.run(_interrogate(session_id, first_suspect_id))
    assert reply

    r = httpx.post(
        f"{server}/accuse",
        json={"session_id": session_id, "suspect_id": 1},
        timeout=30.0,
    )
    r.raise_for_status()
    assert isinstance(r.json(), dict)
