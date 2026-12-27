"""The eight exhibits of a case, and the free hints for near misses. Every fact in them comes from the plan."""

from __future__ import annotations

from casegen.facts import proof_at, seen_by
from casegen.form import victim
from casegen.gadgets import WEAPONS
from casegen.plan import Plan, clock


def cap(s: str) -> str:
    return s[:1].upper() + s[1:]


def end(s: str) -> str:
    """One tidy sentence, however the model finished it."""
    s = cap(s.strip())
    return s if s[-1:] in ".!?\"'" else s + "."


def exhibits(p: Plan, w: dict[str, str], n: dict[str, str]) -> dict[str, dict]:
    v, _, he = victim(p)
    his = "his" if he == "he" else "her"
    at, k, a, b, c = clock(p.moment), *(p.who(r) for r in "KABC")
    real = WEAPONS[p.weapons[0]]
    room = {e: r for e, (r, _) in p.exhibits.items()}
    note = lambda i: end(w[f"{i}.proof"])  # noqa: E731
    said = {i: end(w[f"{i}.{p.lies[i]}"]) for i in p.cast}
    listed = " ".join(f"{n[i]}: {w[f'{i}.word']}." for i in p.cast)
    x: dict[str, dict] = {
        "BODY": {"kind": "body", "name": v, "text": f"One blow to the head. It has left {real.mark}. {cap(his)} watch "
                 f'stopped when {he} fell, at {at}. In {his} pocket is a list. "{listed}"'},
        "WEAPON0": {"kind": "weapon", "name": f"The {real.word}", "word": real.word, "reach": list(p.reach),
                    "guilty": f"It has {real.has}",
                    "text": f"It has {real.has}. {cap(p.why_reach.format(a=n[p.reach[0]], b=n[p.reach[1]]))}."},
    }  # fmt: skip
    for e, key, why in zip(("WEAPON1", "WEAPON2"), p.weapons[1:], p.clears, strict=True):
        g = WEAPONS[key]
        clear = cap(why.format(mark=real.mark))
        x[e] = {"kind": "weapon", "name": f"The {g.word}", "word": g.word, "guilty": f"There is {g.looks} on it",
                "clear": clear, "text": f"There is {g.looks} on it. It is only {g.really}. {clear}."}  # fmt: skip
    x["WEAPON1"]["text"] += f" Under it, a note. {note(k)}"
    x["WEAPON2"]["text"] += f" Under it, a note. {note(a)}"

    how, _, does = p.watcher
    both = f"At {at}, {n[b]} and {n[c]} are both there"
    watch = {"kind": "lie", "how": how, "places": {b: p.watched, c: p.watched},
             "name": "The camera" if how == "camera" else "The recording",
             "text": f"{cap(does.format(room=p.names[p.watched]))}. {both}."}  # fmt: skip
    if p.shape == "dropped_in":
        proof = "Nobody else comes in until the lights do"
        watch |= {"breaks": f"{k}.where", "denies": p.watched, "proof": proof,
                  "so": f"Only {n[b]} and {n[c]} were in the {p.names[p.watched]}. {n[k]} never was."}  # fmt: skip
        watch["text"] += f" {proof}."
    elif p.shape == "fast_asleep":
        proof = f"{n[b]} is snoring from start to finish"
        watch |= {
            "breaks": f"{b}.saw",
            "proof": proof,
            "so": f"{n[b]} slept straight through {at}, and can't have noticed anybody.",
        }
        watch["text"] = watch["text"][:-1] + f", and {proof}. {note(b)}"
    else:
        watch |= {"breaks": f"{b}.where", "proof": both,
                  "so": f"{n[b]} was in the {p.names[p.watched]} the whole time, not the {p.names[p.other]}."}  # fmt: skip
        watch["text"] += f" {note(b)}"
    x["WATCH"] = watch

    out = a if p.shape == "dropped_in" else k
    x["DOOR"] = {"kind": "lie", "how": "barrier", "closed": True, "denies": "outside", "breaks": f"{out}.where",
                 "name": "The way out", "proof": cap(p.sealed), "text": f"{cap(p.sealed)}.",
                 "so": f"Nobody has gone out, and nobody has come in. {n[out]} was inside."}  # fmt: skip
    if p.stamp:
        proof = f"{n[a]}'s, at {clock(p.moment + 2)}"
        x["STAMP"] = {"kind": "lie", "how": "stamp", "denies": p.watched, "breaks": f"{a}.where", "name": "The time stamp",
                      "proof": proof, "text": f"{cap(p.stamp[1])}. The last one is {proof}, while the lights were still out.",
                      "so": f"{n[a]} was in the {p.names[p.other]} in the dark, not the {p.names[p.watched]}."}  # fmt: skip
    f = p.liar("last")
    t = clock(p.last[f][0])
    own = "Own up by midnight, I said, or I tell them all." if f == a else note(f)
    x["NOTE"] = {"kind": "lie", "how": "note", "breaks": f"{f}.last", "name": f"{v}'s note", "proof": f"Told {n[f]} at {t}",
                 "text": f'{cap(p.note[1].format(victim=v))}. "Told {n[f]} at {t}. {own}"',
                 "so": f"They last spoke at {t}, not {clock(p.said_last[f][0])}, and it was not friendly."}  # fmt: skip
    if p.sight:
        s = p.liar("saw")
        fact = cap(p.sight[3].format(name=n[s]))
        x["SIGHT"] = {"kind": "lie", "how": "state", "breaks": f"{s}.saw", "name": f"The {p.sight[2]}", "proof": fact,
                      "text": f"{fact}." if s == a else f"{fact}. With it is a scrap of paper. {note(s)}", "so": f"So {n[s]} made it up."}  # fmt: skip
    for e, e_ in x.items():
        e_ |= {"room": room[e], "prop": p.exhibits[e][1]}
        if e_["kind"] == "lie":
            e_["line"] = said[e_["breaks"].split(".")[0]]
    return x


