import asyncio
import json

import httpx
import websockets

BASE_URL = "http://localhost:8000"
WS_URL = "ws://localhost:8000"


async def main():
    # ── STEP 1: new-game ────────────────────────────────────────
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            r = await client.post(f"{BASE_URL}/new-game")
            r.raise_for_status()
            data = r.json()
            session_id = data["session_id"]
            first_suspect_id = data["suspects"][0]["id"]
        print(f"PASS step 1 — new-game: session_id={session_id}, first_suspect_id={first_suspect_id}")
    except Exception as e:
        print(f"FAIL step 1 — new-game: {e!r}")
        return

    # ── STEP 2: interrogate ─────────────────────────────────────
    try:
        ws_url = f"{WS_URL}/interrogate/{session_id}/{first_suspect_id}"
        async with websockets.connect(ws_url) as ws:
            await ws.send(json.dumps({"card_type": "ALIBI"}))
            response = await ws.recv()
        print(f"PASS step 2 — interrogate response:\n{response}\n")
    except Exception as e:
        print(f"FAIL step 2 — interrogate: {e!r}")
        return

    # ── STEP 3: accuse ──────────────────────────────────────────
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(
                f"{BASE_URL}/accuse",
                json={"session_id": session_id, "suspect_id": 1},
            )
            r.raise_for_status()
            result = r.json()
        print(f"PASS step 3 — accuse result: {result}")
    except Exception as e:
        print(f"FAIL step 3 — accuse: {e!r}")
        return


if __name__ == "__main__":
    asyncio.run(main())
