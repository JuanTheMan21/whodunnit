// The company of actors: the same eight faces and voices turn up every day in new jobs and new clothes, like a
// travelling theatre. Plain data. How they are drawn is LOOKS in cast.js; how they talk with their hands is talk.js.
export const PEOPLE = {
  emran: { name: "Emran", they: "he", nature: "jumpy, warm, talks too much, always hungry", pitch: 200, back: [0xffb01f, 0xf59a0a] },
  feba: { name: "Feba", they: "she", nature: "grand, theatrical, icily polite", pitch: 330, back: [0x0fa08f, 0x0c8c7e] },
  juan: { name: "Juan", they: "he", nature: "pompous, bossy, very sure of his own talent", pitch: 235, back: [0xff8f96, 0xf87780] },
  bob: { name: "Bob", they: "he", nature: "gruff, sleepy, says as little as he can", pitch: 130, back: [0xec2f22, 0xd4261a] },
  nia: { name: "Nia", they: "she", nature: "quick, sarcastic, bored by everybody", pitch: 310, back: [0x5fae35, 0x549c2e] },
  otto: { name: "Otto", they: "he", nature: "huge, gentle, cries easily", pitch: 120, back: [0x5cc6e8, 0x4db8da] },
  meera: { name: "Meera", they: "she", nature: "exact, brisk, corrects other people", pitch: 290, back: [0x7d3f9e, 0x70368f] },
  gus: { name: "Gus", they: "he", nature: "a cheerful old show-off who exaggerates everything", pitch: 170, back: [0x2b5fb8, 0x2655a6] },
};
const o = (coat, legs, shoes, hat, extras = []) => ({ coat, legs, shoes, hat, extras });
/** Clothes. hat: null keeps their own hair or hat. */
export const OUTFITS = {
  sailor: o("white", "navy", "ink", "sailorhat", ["scarf"]), deckhand: o("turmeric", "navy", "ink", null, ["muffler"]), steward: o("chilli", "ink", "ink", null, ["bow"]), engineer: o("teal", "teal", "brown", "cap", ["belt"]),
  ranger: o("leaf", "brown", "brown", "pith", ["belt"]), botanist: o("cream", "leaf", "brown", "strawhat", ["satchel"]), guide: o("chilli", "cream", "brown", "strawhat", ["satchel"]), digger: o("turmeric", "brown", "ink", "pith", ["satchel"]),
  pilot: o("sky", "sky", "white", "helmet", ["pack"]), medic: o("white", "white", "chilli", "helmet", ["pack"]), miner: o("turmeric", "turmeric", "ink", "helmet", ["pack"]), scientist: o("pink", "pink", "white", "helmet", ["pack"]),
  butler: o("ink", "ink", "ink", null, ["bow"]), guest: o("plum", "ink", "ink", "tophat", ["bow"]), heir: o("teal", "cream", "brown", null, ["scarf"]), cook: o("white", "ink", "ink", "chefhat", ["apron"]),
  angler: o("leaf", "navy", "leaf", "strawhat", ["satchel"]), rower: o("white", "chilli", "white", null, ["scarf"]), painter: o("sky", "brown", "brown", "beret", ["apron"]), waiter: o("cream", "ink", "ink", null, ["bow", "apron"]),
  partygoer: o("pink", "teal", "white", "partyhat", ["scarf"]), neighbour: o("turmeric", "plum", "chilli", null, ["belt"]), musician: o("ink", "chilli", "white", "beret", ["scarf"]), landlord: o("brown", "ink", "ink", "tophat", ["chain"]),
  porter: o("chilli", "chilli", "ink", "cap", ["belt"]), skier: o("sky", "navy", "chilli", "bobble", ["muffler"]), traveller: o("brown", "navy", "ink", "bobble", ["muffler", "satchel"]),
  guard: o("navy", "navy", "ink", "cap", ["belt"]), curator: o("plum", "brown", "brown", null, ["bow"]), restorer: o("cream", "teal", "ink", "beret", ["apron"]), collector: o("leaf", "cream", "ink", "tophat", ["satchel"]),
  surfer: o("teal", "turmeric", "skinB", null, ["flowers"]), diver: o("navy", "sky", "turmeric", null, ["flowers"]), barkeep: o("pink", "cream", "brown", "strawhat", ["apron"]), lifeguard: o("chilli", "white", "white", "strawhat", ["flowers"]),
  doctor: o("white", "teal", "white", null, ["satchel"]), labcoat: o("white", "ink", "ink", null, ["bow"]), aviator: o("brown", "brown", "ink", "cap", ["scarf"]),
  actor: o("plum", "white", "ink", "beret", ["ruff"]), clown: o("turmeric", "leaf", "chilli", "partyhat", ["ruff"]), usher: o("chilli", "ink", "ink", "cap", ["bow"]), dancer: o("pink", "white", "pink", null, ["ruff"]),
};
