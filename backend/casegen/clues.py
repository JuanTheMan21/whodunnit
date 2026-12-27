"""The eight exhibits of a case. Every fact in them comes from the plan, as words for the player and as plain data for the
solver in web/toon/src/fair.js, which never sees the plan."""

from __future__ import annotations

from casegen.facts import proof_at
from casegen.form import victim
from casegen.patterns import UNSEALED
from casegen.plan import Plan, clock
from casegen.weapons import WEAPONS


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
    fell = f"{cap(he)} died on the spot."
    watch = f"{cap(his)} watch stopped as {he} fell, at {clock(p.moment)}."
    if p.shape == "moved":
        fell = f"{cap(his)} heels are scraped, and the glass of {his} watch is missing."
        watch = f"The watch stopped at {clock(p.moment)}."
    if p.fast:
        watch += f" A repair ticket on the strap says: RUNS {p.fast} MINUTES FAST."
    x = {"kind": "body", "name": v, "text": f"One blow to the head left {WEAPONS[p.weapons[0]].mark}. {fell} {watch} In {his} "
         f'pocket is a list{" of code names" if code else ""}. "{listed}"'}  # fmt: skip
    if p.shape != "moved":
        x["killedIn"] = p.scene
    if p.fast:
        x["reallyAt"] = clock(p.real)
    if code:
        x["aliases"] = {p.aliases[i]: w[f"{i}.word"] for i in p.cast}
    return x


def _weapons(p: Plan, w: dict[str, str], n: dict[str, str]) -> dict[str, dict]:
    v = victim(p)[0]
    k, a = p.who("K"), p.who("A")
    real = WEAPONS[p.weapons[0]]
    text = f"It has {real.has}."
    x = {
        "kind": "weapon",
        "name": f"The {real.word}",
        "word": real.word,
        "guilty": f"It has {real.has}",
    }
    if p.pattern == "two_lists":
        x["reach"] = list(p.reach)
        text += f" {cap(p.why_reach.format(a=n[p.reach[0]], b=n[p.reach[1]]))}."
    elif p.pattern == "code":
        x["lentTo"] = p.aliases[k]
        text += f" It was locked in a cupboard at supper, and there is one key. {v}'s key book says: lent to {p.aliases[k]} tonight, not given back."
    else:
        text += f" {cap(p.why_reach)}."
    if p.pattern == "stain":
        x["stain"] = p.stains[0]
        text += f" It is wet with {p.stains[0]} where you would hold it, so whoever swung it got some on their hands."
    if p.shape == "moved":
        x["killedIn"] = p.crime
        text += f" Under it is the missing glass from {v}'s watch."
    out = {"WEAPON0": x | {"text": text}}
    for e, key, which, i, stain in zip(
        ("WEAPON1", "WEAPON2"), p.weapons[1:], p.clears, (k, a), p.stains, strict=True
    ):
        it = WEAPONS[key]
        clear = it.clears[which]
        text = f"There is {it.looks} on it. It is only {it.really}. {clear}."
        out[e] = {"kind": "weapon", "name": f"The {it.word}", "word": it.word, "guilty": f"There is {it.looks} on it", "clear": clear}  # fmt: skip
        if proof_at(p, i) == e:
            text += f" Under it, a note. {end(w[f'{i}.proof'])}"
        if p.pattern == "stain":
            out[e]["stained"] = {i: stain}
            text += f" Beside it: {n[i]}'s handkerchief, wet with {stain}."
        out[e]["text"] = text
    return out


def _watch(p: Plan, n: dict[str, str], note) -> dict:
    k, b, c = (p.who(r) for r in "KBC")
    at, room = clock(p.moment), p.names[p.watched]
    how, _, does = p.watcher
    both = f"At {at}, {n[b]} and {n[c]} are both there"
    old = f"Beside it, an old {'reel' if how == 'camera' else 'tape'} with a label. {note(b)}"
    x = {"kind": "lie", "how": how, "places": {b: p.watched, c: p.watched}, "name": "The camera" if how == "camera" else "The recording"}  # fmt: skip
    does = cap(does.format(room=room))
    alone = "Nobody else comes in until the lights do"
    if p.shape == "dropped_in":
        return x | {"breaks": f"{k}.where", "denies": p.watched, "proof": alone, "text": f"{does}. {both}. {alone}.",
                    "so": f"Only {n[b]} and {n[c]} were in the {room}. {n[k]} never was."}  # fmt: skip
    if p.shape == "wrong_room":
        return x | {"breaks": f"{b}.where", "proof": both, "text": f"{does}. {both}. {old}",
                    "so": f"{n[b]} was in the {room} the whole time, not the {p.names[p.other]}."}  # fmt: skip
    if p.shape == "early":
        came = clock(p.real - 16)
        proof = f"At {at}, {n[b]}, {n[c]} and {n[k]} are all there"
        return x | {"breaks": f"{b}.where", "denies": p.watched, "proof": proof, "places": x["places"] | {k: p.watched},
                    "earlier": {b: p.watched, c: p.watched}, "so": f"{n[b]} was in the {room}, not the {p.names[p.other]}.",
                    "text": f"{does}. {proof}. {n[b]} and {n[c]} came in at {came}. {n[k]} came in at {clock(p.real + 9)}. {old}"}  # fmt: skip
    proof = f"{n[b]} has fallen asleep and is snoring"
    return x | {"breaks": f"{b}.saw", "proof": proof, "text": f"{does}. {both}, and {proof}. {old}",
                "so": f"{n[b]} slept straight through {at}, and can't have noticed anybody."}  # fmt: skip


