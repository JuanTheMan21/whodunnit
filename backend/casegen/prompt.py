"""The first way we asked for cases: the model invents the whole plot. Kept as the baseline that fill.py is measured
against; every case it passed that was read by a person still had a hole."""

from __future__ import annotations

import json

RULES = """You write one case for a cartoon murder-mystery game. Reply with ONE JSON object and nothing else.

THE PUZZLE (never changes)
The lights fail for a few minutes. At one exact minute, the "moment", the victim is killed in the "scene" room.
The victim had written down a secret about each of the 4 suspects, so all 4 have a real motive.
Each suspect answers 3 questions: where they were, what was between them and the victim, what they saw or heard.
Exactly ONE of each suspect's answers is a deliberate lie, told to hide their secret.
2 suspects end up with no alibi. 2 suspects could have reached the real weapon. Only the killer is on both lists.

Work in this order, and only then write the JSON:
1. Where was each suspect really at the moment? Only the killer is in the scene room. This is "truth".
2. Give each suspect a secret worth killing for, with one capital-letter word for it.
3. Choose 3 possible weapons. One is real. The other two look guilty, then their own text rules them out.
4. Choose the 2 suspects with no alibi (the killer and one innocent) and the 2 who could reach the weapon
   (the killer and a DIFFERENT innocent, who has an alibi).
5. Write the lies, then the exhibit that proves each one false.

HARD RULES (a program checks every one)
- Same keys and structure as the example. "format" is 3. Suspects are emran, feba, juan, bob. 3 rooms.
- 8 exhibits: 4 of kind "lie", 3 of kind "weapon", 1 of kind "body".
- says.where.claim.at is a room id, or "outside". says.last.claim.last holds the time and "friendly" or "trouble".
  says.saw.claim.saw is a list of suspect ids or things. A true answer's claim equals "truth" exactly.
- The killer lies about "where", and so does at least one innocent suspect. The killer is never caught saying
  where they really were: "caught" and "after" only admit the claim was false.
- Suspects in the same room both notice each other, or truth.missed.<id> says why not. Nobody sees into another room.
- An alibi is "places": {id: room} on an exhibit whose text contains the moment and the suspect's name.
  Exactly 2 suspects get one. The killer never does.
- A "lie" exhibit has: breaks "id.topic"; line = exact words copied from that answer; proof = exact words copied
  from the exhibit's own text; so = one sentence saying why the lie is broken.
  If it breaks a "where", it also has denies = the place they claimed, and really shows they were not there.
- For the 3 innocent suspects, the exhibit that breaks their lie also shows their secret (secret.proof).
  The killer's secret is proved by a different exhibit, never by the real weapon.
- A "weapon" exhibit has: word = the one word people call it, and some suspect says that word in "hello" or an
  answer; guilty = exact words from its text that make it look like the weapon. The two false ones have clear =
  exact words from their text that rule them out. The real one has reach = 2 suspect ids, both named in its text.
- The "body" text contains the moment, a clue to the weapon, and every suspect's name with their secret word.
- One exhibit has "closed": true and shows nobody came in or went out.
- "near" holds free hints, "id.topic|EXHIBIT": one sentence. Write one for every pair where an exhibit touches an
  answer without breaking it: alibis that back up a true "where" or "saw", and secrets that explain a "last".
- No exhibit may disprove a second person's lie as well as its own.
- "film" has 3 lines: place, inside, victim. They never name a suspect.
- Word limits: answers and hello 22, caught 32, exhibit text 48, near 24. A whole case takes 15 minutes.
- Exhibits never say who the killer is. "ending.explain" walks through the proof in plain words.
- An exhibit's text must fit its prop: small props stand on a little table, not on the floor.
- Lines are short, spoken and funny. British English. Every lie is on purpose. No accidents, no coincidences.
"""

PARTS = """WHAT YOU CAN BUILD WITH (use nothing else)
- set: for each room, wall, trim and floor from {colours}; and 3 or 4 pieces of furniture from {furniture}.
- An exhibit's prop is a piece of furniture in its room, or one of these: {props}.
  At most 2 of these props in the first room, 3 in the second, 2 in the third. The body's prop is "victim".
- victim.look is one of {victims}.
- "now" is where each suspect waits: at most 2 to a room.
"""


def first(example: dict, theme: str, parts: dict[str, list[str]]) -> list[dict[str, str]]:
    lists = PARTS.format(**{k: ", ".join(v) for k, v in parts.items()})
    ask = (
        f"{RULES}\n{lists}\nEXAMPLE (a finished case):\n{json.dumps(example, ensure_ascii=False)}\n\n"
        f"Now write a NEW case. Setting: {theme}. Use a different killer, victim, weapon, secrets, lies "
        "and exhibits from the example, and do not reuse its tricks or sentences."
    )
    return [{"role": "user", "content": ask}]


def repair(problems: list[str]) -> dict[str, str]:
    notes = "\n".join(f"- {p}" for p in problems[:25])
    return {
        "role": "user",
        "content": f"The checker found these problems:\n{notes}\n\nFix the story, not only the "
        "labels: the words must agree with the data. Reply with the whole corrected JSON object only.",
    }
