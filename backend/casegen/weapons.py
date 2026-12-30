"""Things that could have been the weapon, and the places each one really belongs.

Nothing here may say what the game does not draw. `part` and `shape` describe the model in web/toon/src/props.js, and a
player holds them against the wound. Why an innocent one looks guilty, and why it cannot have been used, are details from
web/toon/src/details.js that are drawn on the very object. web/toon/src/fair.js checks both.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Weapon:
    word: str  # what everybody calls it
    mark: str  # what it leaves on a victim; empty for a thing too light to have done it
    part: str  # the part that would leave a mark
    shape: str  # that part's outline, one of web/toon/src/shapes.js
    clears: str  # details that can sit on it


WEAPONS: dict[str, Weapon] = {
    "candlestick": Weapon("candlestick", "One round dent, as big as a plum", "A heavy round foot", "round", "web chain"),
    "trophy": Weapon("trophy", "A thin ring, as wide as a teacup", "A cup with a thin round rim", "ring", "web chain nest hat"),
    "clock": Weapon("clock", "A square dent with four sharp corners", "A heavy square box", "square", "web seal hat chain"),
    "wrench": Weapon("wrench", "A bruise like a horseshoe", "An open jaw, like a horseshoe", "jaw", "chain cat web"),
    "umbrella": Weapon("umbrella", "One round dent, as big as a plum", "A heavy round ball for a handle", "round", "web chain hat"),
    "vase": Weapon("vase", "", "A tall thin body of glass", "oval", "web chain seal"),
    "pan": Weapon("frying pan", "One huge flat circle, as wide as a plate", "A huge flat circle, as wide as a plate", "disc", "web chain"),
    "oar": Weapon("oar", "A long flat oval bruise", "A long flat oval blade", "oval", "web chain"),
    "statue": Weapon("statue", "A square dent with four sharp corners", "A heavy square block for a foot", "square", "hat web chain seal"),
    "guitar": Weapon("guitar", "", "A thin hollow box", "flat", "web chain seal"),
    "spade": Weapon("spade", "One long straight cut", "A straight sharp edge", "line", "web chain ice"),
    "teapot": Weapon("teapot", "A bruise shaped like a flower", "A raised flower on its side", "flower", "web chain hat"),
    "lantern": Weapon("lantern", "Four straight bruises side by side", "A row of straight iron bars", "stripes", "web chain nest"),
    "extinguisher": Weapon("fire extinguisher", "One huge flat circle, as wide as a plate", "A huge flat round base", "disc", "seal web chain hat"),
    "rollingpin": Weapon("rolling pin", "One long, smooth, rounded bruise", "A long smooth roller", "bar", "cat web chain"),
    "harpoon": Weapon("harpoon", "Three small holes in a row", "Three sharp points in a row", "dots", "web chain"),
    "telescope": Weapon("telescope", "A thin ring, as wide as a teacup", "A thin round rim", "ring", "web nest chain"),
    "microphone": Weapon("microphone", "One round dent, as big as a plum", "A heavy round ball on top", "round", "web hat chain"),
    "club": Weapon("juggling club", "A smooth oval bruise", "A fat oval end", "oval", "web chain"),
    "iceaxe": Weapon("ice axe", "One small deep hole", "One sharp point", "point", "ice web chain"),
    "rock": Weapon("space rock", "A rough bruise with jagged edges", "A rough, jagged lump", "jagged", "cat milk web hat"),
    "cylinder": Weapon("oxygen bottle", "A bruise shaped like a cross", "A raised cross on its side", "cross", "seal web chain hat"),
    "typewriter": Weapon("typewriter", "Two rows of tiny square dents", "Two rows of square keys", "keys", "cat web chain"),
    "handbell": Weapon("handbell", "A thin ring, as wide as a teacup", "A thin round rim", "ring", "web chain ice"),
}  # fmt: skip

# Shapes a player could mix up. Two weapons from one group are never in the same case.
ALIKE = ({"round", "disc", "ring"}, {"oval", "bar", "flat"}, {"line", "bar", "stripes"}, {"dots", "keys", "point"}, {"square", "flat"})  # fmt: skip

# detail: why a thing wearing it cannot have been picked up tonight. {it} is only ever "it".
CLEARS: dict[str, str] = {
    "web": "A spider has spun a web across it, and it is not broken",
    "chain": "It is chained down, and the padlock is locked",
    "nest": "A bird has built a nest on top, and not one egg is cracked",
    "hat": "It still wears the paper hat from lunch, perfectly straight",
    "seal": "A paper seal is stuck across it, and the paper is not torn",
    "ice": "It is frozen into a solid block of ice",
    "cat": "The cat has been asleep on it since supper",
    "milk": "A full glass of milk stands on it, and not a drop has spilled",
}
# details that need a certain kind of place; the rest could be anywhere
ONLY_IN: dict[str, str] = {
    "nest": "jungle river beach farm greenhouse harbour ferry vineyard zoo lighthouse castle pirate oasis carnival circus market",
    "ice": "icebase skilodge teahouse train spa",
}
# What the red smear on an innocent thing turns out to be.
SMEARS = ("jam", "ketchup", "candle wax", "lipstick", "beetroot", "hair dye", "cherry filling", "chilli sauce", "raspberry syrup")  # fmt: skip

# place: what could really be lying about there. Nothing else is ever offered as a weapon in that place.
FOUND_IN: dict[str, str] = {
    "ferry": "wrench oar trophy clock lantern harpoon extinguisher pan", "jungle": "spade lantern pan rock teapot iceaxe",
    "space": "wrench extinguisher rock cylinder trophy pan", "mansion": "candlestick trophy clock vase statue umbrella teapot telescope",
    "river": "oar trophy lantern umbrella teapot harpoon wrench", "flat": "pan guitar vase umbrella trophy extinguisher microphone clock",
    "train": "lantern teapot umbrella wrench extinguisher clock candlestick", "museum": "statue vase spade candlestick clock rock telescope",
    "beach": "spade umbrella guitar lantern oar harpoon cylinder", "theatre": "candlestick trophy microphone club statue umbrella guitar",
    "airship": "wrench telescope teapot cylinder trophy lantern", "arcade": "trophy wrench extinguisher microphone club umbrella",
    "bakery": "rollingpin pan teapot trophy clock extinguisher", "carnival": "club spade wrench trophy statue lantern microphone",
    "castle": "candlestick statue spade lantern vase clock", "circus": "club trophy lantern microphone spade wrench umbrella",
    "farm": "spade lantern trophy rollingpin wrench handbell", "greenhouse": "spade vase teapot lantern umbrella trophy",
    "harbour": "harpoon oar lantern telescope clock teapot umbrella", "hospital": "cylinder extinguisher vase clock handbell umbrella",
    "icebase": "iceaxe cylinder lantern extinguisher rock wrench pan", "library": "candlestick statue typewriter clock vase umbrella",
    "lighthouse": "lantern telescope wrench harpoon oar teapot clock", "market": "umbrella pan lantern teapot vase guitar",
    "mine": "spade lantern iceaxe rock wrench handbell", "newspaper": "typewriter trophy umbrella clock extinguisher teapot",
    "oasis": "teapot lantern spade vase candlestick guitar", "observatory": "telescope rock clock trophy typewriter teapot",
    "palace": "candlestick statue vase handbell trophy clock teapot", "pirate": "harpoon lantern oar pan telescope candlestick rollingpin",
    "radio": "microphone guitar typewriter trophy extinguisher clock", "school": "handbell trophy clock guitar extinguisher umbrella wrench microphone",
    "skilodge": "iceaxe trophy lantern teapot guitar candlestick pan", "spa": "vase teapot statue handbell candlestick umbrella",
    "studio": "microphone trophy typewriter statue extinguisher lantern", "submarine": "wrench cylinder extinguisher clock pan lantern",
    "teahouse": "teapot vase lantern statue umbrella handbell", "toyshop": "club trophy clock handbell statue umbrella telescope",
    "vineyard": "spade lantern vase candlestick trophy statue", "zoo": "spade wrench extinguisher trophy lantern umbrella",
}  # fmt: skip


def found_in(world: str) -> list[str]:
    return sorted(FOUND_IN[world].split())


def differ(weapons: list[str]) -> bool:
    """Whether a player can tell these apart by the mark they would leave."""
    shapes = [WEAPONS[w].shape for w in weapons]
    if len(set(shapes)) < len(shapes) or not WEAPONS[weapons[0]].mark:
        return False
    return not any(sum(s in group for s in shapes) > 1 for group in ALIKE)


def details_for(world: str, weapon: str) -> list[str]:
    """What could be sitting on this thing, in this place, to prove that nobody has moved it."""
    return [
        d for d in WEAPONS[weapon].clears.split() if d not in ONLY_IN or world in ONLY_IN[d].split()
    ]
