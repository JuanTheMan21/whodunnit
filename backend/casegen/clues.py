"""The eight exhibits of a case. Every fact in them comes from the plan, as words for the player and as plain data for the
solver in web/toon/src/fair.js, which never sees the plan.

No exhibit but the victim's own list prints a suspect's name. `drawn` holds what the game must draw on the object."""

from __future__ import annotations

from casegen.facts import proof_at
from casegen.gadgets import NOISE, SPILLS, STAINS, a
from casegen.patterns import UNSEALED
from casegen.plan import Plan, clock
from casegen.victims import victim
from casegen.weapons import CLEARS, WEAPONS


def cap(s: str) -> str:
    return s[:1].upper() + s[1:]


def end(s: str) -> str:
    """One tidy sentence, however the model finished it."""
    s = cap(s.strip())
    return s if s[-1:] in ".!?\"'" else s + "."


def _body(p: Plan, w: dict[str, str], n: dict[str, str]) -> dict:
    v, _, he = victim(p)
    his = "his" if he == "he" else "her"
    code = p.pattern == "code"
    listed = " ".join(f"{p.aliases[i] if code else n[i]}: {w[f'{i}.word']}." for i in p.cast)
    real = WEAPONS[p.weapons[0]]
    watch = f"{cap(his)} watch stopped when {he} fell, at {clock(p.moment)}."
    if p.shape == "moved":
        watch = f"{cap(his)} heels are scraped, and the glass of {his} watch is missing. The watch stopped at {clock(p.moment)}."
    if p.fast:
        watch += f" A repair ticket on the strap says: RUNS {p.fast} MINUTES FAST."
    x = {"kind": "body", "name": v, "mark": {"text": real.mark, "shape": real.shape}, "text":
         f"There is a mark on {his} head. {real.mark}. {watch} In {his} pocket is a list"
         f'{" of code names" if code else ""}. "Tell at midnight. {listed}"'}  # fmt: skip
    if p.shape != "moved":
        x["killedIn"] = p.scene
    if p.fast:
        x["reallyAt"] = clock(p.real)
        x["times"] = [clock(p.real), clock(p.moment), clock(p.moment + p.fast)]
    if code:
        x["aliases"] = {p.aliases[i]: w[f"{i}.word"] for i in p.cast}
    return x


def _weapons(p: Plan, w: dict[str, str], n: dict[str, str]) -> dict[str, dict]:
    v = victim(p)[0]
    k = p.who("K")
    real = WEAPONS[p.weapons[0]]
    text = f"{real.part}."
    x = {"kind": "weapon", "name": f"The {real.word}", "word": real.word, "guilty": real.part,
         "part": {"text": real.part, "shape": real.shape}, "drawn": []}  # fmt: skip
    if p.pattern == "two_lists":
        x["reach"] = list(p.reach)
        text += f" {end(p.why_reach.format(a=n[p.reach[0]][0], b=n[p.reach[1]][0]))}"
    elif p.pattern == "code":
        x["lentTo"] = p.aliases[k]
        text += f" It was locked in a cupboard at supper, and there is one key. {v}'s key book says: lent to {p.aliases[k]} tonight, not given back."
    else:
        text += f" {end(p.why_reach)}"
    if p.pattern == "stain":
        x["stain"] = p.stains[0]
        x["drawn"].append(f"wet:{STAINS[p.stains[0]]}")
        text += f" It is wet with {p.stains[0]} where you would hold it, so whoever swung it had to wipe their hands."
    if p.shape == "moved":
        x["killedIn"] = p.crime
        x["drawn"].append("glass")
        text += f" Beside it is the missing glass from {v}'s watch."
    out = {"WEAPON0": x | {"text": text}}
    for e, key, detail, smear, i, stain in zip(
        ("WEAPON1", "WEAPON2"), p.weapons[1:], p.clearing, p.smears, (k, p.who("A")), p.stains, strict=True
    ):  # fmt: skip
        it = WEAPONS[key]
        clear, guilty = CLEARS[detail], "There is a red smear on it"
        text = f"{it.part}. {guilty}, but it is only {smear}. {clear}."
        out[e] = {"kind": "weapon", "name": f"The {it.word}", "word": it.word, "guilty": guilty, "clear": clear,
                  "part": {"text": it.part, "shape": it.shape}, "drawn": ["smear", detail]}  # fmt: skip
        if proof_at(p, i) == e:
            out[e]["drawn"].append("note")
            text += f' A note with it says: "{end(w[f"{i}.proof"])}"'
        if p.pattern == "stain":
            out[e]["stained"] = {i: stain}
            out[e]["drawn"].append(f"hanky:{STAINS[stain]}:{n[i][0]}")
            text += f" A handkerchief marked {n[i][0]}. is wet with {stain}."
        out[e]["text"] = text
    return out


