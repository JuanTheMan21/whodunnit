import json

from dotenv import load_dotenv
from llm_client import get_client

from rag.case_variables import build_case_context
from rag.retriever import query_corpus

load_dotenv()


def fix_case(case: dict) -> dict:
    suspect_ids = {s["id"] for s in case["suspects"]}
    for suspect in case["suspects"]:
        wid = suspect.get("alibi_witness_id", 0)
        if wid not in suspect_ids or wid == suspect["id"]:
            others = [sid for sid in suspect_ids if sid != suspect["id"]]
            suspect["alibi_witness_id"] = others[0]
    return case


def generate_case(formula: str = "F1") -> tuple[dict, dict]:
    """Generate a case and its logic skeleton.

    formula='F1' — two DIFFERENT suspects make mutually exclusive claims;
                   statements has 5 entries (one per suspect);
                   solution_chain.clash = [killer_id, innocent_id]

    formula='F2' — the killer contradicts themselves across two interrogations;
                   statements has 6 entries (killer appears TWICE with different
                   claim_keys, other 4 suspects once each);
                   solution_chain.clash = [killer_id, killer_id]

    Returns (case_dict, logic_skeleton_dict).
    """
    context = build_case_context()

    # RAG: retrieve 3 style chunks from the mystery corpus and inject as inspiration
    rag_results = query_corpus(context["rag_query"], n_results=3)
    style_inspiration = "\n\n---\n\n".join([r["text"] for r in rag_results])

    if formula == "F2":
        formula_name = "F2_SELF_CONTRADICTION"
        formula_instructions = """FORMULA F2_SELF_CONTRADICTION
The killer contradicted themselves across two separate interrogations on the same topic.
Their cover_story and true_timeline are mutually exclusive on at least one specific detail.
All four innocent suspects have internally consistent stories.

CRITICAL — statements array must contain 6 entries for F2:
  - The killer appears TWICE: same suspect_id, same topic, but two DIFFERENT claim_keys
    representing their two contradictory interrogation answers.
  - Each of the 4 innocent suspects appears exactly once.
  - Order: killer's two entries can appear anywhere; others are one each.

solution_chain rules:
  - clash: [killer_id, killer_id] — same id twice signals self-contradiction
  - topic: the snake_case topic where the killer contradicts themselves
  - tiebreaker_clue: id of the real (non-red-herring) clue that proves which
    version of the killer's story is physically impossible
  - convicts: must equal killer_id"""

        statements_example = (
            '      {{"suspect_id": 1, "topic": "whereabouts_9pm", "claim_key": "was_in_library"}},\n'
            '      {{"suspect_id": 1, "topic": "whereabouts_9pm", "claim_key": "was_at_the_docks"}},\n'
            '      {{"suspect_id": 2, "topic": "whereabouts_9pm", "claim_key": "was_alone_in_garden"}},\n'
            '      {{"suspect_id": 3, "topic": "whereabouts_9pm", "claim_key": "was_in_kitchen"}},\n'
            '      {{"suspect_id": 4, "topic": "whereabouts_9pm", "claim_key": "corroborates_suspect3"}},\n'
            '      {{"suspect_id": 5, "topic": "whereabouts_9pm", "claim_key": "was_in_sitting_room"}}'
        )
        clash_example = "[1, 1]"
    else:
        formula_name = "F1_TWO_SUSPECT_CLASH"
        formula_instructions = """FORMULA F1_TWO_SUSPECT_CLASH
Two DIFFERENT suspects make mutually exclusive claims about the same topic — they cannot
both be telling the truth. Exactly one (the killer) is lying. A real clue resolves the clash.

CRITICAL — statements array must contain exactly 5 entries for F1:
  - Exactly one entry per suspect (ids 1-5).
  - The killer and exactly one innocent suspect must have claim_keys that directly
    contradict each other on the same topic (they cannot both be in the same place).
  - All other suspects' claim_keys must be unambiguous and non-conflicting.

UNIQUENESS RULE: Exactly ONE non-red-herring clue may resolve the central clash topic,
and it must point to the killer. If a second real clue also resolves the same topic
toward a different suspect, the puzzle has two valid solutions and fails validation.

solution_chain rules:
  - clash: [killer_id, innocent_suspect_id] where these two suspects' claims directly
    contradict each other on the same topic
  - topic: the snake_case topic where the clash occurs
  - tiebreaker_clue: id of the ONE real clue that resolves the clash toward the killer
  - convicts: must equal killer_id"""

        statements_example = (
            '      {{"suspect_id": 1, "topic": "whereabouts_9pm", "claim_key": "was_in_library"}},\n'
            '      {{"suspect_id": 2, "topic": "whereabouts_9pm", "claim_key": "was_alone_in_garden"}},\n'
            '      {{"suspect_id": 3, "topic": "whereabouts_9pm", "claim_key": "was_in_kitchen"}},\n'
            '      {{"suspect_id": 4, "topic": "whereabouts_9pm", "claim_key": "corroborates_suspect3_in_kitchen"}},\n'
            '      {{"suspect_id": 5, "topic": "whereabouts_9pm", "claim_key": "was_in_sitting_room"}}'
        )
        clash_example = "[1, 2]"

    prompt = f"""You are generating a murder mystery case for an interactive game.

GENRE: {context["genre"].replace("_", " ").title()}
WRITING STYLE INSTRUCTION: {context["writing_style"]}

SETTING: {context["setting"]}
VICTIM TYPE: {context["victim_type"]}
SUSPECT DYNAMIC: {context["suspect_flavour"]}

STYLE INSPIRATION — study the narrative structure, level of detail, and atmosphere
in these real mystery excerpts. Do not copy them. Let them inform your tone and specificity:

{style_inspiration}

---

Now generate a complete murder mystery case that fits the genre, setting, victim type,
and suspect dynamic above. The case must feel specific and atmospheric — not generic.

STORY requirements:
- 5 suspects, exactly one is the killer (killer_id is their id, 1-5)
- Each suspect needs a cover story with one deliberate weak point (cover_story_hole)
- The killer's true_timeline must contradict their cover_story in at least one specific detail
- Innocent suspects' true timelines are consistent with their cover stories
- At least 2 clues are red herrings pointing to innocent suspects
- Motive must be personal and specific to this setting and these characters
- Names, occupations, and relationships must fit the setting and genre
- alibi_witness_id must be a valid suspect id (1-5) and must not be the suspect's own id

LOGIC SKELETON requirements:
The logic_skeleton encodes the deductive puzzle structure independently of the prose.

{formula_instructions}

General rules for all fields:
- topic: SHORT snake_case string for what the statements are about (e.g. "whereabouts_9pm",
  "weapon_access", "last_seen_victim"). All statements should share ONE consistent topic.
- claim_key: SHORT unique snake_case identifier for each specific claim (e.g.
  "was_alone_in_garden", "handled_the_poison", "left_before_nine").
  Every claim_key must be unique across all statement entries.
- clues array: one entry per clue in the case.
  - resolves_topic: snake_case topic this clue proves/disproves (null if pure red herring).
  - Red herring clues must NOT have resolves_topic equal to the central clash topic
    (this would create a fairness violation).

Return ONLY the following JSON structure. No explanation, no markdown, no preamble:

{{
  "case": {{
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
  }},
  "logic_skeleton": {{
    "formula": "{formula_name}",
    "statements": [
{statements_example}
    ],
    "clues": [
      {{"id": 1, "points_to_suspect_id": 1, "is_red_herring": false, "resolves_topic": "whereabouts_9pm"}},
      {{"id": 2, "points_to_suspect_id": 3, "is_red_herring": true, "resolves_topic": null}},
      {{"id": 3, "points_to_suspect_id": null, "is_red_herring": true, "resolves_topic": null}}
    ],
    "solution_chain": {{
      "clash": {clash_example},
      "topic": "whereabouts_9pm",
      "tiebreaker_clue": 1,
      "convicts": 1
    }}
  }}
}}"""

    response = get_client().complete(prompt, tier="heavy").strip()
    if response.startswith("```"):
        response = response.split("```")[1]
        if response.startswith("json"):
            response = response[4:]

    parsed = json.loads(response.strip())
    case = fix_case(parsed["case"])
    logic_skeleton = parsed["logic_skeleton"]
    return case, logic_skeleton, context


if __name__ == "__main__":
    import sys

    formula = sys.argv[1] if len(sys.argv) > 1 else "F1"
    print(f"Generating case (formula={formula})...\n")
    case, skeleton, context = generate_case(formula=formula)
    print(f"  Victim:   {case['victim']['name']} — {case['victim']['occupation']}")
    print(f"  Murder:   {case['murder']['method']} in {case['murder']['room']}")
    print(f"  Motive:   {case['murder']['motive']}")
    print(f"  Killer:   Suspect #{case['killer_id']}")
    print("\nSUSPECTS:")
    for s in case["suspects"]:
        tag = " <- KILLER" if s["id"] == case["killer_id"] else ""
        print(f"  [{s['id']}] {s['name']}, {s['age']} — {s['occupation']}{tag}")
    print("\nCLUES:")
    for c in case["clues"]:
        tag = " (RED HERRING)" if c["is_red_herring"] else " (REAL)"
        print(f"  [{c['id']}] {c['room']}: {c['description']}{tag}")
    print("\nLOGIC SKELETON:")
    print(json.dumps(skeleton, indent=2))
    print("\nFull case JSON:")
    print(json.dumps(case, indent=2))
