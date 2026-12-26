/* Staging data for Murder on Masala Masters. DECLARATIVE ONLY: no functions, no logic, no case text (all words live in case.js).
   An LLM writes one of these per case. Colours are 0xRRGGBB integers. Positions are fractions of the room frame (x right, y down).
   A prop is { p: <id from kit/props>, x, y, s: scale, pp: { x, y, s } overrides for portrait }. Props are drawn in list order. */
window.STAGE = {
  theme: { name: "Studio 4, Kochi, at night", gateKicker: "Daily case", gateLine: "Best with sound." },
  pal: {
    ink: 0x15191c, paper: 0xf6eedb, warm: 0xf8dc8a, lamp: 0xf2b01e, red: 0xd63a26,
    field: 0x2aa7a0, field2: 0x1f8a85, fieldInk: 0x0e3d3f, night: 0x0b1719, night2: 0x16303a, hatch: 0x15474d,
  },
  /* player-visible words the kit takes from the case */
  words: { culprit: "THE KILLER", named: "You named the killer.", mapHead: "THE SET", lineupHead: "THE FOUR ON SET", backToMap: "Back to the set" },
  /* the "kitchen" retune of the synth bed */
  music: { root: 98, gain: 0.07, lfo: 0.42, lp: [260, 760], beat: [1900, 1000], simmer: 0.014, voices: [[1, "triangle", 0], [1, "sawtooth", 9], [1.5, "sine", 0], [2.01, "triangle", -7]] },
  /* recorded clips in voices/clips/<key>.mp3, with fallback durations in seconds (used while the clip is not decoded) */
  voices: {
    "intro.1": 10.7, "intro.2": 18.4, "intro.3": 9, "intro.4": 17.8, "intro.5": 14.9, confession: 15.9,
    "feba.where": 4.4, "feba.with": 4.6, "feba.hands": 3.8, "emran.where": 3.4, "emran.with": 4.3, "emran.hands": 3.4,
    "juan.where": 4.1, "juan.with": 4, "juan.hands": 4, "bob.where": 2.9, "bob.with": 2.6, "bob.hands": 3.2,
    "proof.sheet": 3, "proof.sink": 4.7, "proof.laptop": 5.7, "proof.saffron": 5.7,
  },
  /* the marks on the hands: same drawing for everyone (kind), only the colour and the glove differ */
  marks: { turmeric: { color: 0xe29a00, kind: "stain" }, flour: { color: 0xffffff, kind: "dust" } },
  rigs: {
    feba:  { skin: 0xb98058, bg: 0x7fd6cb, outfit: 0xf6eedb, coat: "chef", hair: { style: "bun", color: 0x2a1a14 }, head: { id: "toque", color: 0xfbf7ec }, features: ["smudge"], tweak: { calm: { brow: 0.02, curve: 10 } } },
    emran: { skin: 0xa9693f, bg: 0xe2563a, outfit: 0xf6eedb, coat: "chef", hair: { style: "short", color: 0x15110f }, head: { id: "bandana", color: 0xd63a26 }, features: ["stubble"], tweak: { calm: { brow: 0.17, lid: -10, curve: 2 } } },
    juan:  { skin: 0xd0a077, bg: 0xf2b01e, outfit: 0x2c5560, coat: "tee", hair: { style: "short", color: 0x3b2a22 }, head: { id: "cap", color: 0x1f4f5a, color2: 0xf6eedb }, acc: ["headset"], features: ["bags"], tweak: { calm: { brow: -0.12, browY: -2, lid: -9, curve: 3 } } },
    bob:   { skin: 0xc58f66, bg: 0xf0e2bd, outfit: 0x93aeab, coat: "apron", hair: { style: "none", color: 0x2a1c14 }, features: ["moustache"], round: 1.14, hands: { glove: 0xf6e23d }, tweak: { calm: { curve: 14, lid: -17, browY: -3 } } },
  },
  victim: { skin: 0xcf9a73, outfit: 0xf6eedb, hat: 0xffffff, moustache: 0xb9b2a4 },
  /* room recipes: wall and floor colours, the floor line, set dressing, and a small icon recipe for the map tile */
  rooms: {
    "Studio Kitchen": {
      wall: 0x1d7f84, floor: 0x2c3438, floorY: 0.72, stencil: "STUDIO 4", stencilAt: [0.2, 0.24], stencilP: [0.5, 0.27], tint: 0x2aa7a0,
      props: [
        { p: "stagelights", x: 0.5, y: 0.05, s: 1 }, { p: "onair", x: 0.5, y: 0.2, s: 1, pp: { s: 0.8 } },
        { p: "cookstation", x: 0.2, y: 0.6, s: 1.05, pp: { x: 0.3, y: 0.58, s: 0.75 } }, { p: "tvcam", x: 0.9, y: 0.64, s: 1, pp: { x: 0.82, y: 0.72, s: 0.75 } },
        { p: "judgetable", x: 0.56, y: 0.7, s: 1, pp: { x: 0.52, y: 0.5, s: 0.8 } }, { p: "biryani", x: 0.56, y: 0.57, s: 0.9, pp: { x: 0.52, y: 0.4, s: 0.8 } },
      ],
      tile: [{ p: "onair", x: 0.3, y: 0.24, s: 0.3 }, { p: "biryani", x: 0.62, y: 0.46, s: 0.4 }],
      /* the three things in reach of everyone, as set dressing in the search room only: not pickable, no glint, alike in every way */
      reach: { counter: { x: 0.836, y: 0.9, s: 1, pp: { x: 0.66, y: 0.85, s: 0.8 } }, items: [{ x: 0.74, y: 0.778, s: 0.9, pp: { x: 0.52, y: 0.785, s: 0.58 } }, { x: 0.836, y: 0.778, s: 0.9, pp: { x: 0.66, y: 0.785, s: 0.58 } }, { x: 0.93, y: 0.778, s: 0.9, pp: { x: 0.8, y: 0.785, s: 0.58 } }] },
    },
    "Spice Pantry": {
      wall: 0xb9781c, floor: 0x4a2c1b, floorY: 0.74, stencil: "SPICE PANTRY", stencilAt: [0.5, 0.08], stencilP: [0.5, 0.07], tint: 0xe9ad2c,
      props: [
        { p: "shelfjars", x: 0.3, y: 0.46, s: 1, pp: { x: 0.5, y: 0.3, s: 0.9 } }, { p: "shelfjars", x: 0.76, y: 0.46, s: 0.9, pp: { x: 0.5, y: 0.58, s: 0.9 } },
        { p: "chillisacks", x: 0.52, y: 0.76, s: 1, pp: { x: 0.5, y: 0.82, s: 0.9 } },
      ],
      tile: [{ p: "shelfjars", x: 0.5, y: 0.34, s: 0.32 }, { p: "chillisacks", x: 0.5, y: 0.66, s: 0.24 }],
    },
    "Green Room": {
      wall: 0x2e6a5e, floor: 0x3b2b2a, floorY: 0.74, stencil: "GREEN ROOM", stencilAt: [0.5, 0.1], stencilP: [0.5, 0.07], tint: 0x4fb597,
      props: [
        { p: "mirror", x: 0.28, y: 0.42, s: 1, pp: { x: 0.5, y: 0.26, s: 0.85 } }, { p: "couch", x: 0.6, y: 0.7, s: 1, pp: { x: 0.5, y: 0.62, s: 0.8 } },
        { p: "sidetable", x: 0.9, y: 0.72, s: 1, pp: { x: 0.84, y: 0.86, s: 0.8 } },
      ],
      tile: [{ p: "mirror", x: 0.3, y: 0.38, s: 0.3 }, { p: "couch", x: 0.7, y: 0.58, s: 0.32 }],
    },
    "Walk-in Freezer": {
      wall: 0x8fbfd0, floor: 0x44606b, floorY: 0.74, stencil: "WALK-IN", stencilAt: [0.5, 0.06], stencilP: [0.5, 0.07], tint: 0x9fd4e6,
      props: [
        { p: "frost", x: 0.5, y: 0.4, s: 1 }, { p: "freezerdoor", x: 0.14, y: 0.55, s: 1, pp: { x: 0.2, y: 0.5, s: 0.8 } },
        { p: "hangracks", x: 0.5, y: 0.2, s: 1, pp: { s: 0.7 } }, { p: "dishpit", x: 0.8, y: 0.76, s: 1, pp: { x: 0.62, y: 0.86, s: 0.75 } },
      ],
      tile: [{ p: "freezerdoor", x: 0.32, y: 0.4, s: 0.3 }, { p: "frost", x: 0.7, y: 0.4, s: 0.3 }],
    },
  },
  /* where each exhibit lies, and its art id (a prop id from kit/props) */
  exhibits: {
    WHITES:  { art: "whites", room: "Studio Kitchen", x: 0.12, y: 0.74, s: 1.1, pp: { x: 0.24, y: 0.72, s: 1.2 } },
    MEDIC:   { art: "medicnote", room: "Studio Kitchen", x: 0.8, y: 0.44, s: 1.5, pp: { x: 0.86, y: 0.2, s: 1.2 } },
    SAFFRON: { art: "tin", room: "Spice Pantry", x: 0.14, y: 0.78, s: 1.5, pp: { x: 0.24, y: 0.7, s: 1.4 } },
    LAPTOP:  { art: "laptop", room: "Green Room", x: 0.91, y: 0.6, s: 1.4, pp: { x: 0.8, y: 0.75, s: 1.3 } },
    SHEET:   { art: "clipboard", room: "Green Room", x: 0.12, y: 0.62, s: 1.5, pp: { x: 0.18, y: 0.52, s: 1.3 } },
    SINK:    { art: "sink", room: "Walk-in Freezer", x: 0.84, y: 0.62, s: 1.5, pp: { x: 0.74, y: 0.62, s: 1.3 } },
  },
  /* the four reconstruction slots, in order (the last one is always "who") */
  slots: ["Where", "With what", "The mark", "Who"],
  /* the guided first move: one statement x exhibit pair (the only hint besides the "early" text) */
  guide: { s: "feba.where", e: "SAFFRON" },
  /* the things in reach of everyone: the prop ids, in the order of the options of CASE.RECON[key] (the weapon is never marked) */
  reach: { key: "weapon", props: ["cleaver", "rollingpin", "pressurecooker"], sub: "In reach of everyone" },
  /* the case file the player can reopen: sections in order, the intro text each one shows (CASE.scenes keys) and its narrator clip */
  casefile: {
    title: "CASE FILE", replay: "Replay intro", hear: "hear it", body: "BODY FOUND",
    sections: [
      { id: "victim", head: "THE VICTIM", ref: "victim", voice: "intro.2" }, { id: "map", head: "THE SET", voice: "intro.2" },
      { id: "crew", head: "THE CREW", ref: "crew", voice: "intro.3" }, { id: "evidence", head: "THE EVIDENCE", ref: "evidence", voice: "intro.4" },
      { id: "job", head: "THE JOB", ref: "job", voice: "intro.5" },
    ],
  },
  /* the map: CASE.rooms in order, row by row. Per-tile tilt of the paper tile. */
  map: { cols: 2, tilt: [-0.018, 0.015, 0.012, -0.014], bodyMarker: { dx: 0.3, dy: 0.62 } },
  /* the cold open. chapters follow CASE.scenes, one narrator clip each; `min` is the silent length in seconds
     (a narrated chapter lasts as long as its clip). beats: how many studio lights, smoke puffs. */
  intro: {
    set: "Studio Kitchen",
    /* set pieces the cold open plays with: lamps that clack on, a sign that glows, a pan that flares, the thing the camera pushes in on, and the victim prop on its anchor */
    lights: "stagelights", sign: "onair", flare: "cookstation", focus: "judgetable", victim: { prop: "victim", at: "biryani", dy: -12, s: 0.95 },
    beats: { lights: 6, puffs: 16 }, title: "title.1",
    chapters: [
      { id: "open", voice: "intro.1", min: 12, text: ["title.0", "title.2"] },
      { id: "table", voice: "intro.2", min: 8.5, text: ["victim"] },
      { id: "crew", voice: "intro.3", min: 5.5, text: ["crew"] },
      { id: "evidence", voice: "intro.4", min: 17.8, text: ["evidence"] },
      { id: "job", voice: "intro.5", min: 14.9, text: ["job"] },
    ],
  },
};
