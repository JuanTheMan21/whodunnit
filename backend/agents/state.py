from typing import TypedDict
from typing import Annotated
from operator import add


class SuspectState(TypedDict):
    suspect_id : str
    name : str
    cover_story: str
    current_card_type : str
    stress_level : int
    conversation_history : Annotated[list[str], add]
    current_response : str
