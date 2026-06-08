
from langchain_groq import ChatGroq
from agents.state import SuspectState
import httpx
import os


def receive_card(state):
    #logic will live here later
    print(f"{state['name']} received a {state['current_card_type']} card")
    return {}


def calculate_stress_delta(state):
    card_type = state["current_card_type"]
    is_killer = state["is_killer"]
    current_clue = state.get("current_clue")

    if card_type == "CONFRONT" and current_clue == "red_herring":
        delta = -10
    else:
        deltas = {
            "ALIBI": (15, 5),
            "RELATIONSHIP": (10, 5),
            "WHEREABOUTS": (20, 5),
            "CONFRONT": (25, 5),
        }
        killer_delta, innocent_delta = deltas.get(card_type, (0, 0))
        delta = killer_delta if is_killer else innocent_delta

    return {"stress_delta": delta}


def decide_response_strategy(state):
    combined_stress = state["stress_level"] + state["stress_delta"]
    is_killer = state["is_killer"]

    if is_killer:
        if combined_stress < 30:
            strategy = "confident_deflection"
        elif combined_stress < 60:
            strategy = "nervous_misdirection"
        elif combined_stress < 85:
            strategy = "partial_admission"
        else:
            strategy = "breaking_point"
    else:
        if combined_stress < 30:
            strategy = "calm_cooperation"
        elif combined_stress < 60:
            strategy = "anxious_but_honest"
        else:
            strategy = "defensive_but_innocent"

    return {"response_strategy": strategy}


def generate_response(state):
    strategy = state["response_strategy"]
    personality_words = ", ".join(state["personality_words"])

    prompt = f"""You are {state['name']}, a suspect in a murder investigation. Respond in first person AS {state['name']}.

Personality traits: {personality_words}
Your cover story: {state['cover_story']}
Your true timeline (SECRET — never reveal directly unless your strategy is breaking_point): {state['true_timeline']}
A hole in your cover story (KEEP HIDDEN unless your strategy is breaking_point): {state['cover_story_hole']}

Current stress level: {state['stress_level']}/100 (delta this turn: {state['stress_delta']})
The detective just played a {state['current_card_type']} card on you.
Previous exchanges this session: {state['conversation_history']}

Response strategy: {strategy}
Tone guide:
- confident_deflection: cool, dismissive, redirect attention elsewhere
- nervous_misdirection: small slips, change subject, slight defensiveness
- partial_admission: concede a small detail to seem cooperative, still hide the core lie
- breaking_point: crack under pressure — your cover_story_hole shows; you may confess or near-confess
- calm_cooperation: open, helpful, relaxed
- anxious_but_honest: nervous but telling the truth
- defensive_but_innocent: agitated, frustrated at being suspected, still honest

Rules:
- Stay in character using your personality_words.
- NEVER directly confess unless strategy is breaking_point.
- Keep cover_story_hole hidden unless strategy is breaking_point.
- One paragraph only. First person."""

    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=os.getenv("GROQ_API_KEY"),
        http_client=httpx.Client(verify=False)
    )
    current_response = llm.invoke(prompt).content

    return {
        "current_response": current_response,
        "conversation_history": [{"card": state["current_card_type"], "response": current_response}]
    }

def stream_response(state):
    print(state['current_response'])
    return {}
