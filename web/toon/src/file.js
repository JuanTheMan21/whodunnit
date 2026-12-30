// What the player has established about each suspect. One fixed form for every lie, whatever the lie was about:
//   SAID      where they claimed to be
//   REALLY    where they were, and whether anything proves it
//   HIDING    the secret behind the lie
// Pure logic, so the card, the board and the tests all say the same thing.

export const OUTSIDE = "Outside";
const room = (C, at) => C.rooms[at] ?? OUTSIDE;

export function lieKey(C, id) { return `${id}.${C.suspects[id].lie}`; }
export function isBroken(C, state, id) { return !!state.broken[lieKey(C, id)]; }
export function brokenCount(C, state) { return Object.keys(C.suspects).filter((id) => isBroken(C, state, id)).length; }

/** status: "unasked" | "claimed" | "proven" | "alone". Never tells the player more than they have found. */
export function whereabouts(C, state, id) {
  const s = C.suspects[id], said = s.says.where.claim.at, broken = isBroken(C, state, id);
  if (!state.heard.includes(`${id}.where`) && !broken) return { status: "unasked", said: null, at: null, text: "Not asked yet" };
  const claim = { said: room(C, said), at: said };
  if (!broken) return { status: "claimed", ...claim, text: `Says: ${room(C, said)}` };
  const proof = state.found.find((e) => C.exhibits[e].places?.[id]);
  const moved = s.lie === "where", at = s.hushed ?? id === C.killer ? null : s.truth.at;
  if (proof) return { status: "proven", said: claim.said, moved, at, really: room(C, s.truth.at), text: s.after, note: `Proven by ${lower(C.exhibits[proof].name)}` };
  return { status: "alone", said: claim.said, moved, at, really: at ? room(C, at) : "Won't say", text: s.after, note: `Nothing proves where they were at ${C.moment}` };
}
/** The same question for the minute it really happened, once the player has worked that minute out (state.time). */
export function reallyThen(C, state, id) {
  if (!isBroken(C, state, id)) return { status: "waiting", note: "Break their lie first." };
  const seen = state.found.map((e) => C.exhibits[e]), proof = seen.find((x) => x.earlier?.[id]), late = seen.find((x) => x.later?.[id]);
  if (proof) return { status: "proven", at: proof.earlier[id], really: room(C, proof.earlier[id]), note: `Proven by ${lower(proof.name)}` };
  return { status: "alone", at: null, really: "Nobody saw them", note: late ? `First seen at ${late.later[id]}, by ${lower(late.name)}` : `Nothing proves where they were at ${state.time}` };
}
const lower = (name) => name.replace(/^The /, "the ");

/** The secret: unknown, then the word on the victim's list, then what it means. */
export function secret(C, state, id) {
  const s = C.suspects[id].secret, body = Object.keys(C.exhibits).find((e) => C.exhibits[e].kind === "body");
  if (isBroken(C, state, id) && state.found.includes(s.proof)) return { known: true, text: s.text };
  if (state.found.includes(body)) return { known: false, text: `“${s.word}”. What does it mean?` };
  return { known: false, text: "Not found yet" };
}
