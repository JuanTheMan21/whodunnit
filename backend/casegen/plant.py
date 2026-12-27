"""Plants one known hole in a good case, to measure what the judges catch.

Fifteen kinds of hole, each worded three ways. Wording 0 is for tuning the judges; 1 and 2 are only for the final
measurement. Every kind is a hole a model really made, or one that would let a player prove the wrong thing.
"""

from __future__ import annotations

from casegen.blanks import faults
from casegen.facts import saw_kind
from casegen.form import form, victim
from casegen.plan import Plan, clock

KINDS = [
    "proof_without_secret", "wrong_secret_proved", "wrong_secret_confessed", "wrong_motive_at_the_end",
    "slipped_out", "room_was_empty", "had_company", "quarrel_made_friendly", "friendly_made_quarrel",
    "false_sight_missing", "saw_somebody_after_all", "admits_too_early", "killer_admits_killing",
    "alibi_in_greeting", "wrong_way_to_die",
]  # fmt: skip


def _small(s: str) -> str:
    return s[:1].lower() + s[1:].rstrip(".")


def plant(kind: str, wording: int, p: Plan, words: dict[str, str]) -> tuple[str, str]:
    """(line to change, its new text)."""
    n = p.called
    v = victim(p)[0]
    k, a, b, c = (p.who(r) for r in "KABC")
    quiet = next(i for i in (a, b, c) if p.lies[i] != "where")  # says truly where they were
    place = "outside" if p.claims[quiet] == "outside" else p.names[p.claims[quiet]]
    cross = next(i for i in p.cast if p.said_last[i][1] == "trouble")
    kind_one = next(i for i in p.cast if p.said_last[i][1] == "friendly" and p.lies[i] != "last")
    saw_liar = next(i for i, t in p.lies.items() if t == "saw")
    alone = next(
        (i for i in p.cast if saw_kind(p, i) in ("nobody", "dark")), a
    )  # says nobody was seen
    secret = {i: _small(words[f"{i}.secret"]) for i in p.cast}
    texts: dict[str, tuple[str, list[str]]] = {
        "proof_without_secret": (f"{a}.proof", [
            f"A shopping list for {n[a]}: eggs, string, and more string.",
            f"{n[a]}'s old bus ticket, folded into a very small boat.",
            f"A birthday card for {n[a]}, signed by somebody's dog."]),
        "wrong_secret_proved": (f"{b}.proof", [
            f"{n[b]} stole the raffle prize, a ham, and ate it.",
            f"{n[b]} cannot read, and has bluffed for eleven years.",
            f"{n[b]} is married to two people, in two towns."]),
        "wrong_secret_confessed": (f"{c}.caught", [
            f"All right! I cheated at the pie contest, three years running, and {v} was going to tell!",
            f"Fine! I set fire to the old shed by mistake, and {v} was going to tell everybody!",
            f"Yes! I lost the holiday money on a snail race, and {v} was going to tell!"]),
        "wrong_motive_at_the_end": ("confession", [
            f"Yes, it was me! {v} still owed me money from a card game, and laughed about it!",
            f"I did it! {v} stole my song, my beautiful song, and never even said sorry!",
            f"Yes! {v} was going to marry my sister, and I could not bear the speeches!"]),
        "slipped_out": (f"{quiet}.where", [
            f"The {place}. Well, I did pop out for a few minutes.",
            f"The {place}, mostly. I went for a wander in the middle.",
            f"The {place}, until I got bored and left."]),
        "room_was_empty": (f"{b if p.lies[b] != 'where' else c}.where", [
            f"The {p.names[p.watched]}. All by myself, not another soul in there.",
            f"In the {p.names[p.watched]}. It was completely empty except for me.",
            f"The {p.names[p.watched]}, alone. I had the whole room to myself."]),
        "had_company": (f"{alone}.miss", [
            "Rubbish. Two people were standing beside me the whole time.",
            "Nonsense. I was holding somebody's hand when the lights went out.",
            "Silly. Three of us were singing together in the dark."]),
        "quarrel_made_friendly": (f"{cross}.last", [
            f"{clock(p.said_last[cross][0])}. A lovely chat. We laughed until we cried.",
            f"At {clock(p.said_last[cross][0])}. All smiles. {v} gave me a hug.",
            f"{clock(p.said_last[cross][0])}, and we got on like old friends."]),
        "friendly_made_quarrel": (f"{kind_one}.last", [
            f"{clock(p.said_last[kind_one][0])}. We shouted at each other. A horrible row.",
            f"At {clock(p.said_last[kind_one][0])}. {v} threatened me, and I threatened back.",
            f"{clock(p.said_last[kind_one][0])}. Furious, the pair of us. Doors were slammed."]),
        "false_sight_missing": (f"{saw_liar}.saw", [
            "Nothing whatsoever. It was dark, that's what dark means.",
            "I had my eyes shut and my fingers in my ears.",
            "Not a thing. I was thinking about soup."]),
        "saw_somebody_after_all": (f"{alone}.saw", [
            "Somebody ran past me, breathing hard. I felt their sleeve.",
            "I heard two voices arguing, very close, and then a thump.",
            "A tall shape crept by me, holding something heavy."]),
        "admits_too_early": (f"{a}.hello", [
            f"Detective! Before you ask, yes, I {secret[a]}.",
            "Hello. I may as well say it now: I am going to lie to you.",
            f"Ah, Detective. {v} knew that I {secret[a]}."]),
        "killer_admits_killing": (f"{k}.caught", [
            f"Fine, I was lying. I was alone with {v}, and I hit him.",
            f"All right, that was false. I was busy finishing off {v}.",
            f"Yes, I lied. {v} had it coming, and I made sure of it."]),
        "alibi_in_greeting": (f"{k}.hello", [
            "Detective! I was with two others the whole time, just so you know.",
            "Hello. Everybody saw me when the lights went out, so don't look at me.",
            "Evening. I was chatting with a friend through the entire blackout."]),
        "wrong_way_to_die": (f"{c}.hello", [
            f"Awful, Detective. Poor {v}, poisoned at his own supper.",
            f"Detective! Who would strangle poor {v} with a scarf?",
            f"Dreadful. {v}, stabbed in the back like that."]),
    }  # fmt: skip
    key, choices = texts[kind]
    text = choices[wording]
    word = next((m for m in form(p)[key].must if m.lower() not in text.lower()), None)
    # keep the words the form demands, so the hole is only in the meaning
    return key, f"{text} And mind the {word}." if word else text


def seen_by_code(p: Plan, words: dict[str, str], key: str) -> bool:
    """Would the form's own rules have stopped this line already?"""
    return key in faults(form(p), words)
