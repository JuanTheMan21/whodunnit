# save as test_ws.py in backend/
import asyncio
import websockets
import json

async def test():
    session_id = "8c7ba8db-f477-4125-b0e1-0a77491047f7"
    suspect_id = "1"
    uri = f"ws://localhost:8000/interrogate/{session_id}/{suspect_id}"
    
    async with websockets.connect(uri) as ws:
        await ws.send(json.dumps({"card_type": "ALIBI"}))
        response = await ws.recv()
        print(response)

asyncio.run(test())