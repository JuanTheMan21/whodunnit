from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

from pydantic import BaseModel, Field


class Victim(BaseModel):
    name: str
    age: int
    occupation: str
    personality: str
    secret: str


class Murder(BaseModel):
    method: str
    room: str
    time: str
    motive: str


class Suspect(BaseModel):
    id: int
    name: str
    age: int
    occupation: str
    relationship_to_victim: str
    personality_words: list[str]
    secret: str
    # SERVER ONLY — never send to frontend
    true_timeline: str
    cover_story: str
    alibi: str
    alibi_witness_id: int
    cover_story_hole: str


class Clue(BaseModel):
    id: int
    room: str
    description: str
    points_to_suspect_id: int
    is_red_herring: bool


class Case(BaseModel):
    victim: Victim
    murder: Murder
    # SERVER ONLY — never send to frontend
    killer_id: int
    suspects: list[Suspect]
    clues: list[Clue]


class SearchRoomRequest(BaseModel):
    session_id: str
    room_id: str


class GameSession(BaseModel):
    session_id: str
    case: Case
    stress: dict[str, int] = Field(default_factory=dict)
    history: dict[str, list[dict[str, Any]]] = Field(default_factory=dict)
    credibility: int = 3
    cards_remaining: int = 20
    accusations: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    rag_ready: bool = False

    def is_expired(self) -> bool:
        now = datetime.now(UTC)
        created = self.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=UTC)
        return (now - created) > timedelta(hours=2)
