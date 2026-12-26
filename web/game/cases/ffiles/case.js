/* The F Files: who hurt Emran Hashmi? Daily format v1.1. Checked by web/checker/check_case.mjs (reads the block between the markers). */
/*CASE-BEGIN*/
const CASE = {
  id: "001",
  format: "daily-v1.1",
  title: "The F Files",
  killer: "frankie",
  strikes: 3,
  moment: "when the streetlight went out",
  rules: {
    head: "Four in the building. One culprit. Everyone lies once.",
    lines: [
      "Each of them tells exactly one lie. Search the rooms for exhibits: they are your proof.",
      "Tap a statement, then the exhibit that breaks it. Breaking a lie always gets you something true. Most secrets are not crimes.",
      "Find where, with what and the mark: where it happened, what started it, what the culprit carries. Only one of them fits all three.",
      "Ask is free. A wrong confrontation is a strike. Three strikes and the case is closed on you."
    ]
  },
  /* 2×2 map, row by row. */
  rooms: ["Rooftop", "Balcony", "Stairwell", "Courtyard"],
  bodyFound: "Courtyard",
  /* Live text for the intro screens. Every reconstruction option must appear here. */
  scenes: {
    title: ["Friday night. Feba's building, back from Mumbai.", "The F Files", "Then the streetlight went out."],
    victim: "Emran Hashmi: kitten, white with orange on top, recovering from a scrap and wearing the cone of shame. When the light came back he was in the Courtyard, hurt again. Not badly. He is too proud to say who did it. Four places he could have been: the Rooftop, Feba's Balcony, the Stairwell and the Courtyard. Find out who hurt him.",
    crew: "Four in the building tonight. Look closely: three of them have white fur on them somewhere. One has iodine on her hands.",
    evidence: "Three things were lying around that night: the vada pav (Feba brought back just ONE from Mumbai, for Emran), the catnip and the laser pointer. Only one of them started the fight. Six exhibits are hidden around the building. Find them: they are your proof. And only the Rooftop has fresh tar.",
    job: "Search the four places for exhibits. Ask each suspect where they were, who was with them and what they had. Everyone lies exactly once: catch all four lies with the exhibit that proves each one wrong. Then, on the Board, work out where it happened, what started it and the mark: white fur, iodine or pigeon feathers. Then name who hurt Emran."
  },
  SUS: {
    feba:    { name: "Feba John", short: "Feba", role: "Med student, Emran's human", line: "Her profile said only “F”. She made him guess the rest.", why: "Emran was sick in her stethoscope bag. Twice.", mark: "iodine" },
    juan:    { name: "Juan Antony", short: "Juan", role: "Top floor. On probation", line: "Forgot to ask her name until day three. First guess: Faith. Second guess: right.", why: "Emran hisses at him. Every single time.", mark: "white fur" },
    bob:     { name: "Bob", short: "Bob", role: "The mom. Runs the building", line: "Emran's mother. Nothing happens on this block without her say.", why: "Emran keeps stealing her spot on Feba's bed.", mark: "white fur" },
    frankie: { name: "Frankie", short: "Frankie", role: "The tom from next door", line: "Big, ginger and everywhere. Thinks the whole street is his.", why: "Emran took his spot on the wall. And all the attention.", mark: "white fur" }
  },
  ORDER: ["feba", "juan", "bob", "frankie"],
  /* One card per reconstruction axis family: where (room), with (alibi, which also places you), hands (what you had). No card names an answer. */
  CARDS: [
    { id: "where", name: "Where", ask: "Where were you when the streetlight went out?", icon: "pin" },
    { id: "with",  name: "With", ask: "Who was with you?", icon: "pair" },
    { id: "hands", name: "Hands", ask: "What did you have with you?", icon: "hand" }
  ],
  /* role: lie = breaks a lie · weapon / mark = settles the reconstruction. */
  EV: {
    WRAPPER:  { no: "A", role: "lie", name: "Vada pav wrapper", title: "A wrapper on the rooftop ledge", short: "All-ginger hairs on it", t: "The wrapper from Feba's ONE Mumbai vada pav, licked clean, on the rooftop ledge where Frankie sits. Stuck to it, ginger hairs with no white in them at all. Feba's cats are white with orange on top. Only Frankie is ginger all over." },
    SUITCASE: { no: "B", role: "lie", name: "Feba's suitcase", title: "The open suitcase on the Balcony", short: "A Bob-shaped dent", t: "Feba's suitcase, still unpacked from Mumbai, open on the Balcony. Pressed into her clothes, a warm, Bob-shaped dent. Somebody slept right through the fight." },
    JACKET:   { no: "C", role: "lie", name: "Juan's jacket", title: "A jacket on the Stairwell railing", short: "A laser pointer, still on", t: "Juan's jacket, left on the Stairwell railing on his way up to the roof. In the pocket, a laser pointer, still switched on, and a sticky note in his handwriting: “Operation: win over Bob”. Not a crumb of vada pav. The stall downstairs shut at nine." },
    SANDAL:   { no: "D", role: "lie", name: "A sandal", title: "One sandal, stuck in the tar", short: "Feba's size, rooftop tar", t: "One sandal from a Mumbai street market, Feba's size, stuck fast in the fresh tar on the Rooftop. Whoever wore it climbed the fire escape in a hurry, and came down in one shoe." },
    NOTES:    { no: "E", role: "weapon", name: "Clinic notes", title: "Feba's clinical notes on Emran", short: "Smells of vada pav", t: "Patient: Emran Hashmi, very brave. Three scratches, left shoulder, from someone bigger. Paws and whiskers smell strongly of garlic chutney: vada pav. Diagnosis: a fight over food. It doesn't say who took it. Treated with iodine." },
    COLLAR:   { no: "F", role: "mark", name: "Emran's collar", title: "Emran's collar and cone", short: "Tar, and a tuft torn out", t: "Fresh tar between Emran's toes, and only the Rooftop has fresh tar. He limped down to the Courtyard on his own. By the collar, a tuft of his white fur is torn clean out. Whoever did this is carrying it." }
  },
  /* face = what the statement claims. real = the truth, which only exhibit facts may reveal to the solver. */
  ANS: {
    feba: {
      where: { line: "Down in the Courtyard. I heard him from there.", short: "Courtyard", lie: true, face: { at: "Courtyard" }, real: { at: "Rooftop" } },
      with:  { line: "Nobody I noticed. I only cared about Emran.", short: "Nobody", lie: false },
      hands: { line: "ONE vada pav, all the way from Mumbai. Just one. It was for him.", short: "Vada pav", lie: false, face: { weapon: "vadapav" }, real: { weapon: "vadapav" } }
    },
    juan: {
      where: { line: "The Rooftop. I go up there to think.", short: "Rooftop", lie: false, face: { at: "Rooftop" }, real: { at: "Rooftop" } },
      with:  { line: "A ginger cat with a scar. Bob was supposed to show up. She didn't.", short: "A ginger cat", lie: false },
      hands: { line: "A vada pav from the stall downstairs. Want a bite?", short: "Vada pav", lie: true, face: { weapon: "vadapav" }, real: { weapon: "laser" } }
    },
    bob: {
      where: { line: "Wherever I please. I'm the mom.", short: "Wherever", lie: false },
      with:  { line: "Frankie. Up on the Rooftop. I was keeping an eye on him.", short: "Frankie, rooftop", lie: true, face: { at: "Rooftop" }, real: { at: "Balcony" } },
      hands: { line: "Emran's vada pav. I didn't eat it. I was just guarding it for him.", short: "Vada pav", lie: false, face: { weapon: "vadapav" }, real: { weapon: "vadapav" } }
    },
    frankie: {
      where: { line: "The Rooftop. My rooftop. Ask anyone.", short: "Rooftop", lie: false, face: { at: "Rooftop" }, real: { at: "Rooftop" } },
      with:  { line: "That kid in the cone. We had words.", short: "Emran", lie: false },
      hands: { line: "Catnip. Strictly recreational.", short: "Catnip", lie: true, face: { weapon: "catnip" }, real: { weapon: "vadapav" } }
    }
  },
  /* Statement × exhibit pairs that prove a lie. `needs` = proofs that must already be found. */
  RULES: [
    { s: "frankie.hands", e: "WRAPPER",  proof: "wrapper" },
    { s: "bob.with",      e: "SUITCASE", proof: "suitcase" },
    { s: "juan.hands",    e: "JACKET",   proof: "jacket" },
    { s: "feba.where",    e: "SANDAL",   proof: "sandal" }
  ],
  /* facts: what the exhibit proves, with its source. `say` is colour only and carries no facts. */
  PROVEN: {
    wrapper:  { lies: ["frankie.hands"], facts: [{ who: "frankie", key: "weapon", value: "vadapav", src: "WRAPPER" }], head: "Frankie had the vada pav, not catnip.", sub: "Its wrapper is on his favourite ledge, covered in ginger hair.", say: "Finders keepers. It was just lying there. I mean, the kid was in a cone. The vada pav was just lying there." },
    suitcase: { lies: ["bob.with"], facts: [{ who: "bob", key: "at", value: "Balcony", src: "SUITCASE" }], head: "Bob was asleep on the Balcony, not on the Rooftop.", sub: "There's a Bob-shaped dent in Feba's suitcase, still warm.", say: "Fine. I fell asleep in the suitcase. When I woke up, the vada pav was gone. A mother can't watch every minute." },
    jacket:   { lies: ["juan.hands"], facts: [{ who: "juan", key: "weapon", value: "laser", src: "JACKET" }], head: "Juan had a laser pointer, not a vada pav.", sub: "Still switched on, in his jacket. And the stall was shut.", say: "Fine. I was trying to win Bob over with a laser pointer. She's the one who decides who's allowed around here." },
    sandal:   { lies: ["feba.where"], facts: [{ who: "feba", key: "at", value: "Rooftop", src: "SANDAL" }], head: "Feba was up on the Rooftop, not in the Courtyard.", sub: "She ran up the fire escape so fast she left a sandal in the tar.", say: "I heard him cry and I climbed the fire escape in market sandals. Don't tell my mother. Or my dean." }
  },
  /* What happened. Each value is settled by an exhibit (src). */
  CRIME: {
    at:     { value: "Rooftop", src: "COLLAR" },
    weapon: { value: "vadapav", src: "NOTES" },
    mark:   { value: "white fur", src: "COLLAR" }
  },
  RECON: [
    { key: "at", q: "Where did the fight happen?", opts: ["The Courtyard", "The Rooftop", "The Stairwell"], values: ["Courtyard", "Rooftop", "Stairwell"], a: 1, why: "Fresh tar between his toes, and only the Rooftop has fresh tar. He limped down to the Courtyard by himself." },
    { key: "weapon", q: "What started it?", opts: ["The vada pav", "The catnip", "The laser pointer"], values: ["vadapav", "catnip", "laser"], a: 0, why: "His paws and whiskers smelled of garlic chutney. It was a fight over a vada pav." },
    { key: "mark", q: "What mark does the culprit carry?", opts: ["White fur", "Iodine", "Pigeon feathers"], values: ["white fur", "iodine", "pigeon feathers"], a: 0, why: "A tuft of Emran's white fur was torn out, and the culprit carried it away." }
  ],
  BREAK: "The kid had a whole vada pav, all the way from Mumbai. So I took it up to the roof. And he came after me, in that ridiculous cone, all the way up the fire escape. He's braver than he looks. I'll give him that. I'll stay off the wall. For a week."
};
/*CASE-END*/
window.CASE = CASE;
