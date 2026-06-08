from typing import TypedDict
from typing import Annotated , Optional
from operator import add


class SuspectState(TypedDict):
    suspect_id : str
    name : str
    cover_story: str
    current_card_type : str
    stress_level : int
    conversation_history : Annotated[list[str], add]
    current_response : str
    is_killer: bool
    stress_delta: int
    true_timeline: str
    cover_story_hole: str
    personality_words: list[str]
    lies_told: list[str]
    contradictions_caught: int
    current_clue: Optional[str]
    response_strategy: str