from fastapi import BackgroundTasks, FastAPI, WebSocket, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
load_dotenv()

from agents.suspect_graph import app as graph
from game.session import create_session, get_session
from game.models import Case
from generator import generate_case
from rag.pipeline import setup_session_rag

fastapi_app = FastAPI()

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── STEP 3: new-game ──────────────────────────────────────────
@fastapi_app.post("/new-game")
async def new_game(background_tasks: BackgroundTasks):
    raw = generate_case()          # raw dict from Groq
    case = Case(**raw)             # Pydantic validates shape
    session_id = create_session(case)   # stored in memory

    background_tasks.add_task(setup_session_rag, session_id, case.model_dump())

    return {
        "session_id": session_id,
        "victim": {
            "name": case.victim.name,
            "occupation": case.victim.occupation,
        },
        "suspects": [
            {
                "id": s.id,
                "name": s.name,
                "occupation": s.occupation,
                "relationship_to_victim": s.relationship_to_victim,
            }
            for s in case.suspects
        ],
        "rooms": list({clue.room for clue in case.clues}),
        "rag_ready": False,
    }


# ── GAME STATE ────────────────────────────────────────────────
@fastapi_app.get("/game-state/{session_id}")
async def game_state(session_id: str):
    session = get_session(session_id)

    return {
        "session_id": session.session_id,
        "credibility": session.credibility,
        "cards_remaining": session.cards_remaining,
        "stress": session.stress,
        "accusations": session.accusations,
        "rag_ready": session.rag_ready,
    }

# ── WEBSOCKET ─────────────────────────────────────────────────
@fastapi_app.websocket("/interrogate/{session_id}/{suspect_id}")
async def interrogate(websocket: WebSocket, session_id: str, suspect_id: str):
    await websocket.accept()
    
    try:
        session = get_session(session_id)
    except HTTPException:
        await websocket.close(code=1008, reason="Session not found")
        return

    data = await websocket.receive_json()

    card_type = data["card_type"]
    clue_id = data.get("clue_id")

    session = get_session(session_id)

    suspect = next(
        (s for s in session.case.suspects if str(s.id) == suspect_id),
        None,
    )
    if suspect is None:
        await websocket.close(code=1008, reason="Suspect not found")
        return

    state = {
        "suspect_id": suspect_id,
        "name": suspect.name,
        "cover_story": suspect.cover_story,
        "true_timeline": suspect.true_timeline,
        "cover_story_hole": suspect.cover_story_hole,
        "personality_words": suspect.personality_words,
        "is_killer": suspect.id == session.case.killer_id,
        "current_card_type": card_type,
        "current_clue": clue_id,
        "stress_level": session.stress[suspect_id],
        "conversation_history": session.history[suspect_id],
        "lies_told": [],
        "contradictions_caught": 0,
        "current_response": "",
        "stress_delta": 0,
        "response_strategy": "",
    }

    result = graph.invoke(state)

    session.stress[suspect_id] += result["stress_delta"]
    session.history[suspect_id].append({
        "card": card_type,
        "response": result["current_response"],
    })

    await websocket.send_text(result["current_response"])
    await websocket.close()


# ── ACCUSE ────────────────────────────────────────────────────
@fastapi_app.post("/accuse")
async def accuse(body: dict):
    session_id = body["session_id"]
    suspect_id = str(body["suspect_id"])
    session = get_session(session_id)

    session.accusations.append(suspect_id)

    if suspect_id == str(session.case.killer_id):
        killer = next(s for s in session.case.suspects if s.id == session.case.killer_id)
        return {
            "correct": True,
            "killer_name": killer.name,
            "motive": session.case.murder.motive,
            "true_timeline": killer.true_timeline,
            "score": 1000,
        }

    session.credibility -= 1
    return {
        "correct": False,
        "credibility_remaining": session.credibility,
    }
