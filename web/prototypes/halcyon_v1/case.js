/* Halcyon Relay, daily format v1. Checked by check_case.mjs (reads the block between the markers). */
/*CASE-BEGIN*/
const CASE = {
  id: "0414",
  title: "The Dark on Halcyon Relay",
  killer: "nadia",
  strikes: 3,
  moment: "when the lights went out",
  rules: {
    head: "Four crew. One killer. Everyone lies once.",
    lines: [
      "Each of them tells exactly one lie, and you can prove every one with an exhibit.",
      "Breaking a lie always gets you something true. Most secrets are not murder.",
      "Find where, with what and the mark. Only one person fits all three.",
      "Ask is free. A wrong confrontation is a strike. Three strikes and the case is closed on you."
    ]
  },
  /* 2×2 map, row by row. */
  rooms: ["Hydroponics", "Comms", "Galley", "Engineering"],
  bodyFound: "Comms",
  /* Live text for the five intro screens. Every reconstruction option must appear here. */
  scenes: {
    title: ["Halcyon Relay. Saturn orbit, day 212.", "The Dark on Halcyon Relay", "Then the lights went out."],
    victim: "Tomas Reyne, 54, station chief. Four modules: Hydroponics, Comms, the Galley and Engineering. When the lights came back he was slumped at the Comms desk, as if he had fallen in the dark. Nobody believes he fell.",
    crew: "Four crew aboard, and no ship docked in nine days. Look at their hands: spore pollen on three of them, reactor grease on one.",
    evidence: "Six exhibits. Three things were in reach of everyone that night: the wrench, a torch and the extinguisher. Hydroponics mists its floor every time the power cycles.",
    job: "Everyone lies once. Find where he was killed, with what, and the mark the killer carries: spore pollen, reactor grease or frost burn. Then name who."
  },
  SUS: {
    dex:   { name: "Dex Okafor", short: "Dex", role: "Engineer", line: "Keeps the reactor and the lamps running.", why: "Tomas was writing him up for a botched repair.", mark: "reactor grease" },
    nadia: { name: "Nadia Ferro", short: "Nadia", role: "Botanist", line: "Six years of seed lines in Hydroponics. Hers alone.", why: "The chief's cut list would vent her racks.", mark: "spore pollen" },
    june:  { name: "June Halloran", short: "June", role: "Medic", line: "Patched up everyone aboard. Wants to go home.", why: "Tomas refused her transfer home, twice.", mark: "spore pollen" },
    rafe:  { name: "Rafe Kowal", short: "Rafe", role: "Comms officer", line: "Second in command. Trades Nadia for mint.", why: "Tomas found out about his drinking.", mark: "spore pollen" }
  },
  ORDER: ["dex", "nadia", "june", "rafe"],
  CARDS: [
    { id: "where", name: "Where", ask: "Where were you when the lights went out?", icon: "pin" },
    { id: "with",  name: "With", ask: "Who was with you?", icon: "pair" },
    { id: "grab",  name: "Torch", ask: "Did you grab a torch?", icon: "torch" }
  ],
  /* role: lie = breaks a lie · weapon / mark = settles the reconstruction. */
  EV: {
    DOCK:   { no: "A", role: "lie", name: "Torch dock", title: "Hydroponics torch dock", short: "Lifted by N. Ferro", t: "The dock's palm lock released its torch when the lights went out. Palm on file: N. Ferro." },
    LOCKER: { no: "B", role: "lie", name: "Torch roster", title: "Station torch roster", short: "None to R. Kowal", t: "Every torch aboard is palm-locked to a dock or a locker. All night, not one released to R. Kowal's palm. His own sat in its charger in the Comms locker." },
    DESK:   { no: "C", role: "lie", name: "Comms desk", title: "Comms desk record", short: "J. Halloran logged in", t: "J. Halloran's login opened the chief's personnel file on the Comms desk, on backup power, the moment the lights went out. Her thumb is on the reader." },
    METER:  { no: "D", role: "lie", name: "Multimeter", title: "Dex's multimeter", short: "Clipped to rack three", t: "Dex Okafor's multimeter, still clipped into the lamp circuit on rack three in Hydroponics, with his hand-set probes. Its log shows the short that blacked out the station." },
    SCAN:   { no: "E", role: "weapon", name: "Auto-med scan", title: "The station auto-med's scan", short: "Round, heavy, lens glass", t: "One blow to the back of the head with something round and heavy. Flecks of torch-lens glass in the wound." },
    COLLAR: { no: "F", role: "mark", name: "His jacket", title: "The chief's jacket", short: "Wet back, pollen hand", t: "Soaked across the back by floor mist. Only Hydroponics mists its floor, and Comms is bone dry. On the collar, a handprint in violet spore pollen." }
  },
  /* face = what the statement claims. real = the truth, which only exhibit facts may reveal to the solver. */
  ANS: {
    dex: {
      where: { line: "Engineering, at the breakers. I got the power back.", short: "Engineering", lie: true, face: { at: "Engineering" }, real: { at: "Hydroponics" } },
      with:  { line: "Couldn't tell you. It was pitch black.", short: "Couldn't see", lie: false },
      grab:  { line: "First thing I did. You don't go near a reactor blind.", short: "Took a torch", lie: false, face: { torch: true }, real: { torch: true } }
    },
    nadia: {
      where: { line: "Hydroponics. Where else would I be?", short: "Hydroponics", lie: false, face: { at: "Hydroponics" }, real: { at: "Hydroponics" } },
      with:  { line: "Tomas, shouting about the cut list. I couldn't see him.", short: "Tomas, shouting", lie: false },
      grab:  { line: "No. I know my racks in the dark.", short: "No torch", lie: true, face: { torch: false }, real: { torch: true } }
    },
    june: {
      where: { line: "Hydroponics, picking feverfew for the med kit.", short: "Hydroponics", lie: true, face: { at: "Hydroponics" }, real: { at: "Comms" } },
      with:  { line: "Nobody. I was on my own.", short: "Alone", lie: false },
      grab:  { line: "Yes. Grabbed one from the Comms dock.", short: "Took a torch", lie: false, face: { torch: true }, real: { torch: true } }
    },
    rafe: {
      where: { line: "Hydroponics, at the back with the mint.", short: "Hydroponics", lie: false, face: { at: "Hydroponics" }, real: { at: "Hydroponics" } },
      with:  { line: "Couldn't see. I heard the chief shouting, and someone up a ladder rattling the lamps.", short: "Couldn't see", lie: false },
      grab:  { line: "Course I did. Everyone did.", short: "Took a torch", lie: true, face: { torch: true }, real: { torch: false } }
    }
  },
  /* Statement × exhibit pairs that prove a lie. `needs` = proofs that must already be found. */
  RULES: [
    { s: "nadia.grab", e: "DOCK",   proof: "dock" },
    { s: "rafe.grab",  e: "LOCKER", proof: "locker" },
    { s: "june.where", e: "DESK",   proof: "desk" },
    { s: "dex.where",  e: "METER",  proof: "meter" }
  ],
  /* facts: what the exhibit proves, with its source. `say` is colour only and carries no facts. */
  PROVEN: {
    dock:   { lies: ["nadia.grab"], facts: [{ who: "nadia", key: "torch", value: true, src: "DOCK" }], head: "Nadia took a torch.", sub: "Her palm opened the Hydroponics dock the moment the lights went out.", say: "Fine. I had a torch. So did everyone." },
    locker: { lies: ["rafe.grab"], facts: [{ who: "rafe", key: "torch", value: false, src: "LOCKER" }], head: "Rafe had no torch.", sub: "No torch aboard released to his palm all night. His own never left its charger.", say: "I had a bottle, not a torch. Home-brew. Don't tell the chief. Well." },
    desk:   { lies: ["june.where"], facts: [{ who: "june", key: "at", value: "Comms", src: "DESK" }], head: "June was in Comms, not Hydroponics.", sub: "Her login and her thumb were on the Comms desk the moment the lights went out.", say: "I wanted to know why he kept saying no. I left before anyone came in." },
    meter:  { lies: ["dex.where"], facts: [{ who: "dex", key: "at", value: "Hydroponics", src: "METER" }], head: "Dex was in Hydroponics, not Engineering.", sub: "His meter was clipped to rack three, and its short caused the blackout.", say: "I blacked out the station. Off the books, fixing her lamps. That's all I did." }
  },
  /* The murder profile. Each value is settled by an exhibit (src). */
  CRIME: {
    at:    { value: "Hydroponics", src: "COLLAR" },
    torch: { value: true, src: "SCAN" },
    mark:  { value: "spore pollen", src: "COLLAR" }
  },
  RECON: [
    { key: "at", q: "Where was he killed?", opts: ["Comms", "Hydroponics", "Engineering"], values: ["Comms", "Hydroponics", "Engineering"], a: 1, why: "His back was soaked by floor mist, and only Hydroponics mists its floor. He was moved to Comms." },
    { key: "torch", q: "With what?", opts: ["The wrench", "A torch", "The extinguisher"], values: [false, true, false], a: 1, why: "Round, heavy, and lens glass in the wound: a torch." },
    { key: "mark", q: "What mark does the killer carry?", opts: ["Spore pollen", "Reactor grease", "Frost burn"], values: ["spore pollen", "reactor grease", "frost burn"], a: 0, why: "A handprint in spore pollen on his collar." }
  ],
  BREAK: "When the lights went, he found me in the dark, shouting that the racks were being vented. Six years of seed lines, gone to save power. The torch was in my hand. Afterwards I carried him to Comms, so it would look like he fell at his desk."
};
/*CASE-END*/
window.CASE = CASE;
