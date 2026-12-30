"""When is an objection only a matter of taste? The AI readers are not the same twice: ask again, and one of them will find a
new word it does not care for in a line it has already passed. If that could sink a case, only the blandest would be left.

So at the last reading, and only then, a complaint about wording is let go if the readers have already passed that very line
and nobody has ever called it that before. A hole, a contradiction, a spoiler or bad grammar always counts, however late.
"""

from __future__ import annotations

TASTE = ("obscure", "out of place")
Turn = tuple[dict[str, str], dict[str, str]]  # what was objected to, and every line as it was then


def kind(why: str) -> str:
    return why.partition(":")[0].strip().lower()


def add(found: dict[str, str], more: dict[str, str]) -> None:
    """One complaint a line is enough, but a matter of taste must never hide a real fault."""
    for key, why in more.items():
        if key not in found or (kind(found[key]) in TASTE and kind(why) not in TASTE):
            found[key] = why


def only_taste(found: dict[str, str], words: dict[str, str], before: list[Turn]) -> bool:
    """True if every objection left is about wording that has already been read and passed."""

    def let_go(key: str, why: str) -> bool:
        if kind(why) not in TASTE or key not in words:
            return False
        if any(kind(old[key]) == kind(why) for old, _ in before if key in old):
            return False  # said twice, so it is not a whim
        return any(key not in old and then.get(key) == words[key] for old, then in before)

    return all(let_go(k, v) for k, v in found.items())
