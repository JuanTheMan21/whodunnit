// Keeps the answers away from the player's browser. A case is split in two: the open half is everything a player can
// see or hear from the start, and the sealed half stays on the server and is handed out a piece at a time, as earned.
// The game always plays from the open half. Locally the sealed half simply answers from the same page.

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));

/** clips: the secret recordings' real file names, so nobody can listen to a confession by guessing its address. */
export function split(C, clips = {}) {
  const open = {
    ...pick(C, ["format", "id", "title", "tagline", "world", "outside", "set", "film", "victim", "moment", "scene", "rooms", "shut"]),
    suspects: Object.fromEntries(Object.entries(C.suspects).map(([id, s]) => [id, { ...pick(s, ["name", "job", "now", "outfit", "face", "coat", "bare", "build", "wear", "doing", "intro", "hello", "lie", "says", "miss"]), secret: { word: s.secret.word } }])),
    exhibits: Object.fromEntries(Object.entries(C.exhibits).map(([e, x]) => [e, pick(x, ["kind", "name", "word", "text", "room", "prop", "times", "mark", "part", "drawn"])])),
  };
  const sealed = {
    killer: C.killer, weapon: C.weapon, near: C.near, nudge: C.nudge, ending: C.ending, clips,
    exhibits: Object.fromEntries(Object.entries(C.exhibits).map(([e, x]) => [e, pick(x, ["breaks", "so", "also", "places", "reallyAt", "earlier", "later"])])),
    suspects: Object.fromEntries(Object.entries(C.suspects).map(([id, s]) => { const quiet = s.hushed ?? id === C.killer; return [id, { caught: s.caught, after: s.after, hushed: quiet, truth: { at: quiet ? null : s.truth.at }, secret: { text: s.secret.text, proof: s.secret.proof } }]; })),
  };
  return { open, sealed };
}

/** What the server says when a statement is put next to an exhibit. */
export function answer(S, key, exhibit) {
  const x = S.exhibits[exhibit], [id] = String(key).split(".");
  if (!x || !S.suspects[id]) return { verdict: "wrong" };
  if (x.breaks !== key && !x.also?.[key]) return S.near[`${key}|${exhibit}`] ? { verdict: "near", hint: S.near[`${key}|${exhibit}`] } : { verdict: "wrong" };
  const places = Object.fromEntries(Object.entries(S.exhibits).filter(([, y]) => y.places?.[id]).map(([e, y]) => [e, y.places[id]]));
  return { verdict: "breaks", id, so: x.breaks === key ? x.so : x.also[key], ...S.suspects[id], places, clip: S.clips[`${id}_caught`] };
}

export function accuse(S, { who, how, why }) {
  const right = [who === S.killer, how === S.weapon, why === S.killer].filter(Boolean).length;
  return right < 3 ? { right } : { right, killer: S.killer, weapon: S.weapon, ending: S.ending, clip: S.clips.confession };
}

/** The player says when it really happened. Only the right minute is told who was seen where at that minute. */
export function timed(S, time) {
  const real = Object.values(S.exhibits).find((x) => x.reallyAt)?.reallyAt;
  if (!real || time !== real) return { right: false };
  return { right: true, time: real, seen: Object.fromEntries(Object.entries(S.exhibits).filter(([, x]) => x.earlier).map(([e, x]) => [e, pick(x, ["earlier", "later"])])) };
}

/** Monty's nudge for a player who has every lie and is stuck. It points at a clue, never at a person. */
export const nudge = (S) => ({ nudge: S.nudge ?? null });

/** Write what was earned into the player's copy of the case. */
export function learn(C, exhibit, got) {
  if (got.verdict === "breaks") {
    const { caught, after, hushed, truth, secret } = got, s = C.suspects[got.id];
    Object.assign(s, { caught, after, hushed, truth }); Object.assign(s.secret, secret);
    C.exhibits[exhibit].so = got.so;
    for (const [e, room] of Object.entries(got.places)) (C.exhibits[e].places ??= {})[got.id] = room;
  } else if (got.seen) for (const [e, x] of Object.entries(got.seen)) Object.assign(C.exhibits[e], x);
  else if (got.killer) Object.assign(C, { killer: got.killer, weapon: got.weapon, ending: got.ending });
}

/** Who answers the player: this page when it holds the whole case, or the server when it does not. */
export function askerFor(full) {
  if (!full.sealed) {
    const { open, sealed } = split(full), C = structuredClone(open);
    return { C, test: async (key, e) => answer(sealed, key, e), accuse: async (a) => accuse(sealed, a), time: async (t) => timed(sealed, t), nudge: async () => nudge(sealed) };
  }
  const ask = async (body) => {
    const r = await fetch("api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ case: full.id, ...body }) });
    if (!r.ok) throw new Error(`the server answered ${r.status}`);
    return r.json();
  };
  return { C: full, test: (key, exhibit) => ask({ key, exhibit }), accuse: (a) => ask({ accuse: a }), time: (t) => ask({ time: t }), nudge: () => ask({ nudge: true }) };
}
