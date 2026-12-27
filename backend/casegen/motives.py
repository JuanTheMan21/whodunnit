"""What somebody could be hiding that is worth killing for. The planner deals four different kinds to every case; the
model only decides what that kind of wrong looks like in this place and for this person."""

from __future__ import annotations

# kind: (what they did, and an example from a place no case is set in)
MOTIVES: dict[str, tuple[str, str]] = {
    "stole_money": ("stole a large sum that was meant for people who needed it", "Emptied the orphans' coach fund"),
    "sold_fakes": ("sold the real treasure of this place in secret and put a copy in its stead", "Sold the crown and polished a copy"),
    "false_name": ("is living under a false name because of a crime under the old one", "Robbed a bank as Lily Voss"),
    "no_papers": ("never had the training the job needs, and somebody was badly hurt by it", "Flew passengers without a licence, and crashed"),
    "blamed_another": ("let an innocent person go to prison for something they did themselves", "Let a brother go to jail for the fire"),
    "covered_death": ("covered up a death at work by calling it an accident", "Hid the broken brake that killed a driver"),
    "forged_will": ("forged a will or a deed to get something that belonged to somebody else", "Forged an aunt's will for the house"),
    "stole_work": ("became famous for work that was stolen from somebody who then died poor", "Stole a dead friend's only novel"),
    "sold_secrets": ("sells the secrets of this place to its worst rival", "Sold the recipe to the rival chef"),
    "poisoned": ("sold food, drink or medicine they knew was bad, and people fell gravely ill", "Sold bad oysters that put forty in hospital"),
    "blackmail": ("has been blackmailing somebody here for years, and ruined them", "Bled a widow dry with one old letter"),
    "burned_for_cash": ("destroyed something people depended on, to collect the insurance", "Sank the ferry for the insurance"),
    "rigged": ("fixed a contest or a vote that other people had staked everything on", "Fixed the race that broke a village"),
    "smuggles": ("uses this place to smuggle stolen goods, and has done for years", "Moved stolen diamonds inside the cheese"),
    "left_behind": ("ran away and left others in deadly danger, then took the medal for bravery", "Took the only lifeboat, and then the medal"),
    "second_family": ("married a second time without ending the first, for the money", "Married two heiresses at once"),
}  # fmt: skip
