"""Who gets killed. How each one is drawn is LOOKS in web/toon/src/cast.js."""

from __future__ import annotations

import random
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from casegen.plan import Plan

# Name, role and pronoun, by what the victim looks like.
VICTIMS: dict[str, list[tuple[str, str, str]]] = {
    "santa": [
        ("Old Noel", "Plays Santa every year", "he"),
        ("Uncle Barnaby", "Hired as Santa", "he"),
    ],
    "chef": [
        ("Chef Marrow", "Famous for one soup", "he"),
        ("Chef Basil Thyme", "Cooks, and shouts", "he"),
    ],
    "mayor": [
        ("Mayor Plumley", "Mayor, for now", "he"),
        ("Lord Crumb", "Owns nearly everything", "he"),
        ("Sir Percy Vane", "Rich, and says so", "he"),
    ],
    "captain": [
        ("Captain Rook", "In charge, loudly", "he"),
        ("Commodore Finch", "Retired, but nobody told him", "he"),
    ],
    "explorer": [
        ("Professor Quill", "Has been everywhere twice", "he"),
        ("Major Thorne", "Explorer and show-off", "he"),
    ],
    "astronaut": [
        ("Commander Vega", "Runs the crew", "she"),
        ("Commander Pike", "Goes by the book", "he"),
    ],
    "countess": [
        ("Countess Olga", "Old money, sharp ears", "she"),
        ("Dame Hettie", "Has met everyone", "she"),
    ],
    "banker": [
        ("Mr Goldby", "Lends, and remembers", "he"),
        ("Sir Rupert Penny", "Counts everything twice", "he"),
    ],
    "diva": [
        ("Madame Trill", "Sings, and is adored", "she"),
        ("Miss Coco Vale", "A star, by her own account", "she"),
    ],
    "professor": [
        ("Doctor Pringle", "Studies people", "he"),
        ("Professor Moss", "Writes everything down", "he"),
    ],
    "critic": [
        ("Mr Sharpe", "Reviews things, badly", "he"),
        ("Hugo Bland", "Impressed by nothing", "he"),
    ],
}
# Guests who could turn up in any place, on top of the ones who belong there.
ANYWHERE = ("countess", "banker", "diva", "professor", "critic")


def victim(p: Plan) -> tuple[str, str, str]:
    """Name, role, and "he" or "she"."""
    return random.Random(p.seed).choice(VICTIMS[p.victim_look])
