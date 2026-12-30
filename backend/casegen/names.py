"""What people are called, by the kind of place they work in. The faces come from a company of actors; the names do not.

Order never matters, but the split does: names before the bar are for the men in the company, names after it for the
women. No name starts another, none is a victim's, and none belongs to anybody the author knows.
"""

from __future__ import annotations

import random

POOLS: dict[str, str] = {
    "sea": "Barnaby Marlow Finnick Corky Silas Gulliver Rufus Angus | Pearl Marina Coral Tamsin Nerys Brigid",
    "stage": "Florian Dashiell Ambrose Lucian Monty Rex Caspian Orson | Ottoline Mimi Delphine Roxanne Tallulah Zelda",
    "space": "Orion Jax Cosmo Anton Rigel Hugo Dex Yuri | Nova Lyra Vesta Juno Astrid Kira",
    "country": "Jethro Amos Wilf Barley Perkin Clem Seth Ned | Hettie Bramble Maud Clover Dilys Nell",
    "grand": "Algernon Crispin Peregrine Horace Lionel Rupert Jasper Percival | Cordelia Beatrix Octavia Venetia Winifred Arabella",
    "alpine": "Klaus Anders Bruno Lars Matteo Sven Emil Jurgen | Heidi Ingrid Greta Liesl Elke Sigrid",
    "warm": "Rafiq Tariq Salim Idris Zubin Karim Hamza Omar | Laleh Yasmin Zahra Samira Noor Leila",
    "jungle": "Mateus Diego Paulo Kofi Bento Tomas Joaquim Raoul | Paloma Ines Marisol Zuri Flor Catarina",
    "city": "Mickey Sal Lenny Vince Duke Ravi Winston Benny | Dolores Trixie Peggy Simone Lupe Frida",
    "learned": "Edmund Aldous Cuthbert Thaddeus Barnard Ignatius Leopold Felix | Agatha Philippa Hester Sybil Constance Ida",
    "kitchen": "Gaston Pierre Umberto Basilio Marcel Enzo Alphonse Rocco | Colette Ginevra Madeleine Rosalba Odile Bianca",
    "harvest": "Kenji Haruto Tenzin Dorje Jun Minho Akira Bao | Sakura Mei Yuki Pema Hana Suki",
}  # fmt: skip

STYLE: dict[str, str] = {
    "ferry": "sea", "river": "sea", "harbour": "sea", "lighthouse": "sea", "submarine": "sea", "pirate": "sea", "beach": "jungle",
    "theatre": "stage", "circus": "stage", "carnival": "jungle", "studio": "stage", "radio": "city", "space": "space",
    "observatory": "learned", "farm": "country", "zoo": "country", "mine": "country", "greenhouse": "country", "mansion": "grand",
    "palace": "grand", "castle": "grand", "airship": "grand", "train": "alpine", "skilodge": "alpine", "icebase": "alpine",
    "spa": "harvest", "teahouse": "harvest", "oasis": "warm", "market": "warm", "jungle": "jungle", "flat": "city", "arcade": "city",
    "newspaper": "city", "hospital": "city", "museum": "learned", "library": "learned", "school": "learned", "toyshop": "learned",
    "bakery": "kitchen", "vineyard": "kitchen",
}  # fmt: skip


def names_for(world: str) -> dict[str, list[str]]:
    """{"he": [...], "she": [...]}"""
    men, women = POOLS[STYLE[world]].split("|")

    def fits(n: str) -> bool:  # "I. stole it" on a note would read as a confession
        return n != "Monty" and n[0] != "I"

    return {"he": [n for n in men.split() if fits(n)], "she": [n for n in women.split() if fits(n)]}


def called(rng: random.Random, world: str, cast: list[str], people: dict, victim: str) -> dict:
    """A name from this kind of place for each, no two starting with the same letter."""
    pool = names_for(world)
    for tries in range(200):
        out, letters = {}, {w[0] for w in victim.split()} if tries < 100 else {victim[0]}
        for i in rng.sample(cast, 4):
            left = [n for n in pool[people[i]["they"]] if n[0] not in letters]
            if not left:
                break
            out[i] = rng.choice(left)
            letters.add(out[i][0])
        if len(out) == 4:
            return {i: out[i] for i in cast}
    raise ValueError(f"{world} needs more names with different first letters")
