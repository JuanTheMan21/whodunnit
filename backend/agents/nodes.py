from dotenv import load_dotenv
from langchain_groq import ChatGroq
from agents.state import SuspectState
import httpx
import os


def receive_card(state):
    #logic will live here later
    print(f"{state['name']} received a {state['current_card_type']} card")
    return {}


def generate_response(state):
    prompt = f"""You are {state['name']}, a suspect in a murder investigation.
Your cover story: {state['cover_story']}
Your stress level is {state['stress_level']} out of 100. The higher it is, the more guarded and nervous your answers.
The detective just played a {state['current_card_type']} card on you.
Previous exchanges this session: {state['conversation_history']}

Respond in character as {state['name']}. Stay consistent with your cover story. One paragraph only."""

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