"""Things that could have been the weapon, and the places each one really belongs.

mark: what it leaves on a victim. has: the feature that leaves it. looks/really: why an innocent one looks guilty, and
what that turns out to be. clears: why this one cannot have been used, true of this object and no other.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Weapon:
    word: str  # what everybody calls it
    mark: str
    has: str
    looks: str
    really: str
    clears: tuple[str, str]


WEAPONS: dict[str, Weapon] = {
    "candlestick": Weapon("candlestick", "a neat square bruise", "a heavy square base", "a red smear", "candle wax",
        ("Its candle has burned all night without spilling, so it never moved", "It is chained to the wall, and the chain is a foot long")),
    "trophy": Weapon("trophy", "letters printed backwards", "raised letters round the rim", "a red smear", "lipstick",
        ("It is full to the brim with punch, and not a drop has spilled", "It is made of painted cardboard, and weighs less than a sandwich")),
    "clock": Weapon("clock", "a row of tiny square dents", "a rim of brass teeth", "a crack", "an old one, from the day it was dropped",
        ("It has not lost a second, and it stops if you so much as tilt it", "It is bolted to the shelf, and the bolts are painted over")),
    "wrench": Weapon("wrench", "a bruise shaped like a horseshoe", "a wide open jaw", "a red smear", "chilli sauce",
        ("It is clamped round a leaking pipe, and the floor below is bone dry", "It is rusted fast to a pipe, and has been for years")),
    "umbrella": Weapon("umbrella", "one deep round dent", "a heavy brass ball for a handle", "a red stain", "beetroot",
        ("It is open and drying, with a full puddle neatly under it", "Its handle snapped off last week, and only the cloth is left")),
    "vase": Weapon("vase", "a curved cut and a flake of blue glaze", "a chipped blue rim", "a crack", "an old one, older than the wallpaper",
        ("It is full of water and flowers, and not a petal has dropped", "It is glued together so badly that lifting it breaks it")),
    "pan": Weapon("frying pan", "a perfect circle", "a flat round base", "a red smear", "tomato sauce",
        ("There is a whole fried egg in it, stone cold, and still in one piece", "Its handle came off at supper and is still in the bin")),
    "oar": Weapon("oar", "a long flat bruise and a splinter of green paint", "a long green blade", "a red smear", "boat paint",
        ("Two hooks hold it, and a bird's nest sits across both", "It is snapped in two, and the break is grey with age")),
    "statue": Weapon("statue", "the print of a tiny pair of feet", "two tiny stone feet", "a red smear", "nail varnish",
        ("It is wearing a paper hat from lunch, still perfectly straight", "It takes three people to lift, and there is a sign saying so")),
    "guitar": Weapon("guitar", "six thin lines side by side", "six steel strings", "a red smear", "jam",
        ("Every string is still perfectly in tune, and one knock would ruin that", "It has no strings at all, and one hit would have smashed it")),
    "spade": Weapon("spade", "a straight cut with grit in it", "a sharp gritty edge", "a red stain", "rust",
        ("It is frozen into a bucket of set cement", "A spider has spun a web from its handle to the wall")),
    "teapot": Weapon("teapot", "a small round burn and a flower-shaped bruise", "a flower moulded on the side", "a red stain", "rosehip tea",
        ("It is full to the lid, and the tray under it is dry", "It is thin china, and there is not one chip in it")),
    "lantern": Weapon("lantern", "a bruise like the bars of a cage", "a cage of iron bars", "a red smear", "ketchup",
        ("It hangs from a hook that needs a ladder, and the ladder is broken", "A moth has laid neat rows of eggs all over it")),
    "extinguisher": Weapon("fire extinguisher", "a round dent and a smear of white foam", "a round base, still dripping white foam", "a dent", "an old one, and painted over",
        ("Its paper seal is whole, and the wall bracket is still locked", "It is wedged behind a pipe, and will not come out")),
    "rollingpin": Weapon("rolling pin", "one long smooth bruise, dusted with flour", "a long smooth barrel, white with flour", "a red smear", "cherry filling",
        ("It is under a sheet of pastry, and the pastry has no mark on it", "It is hollow, for ice, and cracks if you press it")),
    "harpoon": Weapon("harpoon", "three small holes in a row", "three iron prongs", "a red stain", "rust",
        ("It is tied to the wall with a sailor's knot nobody here can undo", "Its point is stuck deep in the ceiling, where it landed in 1962")),
    "telescope": Weapon("telescope", "two rings, one inside the other", "a brass rim with a second rim inside", "a red smear", "strawberry jam",
        ("It is still pointing at the same star, and one nudge would lose it", "It is made of cardboard, from a children's kit")),
    "microphone": Weapon("microphone", "a bruise covered in tiny crisscross lines", "a heavy round head of wire mesh", "a red smear", "lipstick",
        ("It hangs from the ceiling, out of anybody's reach", "It was switched on all night, and it recorded no knock at all")),
    "club": Weapon("juggling club", "an oval bruise and a fleck of gold glitter", "a fat end covered in gold glitter", "a red smear", "clown paint",
        ("It is made of sponge, and squeaks", "It is balanced on its thin end, and nobody has breathed near it")),
    "iceaxe": Weapon("ice axe", "a small deep slot", "one narrow steel point", "a red stain", "raspberry syrup",
        ("It is frozen inside a block of ice, from tip to handle", "Its steel head is away being sharpened, and only the stick is here")),
    "rock": Weapon("space rock", "a rough bruise full of black dust", "a rough black crust that comes off as dust", "a red patch", "rust, the rock's own",
        ("It sits on a scale that beeps if it moves, and it has not beeped", "It is a plaster copy, and weighs no more than a loaf")),
    "cylinder": Weapon("oxygen bottle", "a round dent with a cross in the middle", "a round base with a cross stamped in it", "a dent", "an old one, from the factory",
        ("It is feeding the air supply, and the needle has not flickered", "It is strapped down, and the strap has a paper seal, still whole")),
    "typewriter": Weapon("typewriter", "the letters Q and W, back to front", "two bent keys sticking out, Q and W", "a red smear", "ribbon ink",
        ("There is a page in it, and the last line is perfectly straight", "It is screwed to the desk, to stop people borrowing it")),
    "handbell": Weapon("handbell", "half a circle, thin and deep", "a thin heavy rim", "a red smear", "furniture polish",
        ("It rings if you touch it, and nobody heard it ring", "It is stuffed with old newspaper and hangs from a nail, thick with dust")),
}  # fmt: skip

# place: what could really be lying about there. Nothing else is ever offered as a weapon in that place.
FOUND_IN: dict[str, str] = {
    "ferry": "wrench oar trophy clock lantern harpoon extinguisher pan", "jungle": "spade lantern pan rock teapot iceaxe",
    "space": "wrench extinguisher rock cylinder trophy pan", "mansion": "candlestick trophy clock vase statue umbrella teapot telescope",
    "river": "oar trophy lantern umbrella teapot harpoon wrench", "flat": "pan guitar vase umbrella trophy extinguisher microphone",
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
    "radio": "microphone guitar typewriter trophy extinguisher clock", "school": "handbell trophy clock guitar extinguisher umbrella",
    "skilodge": "iceaxe trophy lantern teapot guitar candlestick pan", "spa": "vase teapot statue handbell candlestick umbrella",
    "studio": "microphone trophy typewriter statue extinguisher lantern", "submarine": "wrench cylinder extinguisher clock pan lantern",
    "teahouse": "teapot vase lantern statue umbrella handbell", "toyshop": "club trophy clock handbell statue umbrella telescope",
    "vineyard": "spade lantern vase candlestick trophy statue", "zoo": "spade wrench extinguisher trophy lantern umbrella",
}  # fmt: skip


def found_in(world: str) -> list[str]:
    return sorted(FOUND_IN[world].split())