def _watch(p: Plan, n: dict[str, str], note) -> dict:
    k, b, c = (p.who(r) for r in "KBC")
    at, room = clock(p.moment), p.names[p.watched]
    how, prop, does = p.watcher
    sign = {i: p.signs[i] for i in p.cast}
    both = f"At {at} it shows two people, one with {a(sign[b])} and one with {a(sign[c])}"
    x = {"kind": "lie", "how": how, "places": {b: p.watched, c: p.watched}, "name": {"camera": "The camera", "radio": "The recording", "phone": "The telephone"}[prop]}  # fmt: skip
    does = cap(does.format(room=room))
    old = ""
    if proof_at(p, b) == "WATCH":
        x["drawn"] = ["note"]
        old = f' A note on it says: "{note(b)}"'
    if p.shape == "dropped_in":
        alone = "Nobody else comes in until the lights do"
        return x | {"breaks": f"{k}.where", "denies": p.watched, "proof": alone, "text": f"{does}. {both}. {alone}.{old}",
                    "so": f"That is {n[b]} and {n[c]}. {n[k]} was never in the {room}."}  # fmt: skip
    if p.shape == "wrong_room":
        return x | {"breaks": f"{b}.where", "proof": both, "text": f"{does}. {both}.{old}",
                    "so": f"{cap(a(sign[b]))}: that is {n[b]}, in the {room}, not the {p.names[p.other]}."}  # fmt: skip
    if p.shape == "early":
        came, late = clock(p.real - 16), clock(p.real + 9)
        proof = f"At {at} it shows three people, with {a(sign[b])}, {a(sign[c])} and {a(sign[k])}"
        return x | {"breaks": f"{b}.where", "denies": p.watched, "proof": proof, "places": x["places"] | {k: p.watched},
                    "earlier": {b: p.watched, c: p.watched}, "later": {k: late}, "so": f"{cap(a(sign[b]))}: that is {n[b]}, in the {room}, not the {p.names[p.other]}.",
                    "text": f"{does}. {proof}. The first two came at {came} and never left. The last came at {late}.{old}"}  # fmt: skip
    noise = NOISE[sign[b]]
    proof = f"The other has {a(sign[b])}, and {noise} with every snore"
    return x | {"breaks": f"{b}.saw", "proof": proof, "so": f"{cap(a(sign[b]))}: that is {n[b]}, fast asleep at {at}. {n[b]} can't have noticed anybody.",
                "text": f"{does}. At {at} there are two people. One has {a(sign[c])}: {NOISE[sign[c]]}. {proof}.{old}"}  # fmt: skip


def _stamp(p: Plan, n: dict[str, str], note) -> dict:
    who, claim = p.who("A"), p.names[p.watched]
    room, mine = p.names[p.exhibits["STAMP"][0]], a(p.signs[p.who("A")])
    x = {"kind": "lie", "how": "stamp", "denies": p.watched, "about": who, "breaks": f"{who}.where", "name": "The time stamp"}  # fmt: skip
    signed = "People sign with a drawing."
    if p.shape == "fast_asleep":  # two minutes later: breaks the lie, but is no alibi
        proof = f"The last one is {mine}, at {clock(p.moment + 2)}"
        said = f"{proof}, while the lights were still out."
    else:
        x["places"] = {who: p.exhibits["STAMP"][0]}
        proof = f"The last one is {mine}, at {clock(p.moment)}"
        said = f"{proof}, in the dark."
    if p.shape == "moved":  # the killer's alibi is perfect, for the room where it really happened
        k = p.who("K")
        x["places"][k] = x["twin"] = p.crime
        said += f" Its twin in the {p.names[p.crime]} has {a(p.signs[k])}, the same minute."
    if p.shape == "early":
        x["earlier"] = dict(x["places"])
        proof = f"Somebody has drawn {mine} at {clock(p.real)}, and again at {clock(p.moment)}"
        said = f"{proof}."
    text = f"{cap(p.stamp[1])}. {signed} {said}"
    if proof_at(p, who) == "STAMP":
        x["drawn"] = ["note"]
        text += f' A note on it says: "{note(who)}"'
    return x | {"proof": proof, "text": text, "so": f"{cap(mine)}: that is {n[who]}, in the {room} in the dark, not the {claim}."}  # fmt: skip


