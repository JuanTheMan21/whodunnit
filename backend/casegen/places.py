"""Thirty more places the game could go, and the ready-made reasons nobody can have left them."""

from __future__ import annotations

THEMES = {
    "lighthouse": "a lighthouse in a storm",
    "circus": "a travelling circus after the last show",
    "submarine": "a submarine on the sea bed",
    "castle": "a cold old castle on a tour night",
    "bakery": "a famous bakery after closing time",
    "hospital": "a small hospital on the night shift",
    "school": "a village school on the night of the play",
    "zoo": "a zoo after closing time",
    "vineyard": "a vineyard at harvest time",
    "skilodge": "a ski lodge in a snowstorm",
    "oasis": "a desert inn by an oasis",
    "airship": "a grand airship above the clouds",
    "farm": "a farm on the eve of the country fair",
    "toyshop": "an old toy shop at Christmas",
    "newspaper": "a newspaper office on deadline night",
    "observatory": "a hilltop observatory on the night of a comet",
    "arcade": "a seaside arcade in the rain",
    "greenhouse": "a giant greenhouse in winter",
    "library": "a grand old library after dark",
    "market": "a covered night market in the rain",
    "palace": "a small royal palace on a banquet night",
    "studio": "a film studio on the last night of filming",
    "harbour": "a harbour master's house in fog",
    "mine": "an old gold mine turned hotel",
    "pirate": "a pirate ship restaurant",
    "icebase": "a research base on the ice",
    "carnival": "a carnival float workshop the night before the parade",
    "teahouse": "a mountain tea house above the clouds",
    "radio": "a radio station on the night shift",
    "spa": "a hot spring hotel in the snow",
}

# Drawn for one kind of place only: Mars, space suits, a life ring. A model picked them for a hospital and a bakery.
SPECIAL = {
    "stars",
    "podwall",
    "planks",
    "pilot",
    "medic",
    "miner",
    "scientist",
    "astronaut",
    "santa",
    "pod",
}

DOORS = {"door": "the only door", "gate": "the only gate", "airlock": "the only airlock"}

# name: (which door it needs, the fact). Each one proves by itself that nobody has gone in or out.
SEALS = {
    "web": ("any", "a spider has spun a whole web right across {way}, and it is not broken"),
    "paint": ("any", "{way} was painted an hour before, and the wet paint across the gap has not been broken"),
    "frost": ("any", "there is frost all over the handle of {way}, and nobody has touched it"),
    "wax": ("any", "the wax seal put on {way} at six o'clock is still whole"),
    "snow": ("any", "snow has drifted knee high against {way}, and it is perfectly smooth"),
    "mud": ("gate", "the mud at {way} is soft from the rain, and there is not one footprint in it"),
    "sand": ("gate", "the wind has blown the sand at {way} flat, and there is not one footprint in it"),
    "varnish": ("any", "varnish spilled right across the floor at {way} when the lights failed, and it has set without a mark in it"),
    "chain": ("any", "{way} is still chained on the inside, and the dust on the padlock has not been touched"),
    "counter": ("airlock", "the counter on {way} still says zero, so it has not been opened today"),
}  # fmt: skip
WEATHER = ("frost", "snow", "mud", "sand")  # only where the place already has it


def seals_for(door: str, own: str) -> list[tuple[str, str]]:
    """(what is drawn on the way out, the fact) for this kind of door. `own` is the fact the place came with."""
    return [
        (k, fact.format(way=DOORS[door]))
        for k, (needs, fact) in SEALS.items()
        if needs in ("any", door) and (k not in WEATHER or k in own)
    ]
