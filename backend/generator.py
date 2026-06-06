import os
import json
from langchain_groq import ChatGroq
import httpx
from dotenv import load_dotenv
load_dotenv()
import json 

def generate_case() -> dict:
    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=os.getenv("GROQ_API_KEY"),
        http_client=httpx.Client(verify=False)
    )

    prompt = """You are generating a murder mystery case in the tradition of classic English detective fiction — 
think Agatha Christie, Wilkie Collins, Arthur Conan Doyle. Atmospheric settings, believable motives, 
suspects with secrets unrelated to the murder, alibis that mostly hold up.

Generate a complete murder mystery case as JSON. Return ONLY the JSON object, no explanation, no markdown.

Requirements:
- 5 suspects, exactly one is the killer (killer_id is their id, 1-5)
- Each suspect needs a cover story with one deliberate weak point (cover_story_hole)
- The killer's true_timeline must contradict their cover_story in at least one specific detail
- Innocent suspects' true timelines are consistent with their cover stories
- At least 2 clues are red herrings pointing to innocent suspects
- Setting should feel specific — a manor, a country estate, a private club, a theatre
- Motive should be personal — inheritance, jealousy, blackmail, revenge

Return this exact JSON structure:
{
  "victim": {
    "name": "",
    "age": 0,
    "occupation": "",
    "personality": "",
    "secret": ""
  },
  "murder": {
    "method": "",
    "room": "",
    "time": "",
    "motive": ""
  },
  "killer_id": 0,
  "suspects": [
    {
      "id": 1,
      "name": "",
      "age": 0,
      "occupation": "",
      "relationship_to_victim": "",
      "personality_words": ["", "", ""],
      "secret": "",
      "true_timeline": "",
      "cover_story": "",
      "alibi": "",
      "alibi_witness_id": 0,
      "cover_story_hole": ""
    }
  ],
  "clues": [
    {
      "id": 1,
      "room": "",
      "description": "",
      "points_to_suspect_id": 0,
      "is_red_herring": false
    }
  ]
}"""

    response = llm.invoke(prompt).content
    response = response.strip()
    if response.startswith("```"):
        response = response.split("```")[1]
        if response.startswith("json"):
            response = response[4:]

    return json.loads(response.strip())
    


if __name__ == "__main__":
    case = generate_case()
    print(f"Victim: {case['victim']['name']}")
    print(f"Killer is suspect #{case['killer_id']}")
    print(f"Suspects: {[s['name'] for s in case['suspects']]}")