def _note(p: Plan, n: dict[str, str], note) -> dict:
    f, v = p.noted, victim(p)[0]
    t = clock(p.last[f][0])
    _, name, text, proof, drawn = p.note
    proof = proof.format(t=t, v=v, i=n[f][0])
    own = note(f) if proof_at(p, f) == "NOTE" else "Own up by midnight, I said, or I tell them all."
    return {"kind": "lie", "how": "note", "breaks": f"{f}.last", "name": name.format(v=v), "proof": cap(proof), "drawn": [drawn] if drawn else [],
            "text": cap(text.format(v=v, proof=cap(proof), own=own)),
            "so": f"{n[f]} and {v} last spoke at {t}, not {clock(p.said_last[f][0])}, and it was a quarrel."}  # fmt: skip


def exhibits(p: Plan, w: dict[str, str], n: dict[str, str]) -> dict[str, dict]:
    k, who, b, c = (p.who(r) for r in "KABC")
    note = lambda i: end(w[f"{i}.proof"])  # noqa: E731
    x = {"BODY": _body(p, w, n), **_weapons(p, w, n), "WATCH": _watch(p, n, note)}
    if p.shape in UNSEALED:
        out = who if p.shape == "dropped_in" else k
        x["DOOR"] = {"kind": "lie", "how": "barrier", "closed": True, "denies": "outside", "breaks": f"{out}.where", "drawn": [p.seal],
                     "name": "The way out", "proof": cap(p.sealed), "text": f"{cap(p.sealed)}.",
                     "so": f"Nobody has gone out, and nobody has come in. {n[out]} was inside."}  # fmt: skip
    if p.stamp:
        x["STAMP"] = _stamp(p, n, note)
    if p.spill:
        what, room = SPILLS[p.spill].split(" of ")[1], p.names[p.watched]
        proof = (
            f"Only the people with {a(p.signs[b])} and {a(p.signs[c])} were already on the far side"
        )
        x["SPILL"] = {"kind": "lie", "how": "barrier", "denies": p.watched, "breaks": f"{k}.where", "name": f"The spilled {what}",
                      "proof": proof, "so": f"Nobody got into the {room} in the dark, and {n[k]} was not in it.",
                      "text": f"As the lights failed, {SPILLS[p.spill]} fell over, right across the only way into the {room}. It has set without one footprint. {proof}."}  # fmt: skip
    x["NOTE"] = _note(p, n, note)
    if p.sight:
        s = p.seer
        fact = cap(p.sight[3].format(i=n[s][0]))
        x["SIGHT"] = {"kind": "lie", "how": "state", "breaks": f"{s}.saw", "name": f"The {p.sight[2]}", "proof": fact,
                      "drawn": [p.sight[4]] if p.sight[4] else [], "text": f"{fact}.", "so": f"So {n[s]} made it up."}  # fmt: skip
        if proof_at(p, s) == "SIGHT":
            x["SIGHT"]["text"] += f' A scrap of paper with it says: "{note(s)}"'
            x["SIGHT"]["drawn"] = ["note"]
    for e, e_ in x.items():
        e_ |= {"room": p.exhibits[e][0], "prop": p.exhibits[e][1]}
        if e_["kind"] == "lie":
            liar = e_["breaks"].split(".")[0]
            e_["line"] = end(w[f"{liar}.{p.lies[liar]}"])
    return x