def _stamp(p: Plan, n: dict[str, str], note) -> dict:
    a, claim = p.who("A"), p.names[p.watched]
    room = p.names[p.exhibits["STAMP"][0]]
    x = {
        "kind": "lie",
        "how": "stamp",
        "denies": p.watched,
        "about": a,
        "breaks": f"{a}.where",
        "name": "The time stamp",
    }
    if (
        p.shape == "fast_asleep"
    ):  # two minutes later: enough to break the lie, not enough for an alibi
        proof = f"{n[a]}'s, at {clock(p.moment + 2)}"
        said = f"The last one is {proof}, while the lights were still out."
    else:
        x["places"] = {a: p.exhibits["STAMP"][0]}
        proof = f"{n[a]}'s, at {clock(p.moment)}"
        said = f"The last one is {proof}, in the dark."
    if p.shape == "moved":  # the killer's alibi is perfect, for the room where it really happened
        k = p.who("K")
        x["places"][k] = x["twin"] = p.crime
        said = f"In the dark at {clock(p.moment)} it took {n[a]}'s. Its twin in the {p.names[p.crime]} took {n[k]}'s, the same minute."
        proof = f"at {clock(p.moment)} it took {n[a]}'s"
    if p.shape == "early":
        x["earlier"] = dict(x["places"])
        proof = f"{n[a]}'s is there at {clock(p.real)}, and again at {clock(p.moment)}"
        said = f"{proof}."
    text = f"{cap(p.stamp[1])}. {said}" + (
        f" Stuck to it, a note. {note(a)}" if proof_at(p, a) == "STAMP" else ""
    )
    return x | {
        "proof": proof,
        "text": text,
        "so": f"{n[a]} was in the {room} in the dark, not the {claim}.",
    }


def exhibits(p: Plan, w: dict[str, str], n: dict[str, str]) -> dict[str, dict]:
    v, _, _ = victim(p)
    k, a, b, c = (p.who(r) for r in "KABC")
    note = lambda i: end(w[f"{i}.proof"])  # noqa: E731
    x = {"BODY": _body(p, w, n), **_weapons(p, w, n), "WATCH": _watch(p, n, note)}
    if p.shape in UNSEALED:
        out = a if p.shape == "dropped_in" else k
        x["DOOR"] = {"kind": "lie", "how": "barrier", "closed": True, "denies": "outside", "breaks": f"{out}.where",
                     "name": "The way out", "proof": cap(p.sealed), "text": f"{cap(p.sealed)}.",
                     "so": f"Nobody has gone out, and nobody has come in. {n[out]} was inside."}  # fmt: skip
    if p.stamp:
        x["STAMP"] = _stamp(p, n, note)
    if p.spill:
        what, room = p.spill.split(" of ")[1], p.names[p.watched]
        proof = f"Only {n[b]} and {n[c]} were on the far side"
        x["SPILL"] = {"kind": "lie", "how": "barrier", "denies": p.watched, "breaks": f"{k}.where", "name": f"The spilled {what}",
                      "proof": proof, "so": f"Nobody got into the {room} in the dark, and {n[k]} was not in it.",
                      "text": f"As the lights failed, {p.spill} spilled right across the only way into the {room}. It has set without one footprint. {proof}."}  # fmt: skip
    f = p.noted
    t = clock(p.last[f][0])
    own = note(f) if proof_at(p, f) == "NOTE" else "Own up by midnight, I said, or I tell them all."
    x["NOTE"] = {"kind": "lie", "how": "note", "breaks": f"{f}.last", "name": f"{v}'s note", "proof": f"Told {n[f]} at {t}",
                 "text": f'{cap(p.note[1].format(victim=v))}. "Told {n[f]} at {t}. {own}"',
                 "so": f"They last spoke at {t}, not {clock(p.said_last[f][0])}, and it was not friendly."}  # fmt: skip
    if p.sight:
        s = p.seer
        fact = cap(p.sight[3].format(name=n[s]))
        more = f" With it is a scrap of paper. {note(s)}" if proof_at(p, s) == "SIGHT" else ""
        x["SIGHT"] = {"kind": "lie", "how": "state", "breaks": f"{s}.saw", "name": f"The {p.sight[2]}", "proof": fact,
                      "text": f"{fact}.{more}", "so": f"So {n[s]} made it up."}  # fmt: skip
    for e, e_ in x.items():
        e_ |= {"room": p.exhibits[e][0], "prop": p.exhibits[e][1]}
        if e_["kind"] == "lie":
            who = e_["breaks"].split(".")[0]
            e_["line"] = end(w[f"{who}.{p.lies[who]}"])
    return x
