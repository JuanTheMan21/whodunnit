"""The planner's box of parts: weapons, alibis and clues whose facts are already worked out and always agree."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Weapon:
    word: str  # what everybody calls it; also the prop the game draws, unless prop says otherwise
    mark: str  # what it leaves on a victim
    has: str  # the feature that leaves that mark, as a player can see it
    looks: str  # why an innocent one looks guilty
    really: str  # what that turns out to be


WEAPONS: dict[str, Weapon] = {
    "candlestick": Weapon(
        "candlestick", "a neat square bruise", "a heavy square base", "a red smear", "candle wax"
    ),
    "trophy": Weapon(
        "trophy",
        "letters printed backwards",
        "raised letters round the rim",
        "a red smear",
        "lipstick",
    ),
    "clock": Weapon(
        "clock",
        "a row of tiny square dents",
        "a rim of brass teeth",
        "cracked glass",
        "an old crack",
    ),
    "wrench": Weapon(
        "wrench",
        "a bruise shaped like a horseshoe",
        "a wide open jaw",
        "a red smear",
        "chilli sauce",
    ),
    "umbrella": Weapon(
        "umbrella",
        "one deep round dent",
        "a heavy brass ball for a handle",
        "a red stain",
        "beetroot",
    ),
    "vase": Weapon(
        "vase",
        "a curved cut and a flake of blue glaze",
        "a chipped blue rim",
        "a fresh chip",
        "a chip as old as the vase",
    ),
    "pan": Weapon(
        "frying pan", "a perfect circle", "a flat round base", "a red smear", "tomato sauce"
    ),
    "oar": Weapon(
        "oar",
        "a long flat bruise and a splinter of green paint",
        "a long green blade",
        "a red smear",
        "boat paint",
    ),
    "statue": Weapon(
        "statue",
        "the print of a tiny pair of feet",
        "two tiny stone feet",
        "a red smear",
        "nail varnish",
    ),
    "guitar": Weapon(
        "guitar", "six thin lines side by side", "six steel strings", "a red smear", "jam"
    ),
    "spade": Weapon(
        "spade", "a straight cut with grit in it", "a sharp gritty edge", "a red stain", "rust"
    ),
    "teapot": Weapon(
        "teapot",
        "a small round burn and a flower-shaped bruise",
        "a flower moulded on the side",
        "a red stain",
        "rosehip tea",
    ),
    "lantern": Weapon(
        "lantern",
        "a bruise like the bars of a cage",
        "a cage of iron bars",
        "a red smear",
        "ketchup",
    ),
    "extinguisher": Weapon(
        "fire extinguisher",
        "a round dent and a smear of white foam",
        "a round base, still dripping white foam",
        "a dent",
        "a dent as old as the paint",
    ),
}

# Why a false weapon cannot be the one. {has} is the real weapon's mark, which this one could never leave.
CLEARS = [
    "nothing on it could leave {mark}",
    "it is screwed to its stand, and the screws are rusted solid",
    "it is chained to the wall, and the chain is far too short",
]

# Why exactly two people could have used the real one. {a} and {b} are names.
REACH = [
    "it was locked in its case, there are only two keys, and {a} and {b} have them",
    "it was back in a cabinet with a number lock, and only {a} and {b} were ever told the number",
    "it was kept in a locked chest, and only {a} and {b} have a key to it",
    "it was put back in its locked cupboard, wiped clean, and only {a} and {b} can open that cupboard",
]

# How an alibi is known. prop: what the game draws. All of these work in the dark.
WATCHERS = {
    "camera": [
        ("camera", "a camera that can see in the dark filmed the whole {room} all evening"),
    ],
    "recording": [
        ("radio", "a radio that was left recording picked up every sound in the {room}"),
    ],
}

# A "saw" lie names a thing or a stranger; the exhibit is something that makes it impossible.
# claim: what they say they saw or heard. fact: why that cannot be. prop: what the game draws.
FALSE_SIGHTS = [
    ("stranger", "a stranger's face at the far side of the room, clear as day", "letter",
     "an optician's letter: {name} cannot see past the end of their own arm, even with glasses"),
    ("music", "music playing on the old radio, loud and clear", "radio",
     "the radio has no batteries in it and its wire was cut a week ago"),
    ("bell", "the clock striking the hour, all the way through", "clock",
     "the clock's bell was taken out for repair on Monday, and the empty hook is there to see"),
    ("whistle", "somebody whistling a tune, outside in the passage", "letter",
     "a doctor's letter from this week: {name} can hear nothing softer than a shout until the treatment ends"),
    ("light", "a torch moving about across the room", "toolbox",
     "the only torch in the building is locked in the toolbox, with its batteries out"),
]  # fmt: skip

# How a person who was awake and busy gets caught by the minute they did something.
STAMPS = [
    (
        "collection",
        "a clockwork box that stamps the exact time on every slip of paper posted in it",
    ),
    (
        "ledger",
        "a signing book with a clockwork stamp that prints the exact time beside every name",
    ),
]

# A dated note in the victim's own hand. prop: what the game draws.
NOTES = [
    ("letter", "a note in {victim}'s writing"),
    ("diary", "a page of {victim}'s own diary"),
]
