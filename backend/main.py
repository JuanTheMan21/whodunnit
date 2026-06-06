from fastapi import FastAPI, WebSocket
from dotenv import load_dotenv
load_dotenv()

from agents.suspect_graph import app as graph

fastapi_app = FastAPI()

@fastapi_app.websocket("/interrogate/{session_id}/{suspect_id}")
async def interrogate(websocket: WebSocket, session_id: str, suspect_id: str):
    
    
    await websocket.accept()
    
    
    data = await websocket.receive_json()
    card_type = data["card_type"]
    
    
    state = {
        "suspect_id": "1",
        "name": "Eleanor Voss",
        "cover_story": "I was in the library all evening reading. The librarian saw me.",
        "current_card_type": card_type,
        "stress_level": 45,
        "conversation_history": [],
        "current_response": ""
    }
    
    
    result = graph.invoke(state)
    
    
    await websocket.send_text(result["current_response"])
    await websocket.close()