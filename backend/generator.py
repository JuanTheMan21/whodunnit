import os
import json
import httpx
from langchain_groq import ChatGroq
from dotenv import load_dotenv
from rag.retriever import query_corpus
from rag.case_variables import build_case_context

load_dotenv()


def fix_case(case: dict) -> dict:
    suspect_ids = {s["id"] for s in case["suspects"]}
    for suspect in case["suspects"]:
        wid = suspect.get("alibi_witness_id", 0)
        if wid not in suspect_ids or wid == suspect["id"]:
            others = [sid for sid in suspect_ids if sid != suspect["id"]]
            suspect["alibi_witness_id"] = others[0]
    return case


def generate_case() -> dict:
    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=os.getenv("GROQ_API_KEY"),
        http_client=httpx.Client(verify=False)
    )

    context = build_case_context()

    rag_results = query_corpus(context["rag_query"], n_results=3)
    style_inspiration = "\n\n---\n\n".join([r["text"] for r in rag_results])

    prompt = f"""You are generating a murder mystery case for an interactive game.

GENRE: {context['genre'].replace('_', ' ').title()}
WRITING STYLE INSTRUCTION: {context['writing_style']}

SETTING: {context['setting']}
VICTIM TYPE: {context['victim_type']}
SUSPECT DYNAMIC: {context['suspect_flavour']}

STYLE INSPIRATION — study the narrative structure, level of detail, and atmosphere 
in these real mystery excerpts. Do not copy them. Let them inform your tone and specificity:

{style_inspiration}

---

Now generate a complete murder mystery case that fits the genre, setting, victim type, 
and suspect dynamic above. The case must feel specific and atmospheric — not generic.

Requirements:
- 5 suspects, exactly one is the killer (killer_id is their id, 1-5)
- Each suspect needs a cover story with one deliberate weak point (cover_story_hole)
- The killer's true_timeline must contradict their cover_story in at least one specific detail
- Innocent suspects' true timelines are consistent with their cover stories
- At least 2 clues are red herrings pointing to innocent suspects
- Motive must be personal and specific to this setting and these characters
- Names, occupations, and relationships must fit the setting and genre
- alibi_witness_id must be a valid suspect id (1-5) and must not be the suspect's own id

Return ONLY the JSON object below, no explanation, no markdown, no preamble:

{{
  "victim": {{
    "name": "",
    "age": 0,
    "occupation": "",
    "personality": "",
    "secret": ""
  }},
  "murder": {{
    "method": "",
    "room": "",
    "time": "",
    "motive": ""
  }},
  "killer_id": 0,
  "suspects": [
    {{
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
    }}
  ],
  "clues": [
    {{
      "id": 1,
      "room": "",
      "description": "",
      "points_to_suspect_id": 0,
      "is_red_herring": false
    }}
  ]
}}"""

    response = llm.invoke(prompt).content.strip()
    if response.startswith("```"):
        response = response.split("```")[1]
        if response.startswith("json"):
            response = response[4:]

    return fix_case(json.loads(response.strip()))


if __name__ == "__main__":
    print("Generating case...\n")
    case = generate_case()
    print(f"  Victim:   {case['victim']['name']} — {case['victim']['occupation']}")
    print(f"  Murder:   {case['murder']['method']} in {case['murder']['room']}")
    print(f"  Motive:   {case['murder']['motive']}")
    print(f"  Killer:   Suspect #{case['killer_id']}")
    print(f"\nSUSPECTS:")
    for s in case['suspects']:
        tag = " ← KILLER" if s['id'] == case['killer_id'] else ""
        print(f"  [{s['id']}] {s['name']}, {s['age']} — {s['occupation']}{tag}")
    print(f"\nCLUES:")
    for c in case['clues']:
        tag = " (RED HERRING)" if c['is_red_herring'] else " (REAL)"
        print(f"  [{c['id']}] {c['room']}: {c['description']}{tag}")
    print(f"\nFull JSON:")
    print(json.dumps(case, indent=2))