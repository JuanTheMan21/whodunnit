// The locked format, and everything a case may ask the toolkit for. Plain data: the game, the checker and the
// case writer all read this one file. To add a prop, build it in props.js and list it here.

export const FORMAT = {
  suspects: 4, rooms: 3, topics: ["where", "last", "saw"],
  exhibits: { lie: 4, weapon: 3, body: 1 },
  reach: 2, // suspects who could have picked up the real weapon
  minutes: 17, // for a careful first-time player; 20 is the ceiling
  words: { line: 22, caught: 32, exhibit: 64, hint: 24 },
};

/** The same three questions, every day. */
export const QUESTIONS = {
  where: (C) => `Where were you at ${C.moment}?`,
  last: (C) => `When did you last speak to ${C.victim.name}, and how was it?`,
  saw: () => "What did you see or hear in the dark?",
};

/** Who the victim can look like. */
export const VICTIM_LOOKS = ["santa", "chef", "mayor", "captain", "explorer", "astronaut", "countess", "banker", "diva", "professor", "critic", "dame"];

/** Things that can be put down in any room. */
export const PROPS = ["starcase", "bottle", "candlestick", "collection", "ledger", "letter", "trophy", "clock", "radio", "camera", "umbrella", "wrench", "vase", "cake", "toolbox", "boots", "diary", "pan", "oar", "statue", "guitar", "spade", "teapot", "lantern", "extinguisher",
  "rollingpin", "harpoon", "telescope", "microphone", "club", "iceaxe", "rock", "cylinder", "typewriter", "handbell", "phone", "varnish", "whitepaint", "glue"];

/** Details that can be drawn on an object (details.js), and the words that promise one. A text may only say what is drawn. */
export const DETAILS = {
  web: /\bwebs?\b|\bspiders?\b/i, hat: /\bhats?\b/i, nest: /\bnests?\b|\beggs?\b/i, milk: /\bmilk\b/i, cat: /\bcats?\b/i, chain: /\bchain(ed|s)?\b|\bpadlock/i, seal: /\bpaper seal\b/i, ice: /\bblock of ice\b|\bfrozen\b/i,
  smear: /\bsmears?\b|\bstain(ed|s)?\b|\bsplash/i, wet: /\bwet with\b.*\bwhere you would hold\b|\bsticky\b/i, hanky: /\bhandkerchiefs?\b/i, glass: /\bmissing glass\b/i, note: /\bnote\b|\bscrap of paper\b|\blabel\b|\btag\b|\breceipt\b|\bbill\b/i,
  frost: /\bfrost\b/i, paint: /\bwet paint\b/i, wax: /\bwax seal\b/i, snow: /\bsnow\b/i, mud: /\bmud\b/i, sand: /\bsand\b/i, varnish: /\bvarnish\b/i, counter: /\bcounter on\b/i,
};
/** A mess is a colour, and the drawing must be that colour. */
export const COLOUR_OF = { "green paint": "green", "blue ink": "blue", "yellow mustard": "yellow", "purple jam": "purple", "silver polish": "silver", "orange marmalade": "orange" };

/** Hand-built places, with what is already standing in each room. */
export const SETS = {
  church: {
    vestry: ["desk", "stove", "armchair", "punch"],
    nave: ["organ", "door", "tree", "crib"],
    tower: ["bell", "sack", "ladder"],
  },
};

/** How an exhibit can know what it says. Only these three can place a person at a minute; a shelf or a mirror never can. */
export const PROOFS = {
  camera: { props: ["camera"], watches: true }, // sees its own room, even in the dark
  recording: { props: ["radio", "desk", "organ", "camera", "phone"], watches: true }, // hears its own room
  stamp: { props: ["collection", "clock", "counter", "desk", "ledger", "punch"], watches: true }, // marks the minute somebody did something
  barrier: { props: ["door", "gate", "airlock", "window", "boots", "umbrella", "crates", "barrel", "ladder", "toolbox", "varnish", "whitepaint", "glue"], watches: false }, // nobody could have passed
  note: { props: null, watches: false }, // words somebody wrote down
  state: { props: null, watches: false }, // the thing itself could not have worked, or been seen, as they claim
};

/** For places made from parts: furniture for the back wall, and the colours. */
export const FURNITURE = ["counter", "stove", "fridge", "sink", "plates", "jars", "sacks", "crates", "barrel", "sofa", "lamp", "mirror", "plant", "door", "desk", "shelves", "window",
  "helm", "bunk", "gate", "campfire", "palm", "tent", "specimens", "totem", "console", "airlock", "screens", "growlab", "tank", "pod", "lockers", "armour", "clocktall", "fireplace", "dinner", "boat", "reeds",
  "workbench", "tv", "railing", "washing", "bed", "piano", "luggage", "boiler", "mummy", "dino", "parasol", "spotlight", "costumes"];
export const BACKS = ["portholes", "sea", "jungle", "canvas", "treetops", "stars", "podwall", "panels", "portraits", "planks", "boards", "nightsky", "river", "riverwindow", "skyline", "city", "trainwindows", "pipes", "hieroglyphs", "beach", "curtains", "ropes"];
export const COLOURS = ["chilli", "turmeric", "teal", "pink", "sky", "leaf", "brown", "cream", "navy", "plum"];

/** Is this prop something the room can really show? */
export function propExists(C, room, prop) {
  if (prop === "victim") return room === C.scene;
  if (PROPS.includes(prop)) return true;
  if (typeof C.set === "string") return !!SETS[C.set]?.[room]?.includes(prop);
  return !!C.set?.[room]?.furniture?.includes(prop);
}