def near(p: Plan, n: dict[str, str]) -> dict[str, str]:
    """Free hints, for every pairing that touches the truth without breaking a lie."""
    at, out = clock(p.moment), {}
    for i in p.cast:
        lie, home = p.lies[i], proof_at(p, i)
        if i in (p.who("B"), p.who("C")) and not (p.shape == "wrong_room" and i == p.who("B")):
            out[f"{i}.where|WATCH"] = f"This backs {n[i]} up: in the {p.names[p.watched]} at {at}."
        if (seen := seen_by(p, i)) and lie != "saw":
            out[f"{i}.saw|WATCH"] = f"That's true. {n[seen]} was there."
        out[f"{i}.last|BODY"] = (
            f"{n[i]} is on the list, so there is a secret. This doesn't show when they last spoke."
        )
        for t in ("where", "last", "saw"):
            if t != lie and home[:6] != "WEAPON" and t != "saw":
                out.setdefault(
                    f"{i}.{t}|{home}",
                    "This shows a secret, but this answer is true. Which answer does it break?",
                )
    k, a = p.who("K"), p.who("A")
    for i, e in ((k, "WEAPON1"), (a, "WEAPON2")):
        out[f"{i}.where|{e}"] = f"This is what {n[i]} was hiding. It doesn't show where {n[i]} was."
        out[f"{i}.last|{e}"] = (
            "So that is what they argued about. That answer is true."
            if p.said_last[i][1] == "trouble"
            else f"This is what {n[i]} was hiding. It doesn't show when they last spoke."
        )
    for i in p.reach:
        out[f"{i}.where|WEAPON0"] = (
            f"{n[i]} could have opened it, but so could one other person. This doesn't show a place."
        )
    if p.shape == "fast_asleep":
        out[f"{a}.where|WATCH"] = f"You can't hear {n[a]} on it. But being quiet doesn't prove it."
    if p.sight and p.liar("saw") in (p.who("B"), p.who("C")):
        out[f"{p.liar('saw')}.saw|WATCH"] = (
            "It shows who was there, but not what they saw or heard."
        )
    return out
