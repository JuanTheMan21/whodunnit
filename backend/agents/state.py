from operator import add
from typing import Annotated, TypedDict


class SuspectState(TypedDict):
    suspect_id: str
    name: str
    cover_story: str
    current_card_type: str
    stress_level: int
    conversation_history: Annotated[list[str], add]
    current_response: str
    is_killer: bool
    stress_delta: int
    true_timeline: str
    cover_story_hole: str
    personality_words: list[str]
    lies_told: list[str]
    contradictions_caught: int
    current_clue: str | None
    response_strategy: str
