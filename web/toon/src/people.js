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
const f = (skin, hair, extras, more = {}) => ({ skin, hair, extras, ...more });
/** Four faces for each: the voice and the shape stay, the skin, the hair and the rest change. The planner picks one. */
export const FACES = {
  emran: [f("skinA", "ink", ["bandana", "stubble"]), f("skinB", "ink", ["crop", "tache"], { tall: 1.16 }), f("skinC", 0xb5531c, ["quiff", "stubble"]), f("skinA", 0x9aa3b5, ["whitehair", "glasses"], { tall: 1.26 })],
  feba: [f("skinC", "ink", ["bun", "lashes", "earrings"]), f("skinB", "ink", ["afro", "lashes", "earrings"]), f("skinA", 0x7a3b1c, ["bob", "lashes", "earrings"], { tall: 1.0 }), f("skinC", 0xe0a03a, ["bun", "lashes", "glasses"])],
  juan: [f("skinC", "ink", ["quiff", "glasses"]), f("skinA", "ink", ["quiff", "tache"]), f("skinC", 0xe0a03a, ["quiff"], { tall: 1.14 }), f("skinB", 0x6b7285, ["crop", "glasses", "tache"])],
  bob: [f("skinB", "ink", ["cap", "bigNose"]), f("skinC", 0x6b7285, ["crop", "bigNose", "stubble"]), f("skinA", "ink", ["crop", "tache", "bigNose"], { tall: 0.92 }), f("skinC", 0xb5531c, ["redbeard", "bigNose"])],
  nia: [f("skinB", "ink", ["afro", "earrings", "lashes"]), f("skinA", "ink", ["bob", "lashes"]), f("skinC", 0xb5531c, ["bun", "lashes", "glasses"], { tall: 0.95 }), f("skinB", 0x7a3b1c, ["quiff", "earrings", "lashes"])],
  otto: [f("skinC", "chilli", ["redbeard", "bigNose"]), f("skinB", "ink", ["redbeard", "bigNose"]), f("skinA", 0x6b7285, ["redbeard", "bigNose", "glasses"], { tall: 1.08 }), f("skinC", 0xe0a03a, ["crop", "tache", "bigNose"])],
  meera: [f("skinA", "ink", ["bob", "glasses", "lashes"]), f("skinC", 0xe0a03a, ["bob", "lashes", "earrings"]), f("skinB", "ink", ["bun", "glasses", "lashes"]), f("skinA", 0x6b7285, ["bun", "lashes", "earrings"], { tall: 1.06 })],
  gus: [f("skinC", "white", ["whitehair", "whitetache", "bigNose"]), f("skinB", "white", ["whitehair", "whitetache", "bigNose", "glasses"]), f("skinA", "white", ["whitehair", "bigNose", "stubble"], { tall: 0.94 }), f("skinC", "ink", ["crop", "tache", "bigNose"])],
};
const o = (coat, legs, shoes, hat, extras = [], body) => ({ coat, legs, shoes, hat, extras, ...(body && { body }) });
/** One thing somebody always wears. The evidence shows this and never a name, so it must be easy to see: word -> what is drawn. */
export const SIGNS = { "whistle": "whistle", "money bag": "moneybag", "bunch of keys": "keys", "medal": "medal", "pearls": "pearls", "bow tie": "bow", "red scarf": "scarf", "white ruff": "ruff", "gold chain": "chain",
  "satchel": "satchel", "flowers": "flowers", "headset": "headset", "yellow tie": "tie", "diving mask": "mask", "apron": "apron" };
/** Outlines of a body, hem to neck, so that no two people in a case share one, even in the dark. */
export const BUILDS = { barrel: [[0.4, 0], [0.54, 0.22], [0.48, 0.5], [0.2, 0.72]], bean: [[0.22, 0], [0.24, 0.2], [0.25, 0.54], [0.15, 0.82]], bell: [[0.6, 0], [0.46, 0.14], [0.24, 0.44], [0.17, 0.66]], broad: [[0.27, 0], [0.34, 0.18], [0.5, 0.52], [0.2, 0.76]],
  stump: [[0.4, 0], [0.46, 0.16], [0.4, 0.38], [0.2, 0.54]], pear: [[0.44, 0], [0.48, 0.16], [0.28, 0.48], [0.16, 0.74]], slim: [[0.3, 0], [0.27, 0.18], [0.21, 0.46], [0.15, 0.7]] };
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
  // the four of the beach: each has an outline, a colour and one thing of their own, because the evidence shows only that
  beachguard: o("chilli", "white", "white", "visor", ["whistle"], [[0.3, 0], [0.36, 0.18], [0.5, 0.48], [0.2, 0.7]]), deepdiver: o("navy", "navy", "turmeric", "mask", [], [[0.24, 0], [0.26, 0.18], [0.24, 0.44], [0.15, 0.64]]),
  feekeeper: o("leaf", "cream", "brown", null, ["moneybag"], [[0.4, 0], [0.32, 0.2], [0.21, 0.52], [0.15, 0.84]]), ferrykeep: o("pink", "cream", "brown", "strawhat", ["apron"], [[0.58, 0], [0.5, 0.14], [0.24, 0.42], [0.17, 0.62]]),
  doctor: o("white", "teal", "white", null, ["satchel"]), labcoat: o("white", "ink", "ink", null, ["bow"]), aviator: o("brown", "brown", "ink", "cap", ["scarf"]),
  actor: o("plum", "white", "ink", "beret", ["ruff"]), clown: o("turmeric", "leaf", "chilli", "partyhat", ["ruff"]), usher: o("chilli", "ink", "ink", "cap", ["bow"]), dancer: o("pink", "white", "pink", null, ["ruff"]),
};
