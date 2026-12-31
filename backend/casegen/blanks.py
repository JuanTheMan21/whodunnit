"""One blank of the form, and the rules code can check about what was written in it."""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Blank:
    ask: str
    most: int  # words
    must: tuple[str, ...] = ()
    ban: tuple[str, ...] = ()


def tidy(text: object, key: str = "") -> str:
    """One line, plain dashes and quotes, so the voices and the screen read it the same way."""
    s = " ".join(str(text).split())
    for a, b in {
        " \u2014 ": ", ",
        "\u2014": ", ",
        "\u2013": "-",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
    }.items():
        s = s.replace(a, b)
    # a semicolon stands between two whole sentences
    s = re.sub(r"\s*;\s*(\w)", lambda m: f". {m[1].upper()}", s)
    if key.endswith(".secret"):  # the board puts "He" or "She" in front of it
        s = re.sub(r"^(he|she|they)\s+", "", s, flags=re.I)
        s = s[:1].upper() + s[1:]
    return " ".join(re.sub(r"([.!?]) ?,", r"\1", s).split())


# Words a sentence is held together with. In the hand-made cases they are a third of every line or more; in a line
# like "9:17 last. We argued." or "He burned old aqueduct for insurance" they are missing, and it is hard to follow.
SMALL = frozenset(
    ["the", "a", "an", "i", "my", "me", "you", "your", "he", "she", "it", "we", "they", "his", "her", "its", "our", "their", "this", "that", "was", "is", "were", "am", "are", "be", "been", "had", "have", "has", "did", "do", "does", "and", "but", "or", "so", "to", "of", "in", "on", "at", "with", "for", "from", "by", "not", "no", "as", "if", "who", "what", "when", "where", "there", "then", "than", "nobody", "somebody", "never", "i'm", "i've", "i'd", "it's", "that's", "didn't", "don't", "couldn't", "wasn't", "isn't", "can't", "she'd", "he'd", "him", "them", "all", "up", "out", "down", "off"]
)  # fmt: skip
JOINED = re.compile(r"\b(and|but|so|then|while|when|because|who|which|that|after|before|until|as|to|[a-z]+ing)\b", re.I)  # fmt: skip
WHOLE = (".where", ".last", ".secret", ".proof")


def clipped(key: str, text: str) -> str:
    """Why this reads like a telegram, or nothing."""
    words = re.findall(r"[a-z']+", text.lower())
    if ";" in text:
        return "has a semicolon; use a plain sentence"
    least = (
        0.33 if key.endswith((".where", ".last")) else 0.26
    )  # a written note may be shorter than speech
    if len(words) >= 6 and sum(w in SMALL for w in words) / len(words) < least:
        return "reads like a telegram; put the small words back (the, a, my, his, was)"
    if key.endswith((".secret", ".proof")) and "," in text and not JOINED.search(text):
        return "is two things with only a comma between them; join them with a word like and"
    if key.endswith((".where", ".last")):
        if re.search(r"(^|[.!?] )(\d+:\d\d( last)?|[A-Z][a-z]+)\.", text):
            return "has a one-word sentence; say it the way people talk"
        if key.endswith(".where") and not re.search(r"\b(I|I'm|I've|my|me)\b", text):
            return "must be a whole sentence about themselves, with the word I"
    if key.endswith(".last") and not re.search(
        r"\blast (argued|quarrelled|rowed|fought|shouted|time|spoke|talk|talked|saw|words|word|chat|conversation|met)\b|\b(spoke|talked|chatted)\b.*\blast\b",
        text,
        re.I,
    ):
        return 'must say "last" plainly, as in "the last time" or "we last spoke"'
    return ""


PADDING = re.compile(
    r"\b(?:very|really|completely|extremely|dreadfully|deeply|indeed|truly|absolutely|totally|right (?:now|here|deep)|at all)\b", re.I
)  # fmt: skip


def adrift(text: str, place: str) -> bool:
    """ "Checking the Camp medical logs" does not say anybody was in the Camp, so it is no alibi."""
    said = re.search(rf"(\b(?:in|on|at|inside) the )?\b{re.escape(place)} ([a-z]+)", text)
    if not said or said[1] or said[2] in SMALL or re.search(r"(ing|ed|ly)$", said[2]):
        return False
    return said[2] not in ("kept", "held", "floor")


def blurred(words: dict[str, str], keys: list[str]) -> dict[str, str]:
    """Three secrets about the same thing or the same person cannot be told apart. The first may keep it."""
    seen: dict[str, list[str]] = {}
    for key in keys:
        for w in set(re.findall(r"[a-z]{5,}", str(words.get(key, "")).lower())) - SMALL:
            seen.setdefault(w, []).append(key)
    return {
        key: f'is about "{w}", like two other secrets here; make it a different wrong, done to somebody else'
        for w, where in seen.items()
        if len(where) > 2
        for key in where[1:]
    }


