from dotenv import load_dotenv
load_dotenv()
import os
print("Key found:", os.getenv("GROQ_API_KEY") is not None)
from agents.suspect_graph import app

test_state = {
    "suspect_id": "1",
    "name": "Eleanor Voss",
    "cover_story": "I was in the library all evening reading. The librarian saw me.",
    "current_card_type": "ALIBI",
    "stress_level": 45,
    "conversation_history": [],
    "current_response": ""
}

result = app.invoke(test_state)
print("\n--- FINAL RESPONSE ---")
print(result["current_response"])