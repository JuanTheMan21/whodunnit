from uuid import uuid4

from fastapi import HTTPException

from game.models import Case, GameSession

sessions: dict[str, GameSession] = {}


def create_session(case: Case) -> str:
    cleanup_expired()
    session_id = str(uuid4())
    sessions[session_id] = GameSession(
        session_id=session_id,
        case=case,
        stress={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
        history={"1": [], "2": [], "3": [], "4": [], "5": []},
    )
    return session_id


def get_session(session_id: str) -> GameSession:
    session = sessions.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


def delete_session(session_id: str) -> None:
    sessions.pop(session_id, None)


def cleanup_expired() -> None:
    expired = [sid for sid, s in sessions.items() if s.is_expired()]
    for sid in expired:
        del sessions[sid]
