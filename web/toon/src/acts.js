// What people are seen doing. The case writer is given one of these words for each suspect and must use it, so when the
// narrator says "Gus is polishing the cannon", Gus is polishing. Each has the words that mean it, a thing to hold, and
// where the two hands go. Older cases never named one, so it is read from their sentence, and wringing hands always fits.
//
// hands(t) returns [left, right]; each hand is [out, up, forward]: out from the middle, up from the shoulder, forward
// from the front of the coat, whoever is wearing it. head: [nod, turn].
const { sin, cos, max, abs } = Math;
const still = [0.16, -0.22, 0.12];

export const ACTS = {
  polishing: { means: /polish|wip(e|ing)|rubb|dusting|scrub|clean/, holds: "cloth", hands: (t) => [[0.2, -0.3, 0.1], [0.06 + cos(t * 5) * 0.13, -0.2 + sin(t * 5) * 0.09, 0.2]], head: (t) => [0.16, sin(t * 1.2) * 0.08] },
  counting: { means: /count|sort(s|ing)|stack|tally/, holds: "coins", hands: (t) => [[0.12, -0.24, 0.18], [0.02 + 0.12 * abs(sin(t * 2.4)), -0.12 + 0.1 * abs(cos(t * 2.4)), 0.22]], head: () => [0.2, 0.12] },
  writing: { means: /writ(e|ing)|scribbl|sketch|draw(s|ing)|jotting|signing/, holds: "pen", also: "pad", hands: (t) => [[0.1, -0.24, 0.16], [0.02 + sin(t * 9) * 0.05, -0.12 + sin(t * 13) * 0.02, 0.2]], head: () => [0.22, 0.12] },
  reading: { means: /reading|reads|leaf(s|ing) through|studying|studies/, holds: null, also: "book", hands: (t) => [[0.06, -0.14, 0.22], [0.12, -0.14 + max(0, sin(t * 1.4) - 0.9) * 1.2, 0.22]], head: (t) => [0.14, sin(t * 1.6) * 0.14] },
  sweeping: { means: /sweep|mop(s|ping)|rak(e|ing)/, holds: "broom", hands: (t) => [[-0.02 + sin(t * 3.4) * 0.12, -0.34, 0.16], [0.08 + sin(t * 3.4) * 0.08, -0.04, 0.16]], head: (t) => [0.14, sin(t * 3.4) * 0.12] },
  stirring: { means: /stir|whisk|mixing|mixes/, holds: "spoon", also: "bowl", hands: (t) => [[0.08, -0.28, 0.2], [0.02 + cos(t * 6) * 0.05, -0.04, 0.2 + sin(t * 6) * 0.05]], head: () => [0.18, 0.1] },
  sipping: { means: /sip(s|ping)|drink/, holds: "cup", hands: (t) => { const up = max(0, sin(t * 1.5)) ** 0.5; return [still, [0.16 - 0.08 * up, -0.16 + 0.2 * up, 0.2]]; }, head: (t) => [-0.1 * max(0, sin(t * 1.5)), 0] },
  mending: { means: /mend|fix(es|ing)|tighten|oil(s|ing)|repair|hammering|sew/, holds: "spanner", hands: (t) => [[0.12, -0.24, 0.18], [0.04, -0.14, 0.2 + sin(t * 7) * 0.03]], turn: (t) => sin(t * 7) * 0.7, head: () => [0.2, 0.08] },
  humming: { means: /humm|whistl|sing(s|ing) |danc|tapping/, holds: null, hands: (t) => [[0.34, -0.2 + sin(t * 4) * 0.08, 0.1], [0.34, -0.2 - sin(t * 4) * 0.08, 0.1]], head: (t) => [0, sin(t * 4) * 0.12], sway: (t) => sin(t * 4) * 0.07 },
  hiding: { means: /hid(e|es|ing)|tuck|slipp(ing|s)|stuffing|pocket/, holds: "letter", hands: (t) => { const k = 0.5 - 0.5 * cos(t * 1.5); return [still, [0.12 + 0.3 * k, -0.2 - 0.1 * k, 0.2 - 0.42 * k]]; }, head: (t) => [0, sin(t * 2.2) * 0.45] },
  turning: { means: /turn(s|ing)|twist|roll(s|ing)|spin|fiddl|twirl|toss/, holds: "coin", hands: (t) => [still, [0.14, -0.08 + abs(sin(t * 3)) * 0.13, 0.22]], head: () => [0.14, -0.1] },
  watching: { means: /watching|watches|peer|staring|gazing|looking out|glanc/, holds: null, hands: () => [still, [0.02, 0.32, 0.12]], head: (t) => [0, sin(t * 0.9) * 0.4] },
  fidgeting: { means: /fidget|wring/, holds: null, hands: (t) => [[0.05, -0.2 + sin(t * 5) * 0.03, 0.18], [0.05, -0.17 - sin(t * 5) * 0.03, 0.2]], head: (t) => [0.05, sin(t * 1.3) * 0.22] },
};

/** The action a sentence describes: whichever is named first. */
export function actIn(sentence) {
  let best = "fidgeting", where = Infinity;
  for (const [name, a] of Object.entries(ACTS)) { const at = sentence.toLowerCase().search(a.means); if (at >= 0 && at < where) { best = name; where = at; } }
  return best;
}