NARRATED = ("tagline", "place", "habit")
SPOKEN = (".hello", ".where", ".last", ".saw", ".caught", ".miss", "confession")


EARLY = ("job", "hello", "where", "last", "saw", "miss")


def _told_early(i: str, words: dict[str, str], form_: dict, out: dict) -> dict[str, str]:
    """The word on the victim's list must be explained by the evidence, and by nothing a player hears before it."""
    word = words[f"{i}.word"].lower()
    stem = word[: max(4, len(word) - 2)]
    has = lambda key: stem in str(words.get(key, "")).lower()  # noqa: E731
    bad = {
        f"{i}.{k}": f'uses "{word}", which would give the secret away before anybody has found it'
        for k in EARLY
        if f"{i}.{k}" in form_ and has(f"{i}.{k}")
    }
    for k in ("secret", "proof"):
        if f"{i}.{k}" in form_ and not has(f"{i}.{k}"):
            bad[f"{i}.{k}"] = f'must contain the word "{word}"'
    return {k: v for k, v in bad.items() if k not in out}


def faults(form_: dict[str, Blank], words: dict[str, str]) -> dict[str, str]:
    """Blank -> what is wrong with it. Everything here can be mended one blank at a time."""
    out: dict[str, str] = {}
    for key, b in form_.items():
        text = words.get(key)
        if not isinstance(text, str) or not text.strip():
            out[key] = "is empty"
            continue
        low = f" {re.sub(r'[^a-z0-9: ]', ' ', text.lower())} "
        if (count := len(text.split())) > b.most:
            out[key] = f"is {count} words; the most is {b.most}"
        elif missing := [m for m in b.must if m.lower() not in text.lower()]:
            out[key] = f'must contain "{missing[0]}"'
        elif banned := [x for x in b.ban if re.search(rf"\b{re.escape(x.lower())}", low)]:
            out[key] = f'must not mention "{banned[0]}"'
        elif key.endswith(".word") and not re.fullmatch(r"[A-Z]{3,12}", text):
            out[key] = "must be one plain word in capitals"
        elif key in NARRATED and re.search(r"\b(I|me|my|we|us)\b", text):
            out[key] = "is the narrator speaking, so it must not say I, me, my, we or us"
        elif key.endswith(SPOKEN) and re.search(
            r"(^|\s)['\"][A-Z]|[,.?!]['\"](\s|$)|,? (she|he) said,", text
        ):
            out[key] = "must be only the words spoken aloud, with no quote marks and no description"
        elif re.search(r"\b(the|a|an|and|or|of|to|for|from|with|their)[.!?\"']*$", text):
            out[key] = "stops in the middle of a sentence"
        elif key.endswith(".job") and not re.match(r"[A-Za-z]+s\b", text):
            out[key] = 'must start with a verb like "Sells" or "Paints"'
        elif key.endswith(".doing") and re.search(r"\b(I|my|me)\b", text):
            out[key] = "is said about them, not by them, so it must not say I, my or me"
        elif key.endswith(WHOLE) and (why := clipped(key, text)):
            out[key] = why
        elif len(PADDING.findall(text)) > 1:
            out[key] = "is padded with words like very, right now or indeed; say it in fewer words"
        elif key.endswith(".where") and len(b.must) > 1 and adrift(text, b.must[1]):
            out[key] = f"must say plainly that they were in the {b.must[1]}"
        elif re.search(r"[{}\[\]<>_*]", text):
            out[key] = "must be plain words, without symbols"
    for key in form_:
        if key.endswith(".word") and key not in out:
            out |= _told_early(key.split(".")[0], words, form_, out)
    same = blurred(words, [k for k in form_ if k.endswith(".secret")])
    out |= {k: why for k, why in same.items() if k not in out}
    said = [words.get(k, "") for k in form_ if k.endswith(".word")]
    for key in form_:
        if key.endswith(".word") and key not in out and said.count(words[key]) > 1:
            out[key] = "is the same as somebody else's word"
    return out


def widen(bad: dict[str, str], blanks: dict, words: dict[str, str]) -> dict[str, str]:
    """If a secret is hard because of its word in capitals, that word has to go, and so has every line built on it."""
    out = dict(bad)
    for key, why in bad.items():
        i, _, what = key.partition(".")
        word = words.get(f"{i}.word", "").lower()
        if what == "secret" and word and word in why.lower():
            out[f"{i}.word"] = f"may be too hard ({why}); choose an everyday word"
            for k in ("proof", "caught"):
                out.setdefault(f"{i}.{k}", "must fit the new word and the new secret")
    return {k: why for k, why in out.items() if k in blanks}
