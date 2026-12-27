"""The planner's box of clues whose facts are already worked out and always agree. The weapons are in weapons.py."""

from __future__ import annotations

# Why exactly two people could have used the real weapon. {a} and {b} are names.
REACH = [
    "it was locked in its case, there are only two keys, and {a} and {b} have them",
    "it lives in a cabinet with a number lock, and only {a} and {b} were ever told the number",
    "it was put back in its locked cupboard, wiped clean, and only {a} and {b} can open that cupboard",
    "it was behind glass, and the glass slides only for {a}'s key or {b}'s",
]
# Anybody could have used it, so the weapon alone says nothing about who.
OPEN = [
    "it lies out in the open, where anybody could pick it up",
    "nobody ever locks it away, so anybody could have taken it",
    "it stands where everybody walks past it, and no key ever touched it",
]
# A wet mess on the handle of the real weapon, and on the hands of whoever swung it.
STAINS = [
    "green paint",
    "blue ink",
    "yellow mustard",
    "purple jam",
    "silver polish",
    "orange marmalade",
]
# What the victim called people in private.
ALIASES = ["MAGPIE", "FOX", "OWL", "MOLE", "HERON", "BADGER", "WASP", "OTTER", "TOAD", "RAVEN"]
# Something that fell across the only way into a room as the lights failed.
SPILLS = ["a tin of varnish", "a pot of white paint", "a bucket of glue"]

# How an alibi is known: (prop, what it does). All of these work in the dark.
WATCHERS = {
    "camera": [
        ("camera", "a camera that can see in the dark filmed the whole {room} all evening"),
        ("camera", "somebody left a night camera running in the {room}, and it can see in the dark"),
        ("camera", "the {room} has a camera against thieves, and it can see in the dark"),
    ],
    "recording": [
        ("radio", "a radio that was left recording picked up every sound in the {room}"),
        ("radio", "somebody pressed Record on the {room} radio by mistake, and it never stopped"),
        ("radio", "the {room} radio records whatever it hears, and it was on all evening"),
    ],
}  # fmt: skip

# A "saw" lie names a thing or a stranger; the exhibit is something that makes it impossible.
# (what they say, why that cannot be, what the game draws)
FALSE_SIGHTS = [
    ("stranger", "a stranger's face at the far side of the room, clear as day", "letter",
     "an optician's letter: {name} cannot see anything more than an arm's length away, even with glasses"),
    ("music", "music playing on the old radio, loud and clear", "radio",
     "the radio has no batteries in it and its wire was cut a week ago"),
    ("bell", "the clock striking the hour, all the way through", "clock",
     "the clock's bell was taken out for repair on Monday, and the empty hook is there to see"),
    ("whistle", "somebody whistling a tune, outside in the passage", "letter",
     "a doctor's letter from this week: {name} can hear nothing softer than a shout until the treatment ends"),
    ("light", "a torch moving about across the room", "toolbox",
     "the only torch in the building is locked in the toolbox, with its batteries out"),
    ("smell", "a strong smell of pipe smoke, as if somebody had just walked by", "letter",
     "a doctor's letter from this week: {name} has lost all sense of smell, and it may never come back"),
    ("photo", "a bright flash, like somebody taking a photograph", "camera",
     "the only camera here has no flash and no film, and its shutter is jammed with sand"),
]  # fmt: skip

# How somebody who was awake and busy gets caught by the minute they did something.
STAMPS = [
    ("collection", "a clockwork box that stamps the exact time on every slip of paper posted in it"),
    ("ledger", "a signing book with a clockwork stamp that prints the exact time beside every name"),
]  # fmt: skip

# A dated note in the victim's own hand. prop: what the game draws.
NOTES = [("letter", "a note in {victim}'s writing"), ("diary", "a page of {victim}'s own diary")]
