/* Murder on Masala Masters, daily format v1.1 (balanced cards). Checked by ../halcyon_v1/check_case.mjs (reads the block between the markers). */
/*CASE-BEGIN*/
const CASE = {
  id: "1120",
  format: "daily-v1.1",
  title: "Murder on Masala Masters",
  killer: "emran",
  strikes: 3,
  moment: "when the cameras cut",
  rules: {
    head: "Four on set. One killer. Everyone lies once.",
    lines: [
      "Each of them tells exactly one lie. Search the rooms for exhibits: they are your proof.",
      "Tap a statement, then the exhibit that breaks it. Breaking a lie always gets you something true. Most secrets are not murder.",
      "Find where, with what and the mark. Only one person fits all three.",
      "Ask is free. A wrong confrontation is a strike. Three strikes and the case is closed on you."
    ]
  },
  /* 2×2 map, row by row. */
  rooms: ["Spice Pantry", "Studio Kitchen", "Green Room", "Walk-in Freezer"],
  bodyFound: "Studio Kitchen",
  /* Live text for the intro screens. Every reconstruction option must appear here. */
  scenes: {
    title: ["Masala Masters, the live finale. Studio 4, Kochi.", "Murder on Masala Masters", "Then the smoke alarm blew, and the cameras cut."],
    victim: "Chef Rocky Fernandes, 58, head judge. Four rooms on set: the Studio Kitchen, the Spice Pantry, the Green Room and the Walk-in Freezer. When the smoke cleared he was face down in the judging biryani, as if he had choked. Nobody believes he choked.",
    crew: "Four people on set, and the doors locked for the live show. Look at their hands: turmeric on three of them, flour on one.",
    evidence: "Three things were in reach of everyone that night: the cleaver, a rolling pin and the pressure cooker. Only one of them killed him. Six exhibits are hidden around the set. Find them: they are your proof. And only the Spice Pantry keeps open sacks of chilli.",
    job: "Everyone lies exactly once. Hold an exhibit up against a statement to break the lie. Then find where he was killed, with what, and the mark the killer carries: turmeric, flour or frost burn. Then name who."
  },
  SUS: {
    feba:  { name: "Feba John", short: "Feba", role: "Contestant, desserts", line: "Undefeated on desserts. Hates losing more than anything.", why: "Rocky called her biryani hospital food, on air.", mark: "flour" },
    emran: { name: "Emran Hashmi", short: "Emran", role: "Contestant, biryani", line: "Cooks his late mother's masala. Never writes it down.", why: "Rocky printed that masala in his new book, under his own name.", mark: "turmeric" },
    juan:  { name: "Juan Antony", short: "Juan", role: "Producer", line: "Built the show from nothing. Sleeps in the Green Room.", why: "Rocky was about to walk, and take the show with him.", mark: "turmeric" },
    bob:   { name: "Bob", short: "Bob", role: "Dishwasher", line: "Just Bob. Nobody knows his surname. Nobody asks.", why: "Rocky docked his wages for every chipped plate.", mark: "turmeric" }
  },
  ORDER: ["feba", "emran", "juan", "bob"],
  /* One card per reconstruction axis family: where (room), hands (weapon), with (alibi, which also places you). No card names an answer. */
  CARDS: [
    { id: "where", name: "Where", ask: "Where were you when the cameras cut?", icon: "pin" },
    { id: "with",  name: "With", ask: "Who was with you?", icon: "pair" },
    { id: "hands", name: "Hands", ask: "What was in your hands?", icon: "hand" }
  ],
  /* role: lie = breaks a lie · weapon / mark = settles the reconstruction. */
  EV: {
    SHEET:   { no: "A", role: "lie", name: "Prop sheet", title: "The prop rack sign-out sheet", short: "Pin 2 to E. Hashmi", t: "Every utensil on set is signed out on the prop sheet. Rolling pin 2: signed out to E. Hashmi just before the cameras cut. Never returned." },
    SINK:    { no: "B", role: "lie", name: "Dish-pit sink", title: "The dish-pit sink", short: "Bob's pin, soaking", t: "Bob's own rolling pin, his name burned into the handle, soaking in the dish-pit sink under dough that set hard hours ago. Hanging wet beside it, the cleaver he signed out for the onions." },
    LAPTOP:  { no: "C", role: "lie", name: "Green Room laptop", title: "The Green Room laptop", short: "J. Antony logged in", t: "J. Antony's login opened Rocky's new contract, with a rival channel, on the Green Room laptop the moment the cameras cut. His thumbprint is on the trackpad. Nobody else was logged in." },
    SAFFRON: { no: "D", role: "lie", name: "Saffron tin", title: "The Spice Pantry saffron tin", short: "Feba's floury thumbprint", t: "Knocked off the Spice Pantry shelf the moment the smoke alarm blew, full of dyed corn silk instead of saffron. Feba John's floury thumbprint is pressed into the spill, and her own rolling pin lies in it." },
    MEDIC:   { no: "E", role: "weapon", name: "Medic's note", title: "The set medic's note", short: "Long, round, wooden", t: "One blow to the back of the head with something long, round and wooden. No cut, no burn. The splinters in the wound match the polished wood of a rolling pin." },
    WHITES:  { no: "F", role: "mark", name: "His chef's whites", title: "Rocky's chef's whites", short: "Chilli back, turmeric hand", t: "Red chilli powder ground into the back of his whites. Only the Spice Pantry keeps open chilli sacks, and the Studio Kitchen is spotless. On the collar, a handprint in turmeric yellow." }
  },
  /* face = what the statement claims. real = the truth, which only exhibit facts may reveal to the solver. */
  ANS: {
    feba: {
      where: { line: "At my station in the Studio Kitchen, guarding my dessert.", short: "Studio Kitchen", lie: true, face: { at: "Studio Kitchen" }, real: { at: "Spice Pantry" } },
      with:  { line: "Nobody. The smoke was so thick I couldn't see my own hands.", short: "Nobody", lie: false },
      hands: { line: "Flour, up to my elbows. Desserts are messy.", short: "Flour", lie: false }
    },
    emran: {
      where: { line: "The Spice Pantry. My masala, my shelf. Where else?", short: "Spice Pantry", lie: false, face: { at: "Spice Pantry" }, real: { at: "Spice Pantry" } },
      with:  { line: "Rocky, yelling about the final. I couldn't see him through the smoke.", short: "Rocky, yelling", lie: false },
      hands: { line: "The pressure cooker. My biryani was on the boil.", short: "Pressure cooker", lie: true, face: { weapon: "cooker" }, real: { weapon: "pin" } }
    },
    juan: {
      where: { line: "Everywhere. It's a live finale. A producer never stands still.", short: "Everywhere", lie: false },
      with:  { line: "Bob. We were in the Spice Pantry, checking the prawns for the final.", short: "Bob, in the pantry", lie: true, face: { at: "Spice Pantry" }, real: { at: "Green Room" } },
      hands: { line: "A rolling pin off the prop rack, to look busy on camera.", short: "Rolling pin", lie: false, face: { weapon: "pin" }, real: { weapon: "pin" } }
    },
    bob: {
      where: { line: "Spice Pantry, at the back with the prawns.", short: "Spice Pantry", lie: false, face: { at: "Spice Pantry" }, real: { at: "Spice Pantry" } },
      with:  { line: "Nobody. Just me and the prawns.", short: "Nobody", lie: false },
      hands: { line: "A rolling pin, course. Bob always has one.", short: "Rolling pin", lie: true, face: { weapon: "pin" }, real: { weapon: "cleaver" } }
    }
  },
  /* Statement × exhibit pairs that prove a lie. `needs` = proofs that must already be found. */
  RULES: [
    { s: "emran.hands", e: "SHEET",   proof: "sheet" },
    { s: "bob.hands",   e: "SINK",    proof: "sink" },
    { s: "juan.with",   e: "LAPTOP",  proof: "laptop" },
    { s: "feba.where",  e: "SAFFRON", proof: "saffron" }
  ],
  /* facts: what the exhibit proves, with its source. `say` is colour only and carries no facts. */
  PROVEN: {
    sheet:   { lies: ["emran.hands"], facts: [{ who: "emran", key: "weapon", value: "pin", src: "SHEET" }], head: "Emran had a rolling pin, not the cooker.", sub: "Pin 2 was signed out to him before the cameras cut, and it never came back.", say: "Fine, I had a pin. Half the set had one." },
    sink:    { lies: ["bob.hands"], facts: [{ who: "bob", key: "weapon", value: "cleaver", src: "SINK" }], head: "Bob had the cleaver, not a pin.", sub: "His own pin was soaking in the sink all evening. The cleaver he signed out hangs beside it.", say: "I was eating the prawns. The competition prawns. Don't put that on telly." },
    laptop:  { lies: ["juan.with"], facts: [{ who: "juan", key: "at", value: "Green Room", src: "LAPTOP" }], head: "Juan was alone in the Green Room, not with Bob.", sub: "His login and his thumb were on the Green Room laptop the moment the cameras cut.", say: "Rocky was jumping to a rival channel. I had to read the contract myself. I never went near him." },
    saffron: { lies: ["feba.where"], facts: [{ who: "feba", key: "at", value: "Spice Pantry", src: "SAFFRON" }, { who: "feba", key: "weapon", value: "pin", src: "SAFFRON" }], head: "Feba was in the Spice Pantry, with her rolling pin.", sub: "Her floury thumbprint, and her own pin, are in the saffron tin's spill on the pantry floor.", say: "I swapped Emran's saffron for corn silk. Petty, I know. That's all I did." }
  },
  /* The murder profile. Each value is settled by an exhibit (src). */
  CRIME: {
    at:     { value: "Spice Pantry", src: "WHITES" },
    weapon: { value: "pin", src: "MEDIC" },
    mark:   { value: "turmeric", src: "WHITES" }
  },
  RECON: [
    { key: "at", q: "Where was he killed?", opts: ["Studio Kitchen", "Spice Pantry", "Green Room"], values: ["Studio Kitchen", "Spice Pantry", "Green Room"], a: 1, why: "Chilli powder ground into his back, and only the Spice Pantry keeps open sacks. He was moved to the Studio Kitchen." },
    { key: "weapon", q: "With what?", opts: ["The cleaver", "A rolling pin", "The pressure cooker"], values: ["cleaver", "pin", "cooker"], a: 1, why: "Long, round and wooden, with splinters of polished wood in the wound: a rolling pin." },
    { key: "mark", q: "What mark does the killer carry?", opts: ["Turmeric", "Flour", "Frost burn"], values: ["turmeric", "flour", "frost burn"], a: 0, why: "A handprint in turmeric yellow on his collar." }
  ],
  BREAK: "When the smoke came down, Rocky found me in the pantry, laughing that my mother's masala was his now, printed in his book under his name. The pin was in my hand. Afterwards I dragged him to the judging table, so it would look like he choked on his own biryani."
};
/*CASE-END*/
window.CASE = CASE;
