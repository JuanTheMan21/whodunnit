/* Staging data for The F Files. DECLARATIVE ONLY: no functions, no logic, no case text (all words live in case.js).
   Colours are 0xRRGGBB integers. Positions are fractions of the room frame (x right, y down). A prop is { p, x, y, s, pp: {x, y, s} for portrait }.
   The cat rigs, the victim and the marks are set by stage_rigs.js (loaded after this file); the entries here are placeholders it overrides. */
window.STAGE = {
  theme: { name: "A building at night, back from Mumbai", gateKicker: "Case file", gateLine: "Best with sound." },
  /* a night-city palette: indigo nights, a warm streetlight, coral and teal paper */
  pal: {
    ink: 0x15162b, paper: 0xf7ecd8, warm: 0xffd27a, lamp: 0xf5a623, red: 0xe8453c,
    field: 0xf2a43a, field2: 0x23846f, fieldInk: 0x141a3d, night: 0x0a0c1f, night2: 0x1a2050, hatch: 0x2b2f78,
  },
  words: { culprit: "THE CULPRIT", named: "You named the culprit.", mapHead: "THE BUILDING", lineupHead: "THE FOUR SUSPECTS", backToMap: "Back to the building" },
  /* the night retune of the synth bed: lower, slower, with a minor third */
  music: { root: 82, gain: 0.07, lfo: 0.3, lp: [220, 640], beat: [1700, 900], simmer: 0.01, voices: [[1, "triangle", 0], [1, "sine", 7], [1.5, "sine", 0], [1.19, "sine", 3], [2.01, "triangle", -6]] },
  /* recorded clips in cases/ffiles/clips/<key>.mp3, with fallback durations in seconds (used while the clip is not decoded) */
  voiceDir: "cases/ffiles/clips/",
  voices: {
    "intro.1": 11.1, "intro.2": 17.0, "intro.3": 6.8, "intro.4": 15.2, "intro.5": 19.2, confession: 13.7,
    "feba.where": 2.9, "feba.with": 4.1, "feba.hands": 5.3, "juan.where": 3.2, "juan.with": 5.1, "juan.hands": 4.3,
    "bob.where": 2.5, "bob.with": 3.4, "bob.hands": 4.6, "frankie.where": 2.9, "frankie.with": 2.3, "frankie.hands": 2,
    "proof.wrapper": 6.6, "proof.suitcase": 6.6, "proof.jacket": 5.6, "proof.sandal": 7.2,
  },

  /* the marks on the hands (paws): the same drawing for everyone, only the colour differs */
  marks: { iodine: { color: 0xd9822b, kind: "stain" }, "white fur": { color: 0xffffff, kind: "dust" }, "pigeon feathers": { color: 0x9aa3b8, kind: "dust" } },
  rigs: {
    feba: { skin: 0xb98058, bg: 0xff8f6b, outfit: 0xf6eedb, coat: "tee", hair: { style: "bun", color: 0x2a1a14 }, features: [], tweak: {} },
    juan: { skin: 0xd0a077, bg: 0x8fb4ff, outfit: 0x2c5560, coat: "tee", hair: { style: "short", color: 0x3b2a22 }, features: ["bags"], tweak: {} },
    bob: { skin: 0xc58f66, bg: 0xf0e2bd, outfit: 0x93aeab, coat: "tee", hair: { style: "none", color: 0x2a1c14 }, features: [], tweak: {} },
    frankie: { skin: 0xa9693f, bg: 0xf5a623, outfit: 0xe2563a, coat: "tee", hair: { style: "short", color: 0x15110f }, features: [], tweak: {} },
  },
  victim: { skin: 0xcf9a73, outfit: 0xf6eedb, hat: 0xffffff, moustache: 0xb9b2a4 },
  /* room recipes: wall and floor colours, the floor line, set dressing, and a small icon recipe for the map tile */
  rooms: {
    Rooftop: {
      wall: 0x1f2563, floor: 0x3a3f5e, floorY: 0.72, stencil: "ROOFTOP", stencilAt: [0.5, 0.1], stencilP: [0.5, 0.08], tint: 0x3d4fc4, seams: false,
      props: [
        { p: "skyline", x: 0.5, y: 0.553, s: 1, pp: { y: 0.6 } }, { p: "ledge", x: 0.5, y: 0.71, s: 1 },
        { p: "watertank", x: 0.13, y: 0.51, s: 1, pp: { x: 0.2, y: 0.595, s: 0.8 } }, { p: "antenna", x: 0.9, y: 0.52, s: 1, pp: { x: 0.88, y: 0.6, s: 0.8 } },
        { p: "fireescape", x: 0.7, y: 0.54, s: 1, pp: { x: 0.72, y: 0.62, s: 0.75 } },
        { p: "tar", x: 0.47, y: 0.76, s: 1, pp: { x: 0.5, y: 0.8, s: 0.8 } },
      ],
      tile: [{ p: "skyline", x: 0.5, y: 0.46, s: 0.7 }, { p: "watertank", x: 0.2, y: 0.5, s: 0.3 }, { p: "fireescape", x: 0.74, y: 0.55, s: 0.28 }],
    },
    Balcony: {
      wall: 0x7b3f63, floor: 0x6b4a3a, floorY: 0.72, stencil: "BALCONY", stencilAt: [0.8, 0.36], stencilP: [0.5, 0.33], tint: 0xd0577f,
      props: [
        { p: "fairylights", x: 0.5, y: 0.1, s: 1, pp: { y: 0.1 } }, { p: "balconyrail", x: 0.5, y: 0.6, s: 1, pp: { y: 0.64 } },
        { p: "balconydoor", x: 0.19, y: 0.5, s: 0.9, pp: { x: 0.28, y: 0.56, s: 0.9 } }, { p: "pottedplants", x: 0.66, y: 0.62, s: 1, pp: { x: 0.66, y: 0.66, s: 0.8 } },
        { p: "chair", x: 0.88, y: 0.55, s: 1, pp: { x: 0.88, y: 0.62, s: 0.8 } },
      ],
      tile: [{ p: "balconydoor", x: 0.3, y: 0.5, s: 0.3 }, { p: "pottedplants", x: 0.72, y: 0.58, s: 0.32 }],
    },
    Stairwell: {
      wall: 0x4f5a78, floor: 0x2c3050, floorY: 0.74, stencil: "STAIRWELL", stencilAt: [0.36, 0.1], stencilP: [0.5, 0.08], tint: 0x6f78b8,
      props: [
        { p: "flickerbulb", x: 0.5, y: 0.22, s: 1, pp: { x: 0.5, y: 0.15, s: 0.9 } }, { p: "exitsign", x: 0.84, y: 0.18, s: 1, pp: { x: 0.8, y: 0.1, s: 0.8 } },
        { p: "mailboxes", x: 0.15, y: 0.46, s: 1, pp: { x: 0.24, y: 0.3, s: 0.8 } },
        { p: "steps", x: 0.65, y: 0.57, s: 1, pp: { x: 0.55, y: 0.645, s: 0.75 } }, { p: "stairrail", x: 0.65, y: 0.57, s: 1, pp: { x: 0.55, y: 0.645, s: 0.75 } },
      ],
      tile: [{ p: "steps", x: 0.62, y: 0.5, s: 0.3 }, { p: "flickerbulb", x: 0.25, y: 0.3, s: 0.3 }],
    },
    Courtyard: {
      wall: 0x2d2a52, floor: 0x4c4a63, floorY: 0.72, stencil: "COURTYARD", stencilAt: [0.5, 0.08], stencilP: [0.5, 0.06], tint: 0xf2a43a,
      props: [
        { p: "facade", x: 0.5, y: 0.43, s: 1, pp: { y: 0.56 } }, { p: "streetlight", x: 0.13, y: 0.42, s: 0.85, pp: { x: 0.1, y: 0.48, s: 0.85 } },
        { p: "bench", x: 0.4, y: 0.62, s: 1, pp: { x: 0.4, y: 0.66, s: 0.75 } }, { p: "bins", x: 0.66, y: 0.55, s: 1, pp: { x: 0.79, y: 0.62, s: 0.7 } },
        { p: "catbowl", x: 0.24, y: 0.79, s: 1, pp: { x: 0.12, y: 0.77, s: 0.8 } },
      ],
      tile: [{ p: "streetlight", x: 0.22, y: 0.45, s: 0.2 }, { p: "bench", x: 0.66, y: 0.62, s: 0.28 }],
      /* the three things lying around, as set dressing in the search room only: not pickable, no glint, alike in every way */
      reach: { counter: { x: 0.836, y: 0.9, s: 1, pp: { x: 0.66, y: 0.85, s: 0.8 } }, items: [{ x: 0.74, y: 0.778, s: 0.9, pp: { x: 0.52, y: 0.785, s: 0.58 } }, { x: 0.836, y: 0.778, s: 0.9, pp: { x: 0.66, y: 0.785, s: 0.58 } }, { x: 0.93, y: 0.778, s: 0.9, pp: { x: 0.8, y: 0.785, s: 0.58 } }] },
    },
  },
  /* where each exhibit lies, and its art id (a prop id from kit/props) */
  exhibits: {
    WRAPPER: { art: "wrapper", room: "Rooftop", x: 0.6, y: 0.6, s: 1.3, pp: { x: 0.5, y: 0.65, s: 1.2 } },
    SANDAL: { art: "sandal", room: "Rooftop", x: 0.38, y: 0.74, s: 1.1, pp: { x: 0.5, y: 0.78, s: 1.1 } },
    SUITCASE: { art: "suitcase", room: "Balcony", x: 0.4, y: 0.66, s: 1, pp: { x: 0.5, y: 0.72, s: 1 } },
    JACKET: { art: "jacket", room: "Stairwell", x: 0.65, y: 0.43, s: 1.1, pp: { x: 0.55, y: 0.52, s: 0.95 } },
    NOTES: { art: "clinicnotes", room: "Courtyard", x: 0.62, y: 0.73, s: 0.75, pp: { x: 0.62, y: 0.69, s: 0.85 } },
    COLLAR: { art: "collar", room: "Courtyard", x: 0.42, y: 0.73, s: 0.72, pp: { x: 0.3, y: 0.74, s: 0.8 } },
  },
  /* a note for the winner, on the win result screen only */
  note: { band: "A NOTE FOR THE DETECTIVE", text: "Case closed, detective. Emran's treats are on me. — J" },
  /* the four reconstruction slots, in order (the last one is always "who") */
  slots: ["Where", "With what", "The mark", "Who"],
  /* the guided first move: one statement x exhibit pair (the only hint besides the "early" text) */
  guide: { s: "bob.with", e: "SUITCASE" },
  /* the things lying around: the prop ids, in the order of the options of CASE.RECON[key], and the crate they lie on */
  reach: { key: "weapon", props: ["vadapav", "catnip", "laser"], sub: "Lying around", counter: "reachcrate" },
  /* the case file the player can reopen */
  casefile: {
    title: "CASE FILE", replay: "Replay intro", hear: "hear it", body: "FOUND HERE",
    sections: [
      { id: "victim", head: "THE KITTEN", ref: "victim", voice: "intro.2" }, { id: "map", head: "THE BUILDING", voice: "intro.2" },
      { id: "crew", head: "THE SUSPECTS", ref: "crew", voice: "intro.3" }, { id: "evidence", head: "THE EVIDENCE", ref: "evidence", voice: "intro.4" },
      { id: "job", head: "THE JOB", ref: "job", voice: "intro.5" },
    ],
  },
  /* the map: CASE.rooms in order, row by row; the paw marks where Emran was found */
  map: { cols: 2, tilt: [-0.016, 0.014, 0.012, -0.013], bodyMarker: { dx: 0.3, dy: 0.62 }, marker: "paw" },
  /* the cold open: the Courtyard, the streetlight comes on, the photos slap down, and then the light goes out. */
  intro: {
    set: "Courtyard",
    lights: "streetlight", focus: "bench", lightsOut: true, victim: { prop: "victimcat", at: "bench", dy: -40, s: 0.36 }, zoom: { l: 1.4, p: 1.25 }, focusY: { l: 275, p: 394 },
    beats: { lights: 2, puffs: 0 }, title: "title.1",
    chapters: [
      { id: "open", voice: "intro.1", min: 12, text: ["title.0", "title.2"] },
      { id: "table", voice: "intro.2", min: 18, text: ["victim"] },
      { id: "crew", voice: "intro.3", min: 8, text: ["crew"] },
      { id: "evidence", voice: "intro.4", min: 16, text: ["evidence"] },
      { id: "job", voice: "intro.5", min: 20, text: ["job"] },
    ],
  },
};
