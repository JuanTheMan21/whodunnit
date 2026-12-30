"""The planner's box of clues whose facts are already worked out and always agree. The weapons are in weapons.py.

A clue never prints a suspect's name: it shows the one thing they always wear, or their initial, so the player has to
look at people. And it never says a thing the game does not draw (DETAILS in web/toon/src/catalog.js).
"""

from __future__ import annotations

# What everybody in a case is known by, and the noise it makes. Those with no noise cannot be on a recording.
NOISE = {
    "whistle": "it toots", "money bag": "it clinks", "bunch of keys": "they jingle", "medal": "it rattles", "pearls": "they click",
    "gold chain": "it rattles", "headset": "it hums a tune", "bow tie": "", "red scarf": "", "white ruff": "", "satchel": "",
    "flowers": "", "yellow tie": "",
}  # fmt: skip
AT_THE_NECK = ("pearls", "bow tie", "red scarf", "white ruff", "flowers", "yellow tie", "gold chain")  # a beard hides these  # fmt: skip
UNDER_A_HELMET = ("whistle", "money bag", "bunch of keys", "satchel")  # all that a space suit leaves in sight  # fmt: skip


def a(sign: str) -> str:
    return sign if sign in ("pearls", "flowers") else f"a {sign}"


# Why exactly two people could have used the real weapon. {a} and {b} are initials.
REACH = [
    "it was locked in its case. There are only two keys, marked {a}. and {b}.",
    "it was locked in a cabinet. The list on the door says only {a}. and {b}. know the number",
    "it was put back in its locked cupboard, wiped clean. Only {a}. and {b}. are on the list for that cupboard",
    "it was behind glass. The glass opens only for the keys marked {a}. and {b}.",
]
# Anybody could have used it, so the weapon alone says nothing about who.
OPEN = [
    "it lies out in the open, where anybody could pick it up",
    "nobody ever locks it away, so anybody could have taken it",
    "it stands where everybody walks past it, so anybody could have used it",
]
# A wet mess on the handle of the real weapon, and on the hands of whoever swung it. name: the colour it is drawn in.
STAINS = {
    "green paint": "green", "blue ink": "blue", "yellow mustard": "yellow", "purple jam": "purple", "silver polish": "silver",
    "orange marmalade": "orange",
}  # fmt: skip
# What the victim called people in private.
ALIASES = ["MAGPIE", "FOX", "OWL", "MOLE", "HERON", "BADGER", "WASP", "OTTER", "TOAD", "RAVEN"]
# Something that fell across the only way into a room as the lights failed. what the game draws: what fell
SPILLS = {"varnish": "a tin of varnish", "whitepaint": "a tin of white paint", "glue": "a tin of glue"}  # fmt: skip

# How an alibi is known: (prop, what it does). All of these work in the dark.
WATCHERS = {
    "camera": [
        ("camera", "this camera sees in the dark. It filmed the {room} all evening"),
        ("camera", "this camera sees in the dark. It photographs the {room} every minute"),
        ("camera", "this camera sees in the dark. It films the {room}"),
    ],
    "recording": [
        ("radio", "this radio was left on Record all evening in the {room}"),
        ("phone", "this telephone was off the hook. The operator wrote down every sound in the {room}"),
        ("phone", "nobody hung up this telephone. The operator listed every sound in the {room}"),
    ],
}  # fmt: skip

# A "saw" lie names a thing or a stranger; the exhibit is something that makes it impossible. {i} is an initial.
# (what they say, how the form puts it, what the game draws, why that cannot be, what is drawn on it)
FALSE_SIGHTS = [
    ("stranger", "a stranger's face at the far side of the room, clear as day", "letter",
     'a letter from the eye doctor: "Dear {i}., you cannot see past the end of your own arm, even with glasses"', ""),
    ("music", "music playing on the old radio, loud and clear", "radio",
     "there are no batteries in this radio, and there have been none for a week", ""),
    ("bell", "the old clock ticking, loud and steady", "clock",
     'there is a note on this clock: "Stopped all week. The works are away for repair until Friday"', "note"),
    ("whistle", "somebody whistling a tune, outside in the passage", "letter",
     'a letter from the ear doctor: "Dear {i}., until your ears are better you will hear nothing softer than a shout"', ""),
    ("light", "a torch moving about across the room", "toolbox",
     "the only torch in the building is locked in this toolbox, and there are no batteries in it", ""),
    ("smell", "a strong smell of pipe smoke, as if somebody had just walked by", "letter",
     'a letter from the nose doctor: "Dear {i}., you have lost your sense of smell, and it will not come back this year"', ""),
    ("photo", "a bright flash, like somebody taking a photograph", "camera",
     "the only camera here has no film in it, and its flash bulb burned out last week", ""),
    ("ringing", "a telephone ringing and ringing, and nobody picking it up", "phone",
     'there is a note on this telephone: "Line cut. No calls until the wire is mended on Friday"', "note"),
    ("typing", "somebody typing, very fast, not far away", "typewriter",
     'there is a note on this typewriter: "Keys jammed since spring. Do not use"', "note"),
    ("handbell", "a handbell ringing, over and over", "handbell",
     'there is a note on this handbell: "Clapper lost. Will not ring until we buy a new one"', "note"),
]  # fmt: skip

# How somebody who was awake and busy gets caught by the minute they did something.
STAMPS = [
    ("collection", "a box that stamps the exact time on every slip posted in it"),
    ("ledger", "a signing book that stamps the exact time beside every line"),
]  # fmt: skip

# When the victim last spoke to somebody, in ink. {t} the time, {i} their initial, {own} the victim's words on the secret.
# (what the game draws, what the exhibit is called, its text, the words in it that prove it, what is drawn on it)
NOTES = [
    ("letter", "{v}'s letter", 'a letter {v} never posted. "{proof}. {own} We shouted."', "At {t} tonight I told {i}. what I know", ""),
    ("diary", "{v}'s diary", '{v}\'s own diary, open at tonight. "{proof}. {own} It ended badly."', "{t}. Had it out with {i}", ""),
    ("teapot", "The cold tea", 'a pot of cold tea, with a bill beside it: "{proof}." On the back, in {v}\'s writing: "{own} We shouted."', "{t}, tea for {v} and {i}", "note"),
    ("ledger", "The visitors' book", '{v}\'s visitors\' book. The last line says: "{proof}. {own} Left in a temper."', "{t}, a visit from {i}", ""),
    ("radio", "{v}'s last recording", '{v} kept a diary by talking into this recorder. The last words on it are: "{proof}. {own} We shouted."', "It is {t}, and I have just had it out with {i}", ""),
    ("cake", "The cake", 'a cake with a note on it, in {v}\'s writing: "{proof}. {own} We shouted, so no cake."', "{t}, sent for {i}", "note"),
    ("phone", "The message by the telephone", 'a note on the telephone, in {v}\'s writing: "{proof}. {own} We shouted."', "{t}, stop calling {i}., we have just talked", "note"),
    ("typewriter", "The unfinished page", 'a note left on the typewriter. {v} had typed: "{proof}. {own} It ended badly."', "{t}. Told {i}. to their face", "note"),
]  # fmt: skip
