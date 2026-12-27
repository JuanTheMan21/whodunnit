// Every place a case can happen in. Plain data: the planner picks a world and three of its rooms, the game builds them.
// A room is { name, wall, trim, floor, back, furniture }. "back" is a painted backdrop from scenery.js.
// exit: this room has the only way out, so it is always one of the three.
// outside / sealed: what "outside" is here, and the fact that proves nobody used the way out. door: what is drawn for it.
const r = (name, wall, trim, floor, back, furniture, more = {}) => ({ name, wall, trim, floor, back, furniture, ...more });

export const WORLDS = {
  ferry: {
    theme: "the last ferry of the night, stuck in fog", outside: "out on deck", victims: ["captain", "mayor"], outfits: ["sailor", "deckhand", "steward", "engineer"], door: "door",
    sealed: "varnish spilled right across the only door to the deck when the lights failed, and it has set without a single mark in it",
    rooms: {
      galley: r("Galley", "turmeric", "chilli", "teal", null, ["fridge", "stove", "plates"]),
      saloon: r("Saloon", "teal", "cream", "brown", "portholes", ["door", "sofa", "plant", "lamp"], { exit: true }),
      wheelhouse: r("Wheelhouse", "sky", "navy", "navy", "sea", ["helm", "shelves", "barrel"]),
      cabin: r("Cabin", "pink", "chilli", "cream", "portholes", ["bunk", "desk", "mirror"]),
    },
  },
  jungle: {
    theme: "a jungle research camp in the rain", outside: "out among the trees", victims: ["explorer", "mayor"], outfits: ["ranger", "botanist", "guide", "digger"], door: "gate",
    sealed: "the mud at the only gate is soft from the rain, and perfectly smooth, with not one footprint in it",
    rooms: {
      camp: r("Camp", "leaf", "brown", "brown", "jungle", ["gate", "campfire", "palm", "tent"], { exit: true }),
      lab: r("Lab Tent", "cream", "leaf", "teal", "canvas", ["specimens", "desk", "crates"]),
      lookout: r("Lookout", "sky", "brown", "leaf", "treetops", ["palm", "totem", "barrel"]),
      stores: r("Stores", "turmeric", "brown", "brown", "canvas", ["shelves", "sacks", "crates"]),
    },
  },
  space: {
    theme: "a space station orbiting Mars", outside: "outside on a spacewalk", victims: ["astronaut", "captain"], outfits: ["pilot", "medic", "miner", "scientist"], door: "airlock",
    sealed: "the counter on the airlock still says zero, so the only door out has not been opened today",
    rooms: {
      bridge: r("Bridge", "navy", "teal", "navy", "stars", ["console", "airlock", "screens"], { exit: true }),
      garden: r("Garden Pod", "teal", "leaf", "leaf", "podwall", ["growlab", "tank", "plant"]),
      sleep: r("Sleep Pod", "plum", "pink", "navy", "stars", ["pod", "lockers", "lamp"]),
      mess: r("Mess", "sky", "chilli", "cream", "podwall", ["fridge", "counter", "console"]),
    },
  },
  mansion: {
    theme: "an old hill mansion on the night of a dinner party", outside: "out in the grounds", victims: ["mayor", "chef"], outfits: ["butler", "guest", "heir", "cook"], door: "door",
    sealed: "the front door is bolted on the inside, and a spider has spun a whole web across the bolt",
    rooms: {
      hall: r("Hall", "chilli", "turmeric", "brown", "panels", ["door", "armour", "clocktall", "plant"], { exit: true }),
      library: r("Library", "teal", "brown", "chilli", "panels", ["shelves", "fireplace", "sofa"]),
      dining: r("Dining Room", "navy", "turmeric", "chilli", "portraits", ["dinner", "window", "mirror"]),
      kitchen: r("Kitchen", "cream", "teal", "navy", null, ["stove", "sink", "plates"]),
    },
  },
  river: {
    theme: "a riverside boathouse on a misty night", outside: "out on the jetty", victims: ["captain", "explorer"], outfits: ["angler", "rower", "painter", "waiter"], door: "door",
    sealed: "there is frost all over the handle of the only door to the jetty, and nobody has touched it",
    rooms: {
      boathouse: r("Boathouse", "teal", "brown", "brown", "planks", ["boat", "door", "barrel"], { exit: true }),
      veranda: r("Veranda", "sky", "cream", "brown", "river", ["reeds", "crates", "lamp"]),
      tearoom: r("Tea Room", "pink", "chilli", "cream", "riverwindow", ["counter", "sofa", "plates"]),
      workshop: r("Workshop", "turmeric", "navy", "navy", "planks", ["workbench", "shelves", "barrel"]),
    },
  },
  flat: {
    theme: "a top floor city flat on festival night", outside: "down in the street", victims: ["chef", "mayor"], outfits: ["partygoer", "neighbour", "musician", "landlord"], door: "door",
    sealed: "the front door was painted an hour before, and the wet paint across the gap has not been broken",
    rooms: {
      lounge: r("Lounge", "plum", "turmeric", "brown", "skyline", ["door", "sofa", "tv", "plant"], { exit: true }),
      balcony: r("Balcony", "navy", "cream", "teal", "city", ["railing", "washing", "plant"]),
      kitchen: r("Kitchen", "turmeric", "teal", "cream", null, ["fridge", "stove", "sink"]),
      bedroom: r("Bedroom", "pink", "navy", "chilli", "skyline", ["bed", "mirror", "lamp"]),
    },
  },
  train: {
    theme: "a sleeper train stuck in the snow", outside: "out in the snow", victims: ["mayor", "captain"], outfits: ["porter", "skier", "traveller", "steward"], door: "door",
    sealed: "snow has drifted knee high against the only carriage door, and it is perfectly smooth",
    rooms: {
      dining: r("Dining Car", "chilli", "turmeric", "navy", "trainwindows", ["dinner", "counter", "lamp"]),
      lounge: r("Lounge Car", "teal", "brown", "chilli", "trainwindows", ["door", "sofa", "piano"], { exit: true }),
      sleeper: r("Sleeper", "navy", "cream", "plum", "trainwindows", ["bunk", "luggage", "mirror"]),
      engine: r("Engine", "brown", "navy", "brown", "pipes", ["boiler", "barrel", "crates"]),
    },
  },
  museum: {
    theme: "a museum of odd things, after closing time", outside: "out in the square", victims: ["explorer", "mayor"], outfits: ["guard", "curator", "restorer", "collector"], door: "door",
    sealed: "the wax seal the guard put on the only door at six o'clock is still whole",
    rooms: {
      egypt: r("Egypt Room", "turmeric", "teal", "brown", "hieroglyphs", ["mummy", "totem", "crates"]),
      bones: r("Bone Hall", "teal", "cream", "navy", "portraits", ["dino", "door", "plant"], { exit: true }),
      armoury: r("Armoury", "chilli", "navy", "cream", "panels", ["armour", "shelves", "mirror"]),
      office: r("Office", "leaf", "brown", "brown", "panels", ["desk", "shelves", "lamp"]),
    },
  },
  beach: {
    theme: "a beach hotel cut off by the tide", outside: "out on the sand", victims: ["chef", "captain"], outfits: ["surfer", "diver", "barkeep", "lifeguard"], door: "gate",
    sealed: "the tide has washed the sand at the only gate flat, and there is not a footprint in it",
    rooms: {
      terrace: r("Terrace", "sky", "chilli", "turmeric", "beach", ["gate", "parasol", "palm"], { exit: true }),
      bar: r("Tiki Bar", "leaf", "turmeric", "brown", "planks", ["counter", "jars", "barrel"]),
      lobby: r("Lobby", "pink", "teal", "cream", "riverwindow", ["desk", "luggage", "plant"]),
      suite: r("Suite", "teal", "pink", "chilli", "beach", ["bed", "mirror", "lamp"]),
    },
  },
  theatre: {
    theme: "a theatre on opening night", outside: "out in the street", victims: ["mayor", "santa"], outfits: ["actor", "clown", "usher", "dancer"], door: "door",
    sealed: "the stage door is still chained on the inside, and the dust on the padlock has not been touched",
    rooms: {
      stage: r("Stage", "chilli", "turmeric", "brown", "curtains", ["spotlight", "piano", "crates"]),
      wings: r("Wings", "navy", "chilli", "navy", "ropes", ["door", "costumes", "barrel"], { exit: true }),
      dressing: r("Dressing Room", "pink", "turmeric", "teal", null, ["mirror", "costumes", "sofa"]),
      foyer: r("Foyer", "plum", "turmeric", "chilli", "portraits", ["counter", "plant", "lamp"]),
    },
  },
};
