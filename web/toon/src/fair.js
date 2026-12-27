// The fairness gate. A case file only ships if problems(case) is empty.
// It reads the case as real events, then checks that every line, exhibit, weapon and motive agrees with them, that
// the exhibits leave exactly one possible killer, and that it fits the locked format and the 15 minutes.
//   node web/toon/src/fair.js case.json
import { BACKS, COLOURS, FORMAT, FURNITURE, PROOFS, propExists, SETS, VICTIM_LOOKS } from "./catalog.js";
import { slotsFor } from "./layout.js";
import { OUTFITS, PEOPLE } from "./people.js";

const T = FORMAT.topics;
const FIELD = { where: "at", last: "last", saw: "saw" };
const words = (s) => String(s ?? "").split(/\s+/).filter(Boolean).length;
const same = (a, b) => (Array.isArray(a) ? a.length === b?.length && a.every((x) => b.includes(x)) : a && typeof a === "object" ? a.at === b?.at && a.mood === b?.mood : a === b);
const clock = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
const kind = (C, k) => Object.entries(C.exhibits).filter(([, x]) => x.kind === k);
const real = (C, id, t) => C.suspects[id].truth[FIELD[t]];

/** Who has no alibi, who could reach the weapon, and who is on both lists. Read from the exhibits only. */
export function solve(C) {
  const ids = Object.keys(C.suspects), X = Object.values(C.exhibits);
  const alone = ids.filter((id) => !X.some((x) => x.places?.[id] && x.places[id] !== C.scene));
  const reach = ids.filter((id) => (C.exhibits[C.weapon]?.reach ?? ids).includes(id));
  return { alone, reach, both: alone.filter((id) => reach.includes(id)) };
}

/** A careful first-time player, in minutes: reading aloud speed, walking, choosing, and thinking about each lie. */
export function minutes(C) {
  const S = Object.values(C.suspects), X = Object.values(C.exhibits);
  const read = [C.setup, ...S.flatMap((s) => [s.hello, s.caught, ...T.map((t) => s.says[t].line)]), ...X.flatMap((x) => [x.text, x.text, x.so]), C.ending.confession, C.ending.explain].reduce((n, t) => n + words(t), 0);
  const film = 75, walks = 12 * 6, taps = 12 * 4, thinking = 4 * 45 + 90, chase = 15;
  return (read / 160) + (film + walks + taps + thinking + chase) / 60;
}

const checks = {
  shape(C, no) {
    for (const k of ["title", "set", "victim", "moment", "scene", "killer", "weapon", "rooms", "film", "tagline", "setup", "suspects", "exhibits", "near", "ending"]) if (C[k] === undefined) no(`missing "${k}"`);
    const ids = Object.keys(C.suspects);
    if (ids.length !== FORMAT.suspects || ids.some((id) => !PEOPLE[id])) no(`there must be ${FORMAT.suspects} suspects, chosen from ${Object.keys(PEOPLE).join(", ")}`);
    if (!ids.includes(C.killer)) no("the killer is not one of the suspects");
    if (Object.keys(C.rooms).length !== FORMAT.rooms) no(`there must be ${FORMAT.rooms} rooms`);
    if (!C.rooms[C.scene]) no("the scene is not one of the rooms");
    for (const [k, n] of Object.entries(FORMAT.exhibits)) if (kind(C, k).length !== n) no(`there must be ${n} exhibits of kind "${k}", not ${kind(C, k).length}`);
    for (const id of ids) {
      const s = C.suspects[id];
      for (const k of ["name", "job", "now", "hello", "truth", "lie", "says", "caught", "after", "secret", "miss"]) if (!s[k]) no(`${id} needs "${k}"`);
      if (!C.rooms[s.truth.at]) no(`${id} was really in "${s.truth.at}", which is not a room`);
      if (!C.rooms[s.now]) no(`${id} is waiting in "${s.now}", which is not a room`);
      for (const t of T) if (!s.says[t]?.line || s.says[t]?.claim?.[FIELD[t]] === undefined) no(`${id}.${t} needs a line and a claim with "${FIELD[t]}"`);
    }
    for (const [e, x] of Object.entries(C.exhibits)) if (!C.rooms[x.room] || !x.text || !x.name || !x.prop) no(`${e} needs a name, a text, a prop and a real room`);
  },

  canBeBuilt(C, no) {
    if (!VICTIM_LOOKS.includes(C.victim.look)) no(`victim.look must be one of ${VICTIM_LOOKS.join(", ")}`);
    if (typeof C.set === "string") { if (!SETS[C.set]) no(`there is no set called "${C.set}"`); else for (const r of Object.keys(C.rooms)) if (!SETS[C.set][r]) no(`the ${C.set} has no "${r}"`); }
    else for (const r of Object.keys(C.rooms)) {
      const p = C.set[r];
      if (!p?.furniture?.length) { no(`the set needs furniture for "${r}"`); continue; }
      for (const f of p.furniture) if (!FURNITURE.includes(f)) no(`there is no furniture called "${f}"`);
      for (const k of ["wall", "trim", "floor"]) if (!COLOURS.includes(p[k])) no(`${r}.${k} must be one of ${COLOURS.join(", ")}`);
    }
    for (const r of Object.values(C.set)) if (r?.back && !BACKS.includes(r.back)) no(`there is no backdrop called "${r.back}"`);
    const worn = Object.values(C.suspects).map((s) => s.outfit).filter(Boolean);
    for (const w of worn) if (!OUTFITS[w]) no(`there is no outfit called "${w}"`);
    if (new Set(worn).size !== worn.length) no("two suspects wear the same clothes");
    const seen = new Set(), load = {};
    for (const [e, x] of Object.entries(C.exhibits)) {
      if (!propExists(C, x.room, x.prop)) no(`${e} wants the prop "${x.prop}", which the ${x.room} cannot show`);
      if (seen.has(`${x.room}.${x.prop}`)) no(`two exhibits use the ${x.prop} in the ${x.room}`);
      seen.add(`${x.room}.${x.prop}`); load[x.room] = (load[x.room] ?? 0) + 1;
    }
    for (const [e, slot] of Object.entries(slotsFor(C))) if (!slot) no(`the ${C.exhibits[e].room} has no free place left for ${e}; use its furniture instead`);
    for (const [r, n] of Object.entries(load)) if (n > 4) no(`the ${r} has ${n} exhibits; 4 is the most a room can show`);
    for (const r of Object.keys(C.rooms)) { const here = Object.values(C.suspects).filter((s) => s.now === r).length; if (here > 2) no(`${here} suspects wait in the ${r}; 2 is the most`); if (!here && !load[r]) no(`there is nothing to do in the ${r}`); }
  },

  oneLieEach(C, no) {
    for (const [id, s] of Object.entries(C.suspects)) {
      if (!T.includes(s.lie)) { no(`${id}.lie must be one of ${T.join(", ")}`); continue; }
      for (const t of T) {
        const agrees = same(s.says[t].claim[FIELD[t]], real(C, id, t));
        if (t === s.lie && agrees) no(`${id}.${t} is meant to be the lie, but it is what really happened`);
        if (t !== s.lie && !agrees) no(`${id}.${t} counts as true, but really: ${JSON.stringify(real(C, id, t))}`);
      }
    }
    if (C.suspects[C.killer].lie !== "where") no("the killer must lie about where they were");
    if (Object.values(C.suspects).filter((s) => s.lie === "where").length < FORMAT.whereLies) no(`at least ${FORMAT.whereLies} suspects must lie about where they were, or that lie gives the killer away`);
  },

  questionsMatter(C, no) {
    const S = Object.entries(C.suspects);
    for (const t of T) if (!S.some(([, s]) => s.lie === t)) no(`nobody lies about "${t}", so that question is never worth asking`);
    for (const [id, s] of S) for (const [what, l] of [["truth", s.truth.last], ["answer", s.says.last.claim.last]]) {
      if (!/^\d{1,2}:\d\d$/.test(l?.at ?? "") || !["friendly", "trouble"].includes(l?.mood)) no(`${id}'s ${what} about "last" needs at (a time) and mood (friendly or trouble)`);
      else if (id !== C.killer || what === "answer") { if (clock(l.at) >= clock(C.moment) && clock(l.at) - clock(C.moment) < 360) no(`${id}'s ${what} has them speaking to the victim at ${l.at}, after the murder`); }
    }
    // if a friendly answer were always a lie, nobody would need evidence
    if (!S.some(([id, s]) => id !== C.killer && s.lie !== "last" && s.says.last.claim.last?.mood === "friendly")) no("one innocent suspect must truthfully say the last talk was friendly, or every friendly answer is a giveaway");
    for (const [id, s] of S) if (s.says.where.claim.at === C.scene) no(`${id} claims to have been at the scene of the murder: nobody would say that`);
  },

  proofsCanKnow(C, no) {
    for (const [e, x] of Object.entries(C.exhibits)) {
      if (x.kind === "body") continue;
      const p = PROOFS[x.how];
      if (x.kind === "lie" && !p) { no(`${e}.how must be one of ${Object.keys(PROOFS).join(", ")}`); continue; }
      if (p?.props && !p.props.includes(x.prop)) no(`${e}: a ${x.prop} cannot be a ${x.how}`);
      if (!p?.watches && (x.places || new RegExp(`\\b${C.moment}\\b`).test(x.text))) no(`${e} says what happened at ${C.moment}, but a ${x.prop} cannot know that: only a camera, a recording or a time stamp can`);
      for (const at of Object.values(x.places ?? {})) if (at !== x.room) no(`${e} is in the ${x.room}, so it cannot place anybody in the ${at}`);
      if (x.how === "camera" && !/dark/i.test(x.text)) no(`${e} must say that the camera can see in the dark`);
      if (x.closed && x.how !== "barrier") no(`${e} rules out an outsider, so it must be a barrier`);
    }
  },

  nobodyInvisible(C, no) {
    const S = C.suspects;
    for (const a of Object.keys(S)) for (const b of Object.keys(S)) {
      if (a === b) continue;
      const together = S[a].truth.at === S[b].truth.at, saw = S[a].truth.saw.includes(b);
      if (together && !saw && !S[a].truth.missed?.[b]) no(`${a} and ${b} were both in the ${S[a].truth.at}, but nothing explains why ${a} did not notice ${b}`);
      if (!together && saw) no(`${a} saw ${b}, who was in another room`);
    }
    const there = Object.keys(S).filter((id) => S[id].truth.at === C.scene);
    if (there.length !== 1 || there[0] !== C.killer) no(`only the killer may be in the ${C.scene} at ${C.moment}; it had ${there.join(", ") || "nobody"}`);
  },

  exhibitsAreTrue(C, no) {
    for (const [e, x] of Object.entries(C.exhibits)) for (const [who, at] of Object.entries(x.places ?? {})) {
      if (C.suspects[who]?.truth.at !== at) no(`${e} puts ${who} in the ${at}, but they were in the ${C.suspects[who]?.truth.at}`);
      if (!x.text.includes(C.moment)) no(`${e} gives ${who} an alibi, but its text never says ${C.moment}`);
      if (!x.text.includes(C.suspects[who]?.name)) no(`${e} gives ${who} an alibi, but its text never names them`);
    }
    if (!C.exhibits[kind(C, "body")[0][0]].text.includes(C.moment)) no(`the body must show the time, ${C.moment}`);
  },

  everyLieHasItsProof(C, no) {
    const broken = [];
    for (const [e, x] of kind(C, "lie")) {
      const [id, t] = String(x.breaks).split("."), s = C.suspects[id];
      if (!s || s.lie !== t) { no(`${e} breaks "${x.breaks}", which is not that suspect's lie`); continue; }
      broken.push(id);
      if (!x.line || !s.says[t].line.includes(x.line)) no(`${e}.line must be the exact words in ${id}'s answer that are false`);
      if (!x.proof || !x.text.includes(x.proof)) no(`${e}.proof must be the exact words in its own text that show it`);
      if (!x.so) no(`${e} needs "so": one sentence saying why the lie is broken`);
      const said = s.says.where.claim.at;
      if (t === "where" && x.denies !== said && !(x.places?.[id] && x.places[id] !== said)) no(`${e} does not show that ${id} was not in the ${said}`);
    }
    for (const id of Object.keys(C.suspects)) if (broken.filter((b) => b === id).length !== 1) no(`${id}'s lie needs exactly one exhibit that breaks it`);
  },

  everyoneHasAMotive(C, no) {
    const seen = new Set(), body = kind(C, "body")[0][1].text;
    for (const [id, s] of Object.entries(C.suspects)) {
      const { word, text, proof } = s.secret ?? {};
      if (!word || !text || !C.exhibits[proof]) { no(`${id}.secret needs a word, a text and an exhibit as proof`); continue; }
      if (seen.has(word)) no(`two suspects share the secret "${word}"`);
      seen.add(word);
      if (!body.includes(word) || !body.includes(s.name)) no(`the body must link ${s.name} to the secret word "${word}"`);
      if (id !== C.killer && C.exhibits[proof].breaks !== `${id}.${s.lie}` && !(C.exhibits[proof].kind === "weapon" && proof !== C.weapon)) no(`${id}'s secret must be shown by the exhibit that breaks their lie, or by a note with a wrong weapon`);
      if (id === C.killer && proof === C.weapon) no("the killer's secret must not be proved by the weapon itself");
    }
  },

  weaponsConfuse(C, no) {
    const all = JSON.stringify(Object.values(C.suspects).flatMap((s) => [s.hello, ...T.map((t) => s.says[t].line)])).toLowerCase();
    if (C.exhibits[C.weapon]?.kind !== "weapon") no("the weapon must be one of the 3 weapon exhibits");
    for (const [e, x] of kind(C, "weapon")) {
      if (!x.word || !all.includes(x.word.toLowerCase())) no(`nobody mentions the ${x.word ?? e}`);
      if (!x.guilty || !x.text.includes(x.guilty)) no(`${e}.guilty must be the words in its text that make it look like the weapon`);
      if (e === C.weapon) {
        if (x.clear) no("the real weapon must not be ruled out");
        if (x.reach?.length !== FORMAT.reach) no(`exactly ${FORMAT.reach} suspects must be able to reach the real weapon`);
        for (const id of x.reach ?? []) if (!x.text.includes(C.suspects[id]?.name)) no(`${e} must say that ${id} could reach it`);
      } else if (!x.clear || !x.text.includes(x.clear)) no(`${e}.clear must be the words in its text that rule it out`);
    }
  },

  oneKillerLeft(C, no) {
    const { alone, reach, both } = solve(C);
    if (alone.length !== FORMAT.noAlibi) no(`${FORMAT.noAlibi} suspects must have no alibi, not ${alone.length} (${alone.join(", ")})`);
    if (both.length !== 1 || both[0] !== C.killer) no(`alibis and reach leave ${both.join(", ") || "nobody"}, not only ${C.killer}`);
    if (alone.every((id) => reach.includes(id))) no("the alibis and the weapon point at the same people, so one of them is no help");
    if (!Object.values(C.exhibits).some((x) => x.closed)) no("no exhibit rules out an outsider (closed: true)");
    for (const [e, x] of Object.entries(C.exhibits)) if (new RegExp(`${C.suspects[C.killer].name} (killed|did it|murdered)`, "i").test(x.text)) no(`${e} gives the killer away`);
  },

  noHiddenProofs(C, no) {
    // a careful player must never lose a chance for a pairing the exhibits really support
    const ok = (key, e) => C.exhibits[e].breaks === key || C.near[`${key}|${e}`];
    for (const [id, s] of Object.entries(C.suspects)) for (const [e, x] of Object.entries(C.exhibits)) {
      if (x.places?.[id] && x.places[id] !== s.says.where.claim.at && x.breaks !== `${id}.where`) no(`${e} already disproves ${id}'s "where", but only counts against ${x.breaks}`);
      if (x.places?.[id] && !ok(`${id}.where`, e)) no(`${e} says where ${id} was, so ${id}.where|${e} needs a hint in "near"`);
      for (const o of s.says.saw.claim.saw) if (x.places?.[o] && !ok(`${id}.saw`, e)) no(`${e} says where ${o} was, so ${id}.saw|${e} needs a hint in "near"`);
      if (x.kind === "lie" && x.breaks.startsWith(`${id}.`)) continue;
      if (s.secret.proof === e && !T.some((t) => C.near[`${id}.${t}|${e}`])) no(`${e} shows ${id}'s secret, so it needs a hint in "near" with one of their answers`);
    }
    // one exhibit can disprove two people at once: if it breaks a lie it is not paired with, the player was right
    for (const [id, s] of Object.entries(C.suspects)) if (s.lie === "where") for (const [e, x] of Object.entries(C.exhibits)) {
      const said = s.says.where.claim.at;
      if (x.breaks !== `${id}.where` && (x.denies === said || (x.closed && said === "outside"))) no(`${e} also proves that ${id} was not in the ${said}, but only counts against ${x.breaks}`);
    }
    for (const pair of Object.keys(C.near)) {
      const [key, e] = pair.split("|"), [id, t] = key.split(".");
      if (!C.suspects[id]?.says[t] || !C.exhibits[e]) no(`near "${pair}" names something that does not exist`);
      else if (C.exhibits[e].breaks === key) no(`${pair} is both proof and nearly proof`);
    }
  },

  filmHasItsLines(C, no) {
    for (const k of ["place", "inside", "victim"]) if (!C.film[k]) no(`film.${k} is missing`); else if (words(C.film[k]) > 22) no(`film.${k} is longer than 22 words`);
    for (const [i, s] of Object.entries(C.suspects)) {
      if (!s.intro) no(`${i} has no introduction for the film`); else if (words(s.intro) > 18) no(`${i}'s introduction is longer than 18 words`);
      if (s.intro?.toLowerCase().includes(String(s.secret?.text).toLowerCase())) no(`${i}'s introduction gives the secret away`);
    }
    if (new RegExp(`\\b(${Object.values(C.suspects).map((s) => s.name).join("|")})\\b`).test(Object.values(C.film).join(" "))) no("the film's own lines must not name a suspect");
  },

  shortEnough(C, no) {
    const W = FORMAT.words, over = (n, text, what) => { if (words(text) > n) no(`${what} is ${words(text)} words; the most is ${n}`); };
    for (const [id, s] of Object.entries(C.suspects)) { for (const t of T) over(W.line, s.says[t].line, `${id}.${t}`); over(W.line, s.hello, `${id}.hello`); over(W.caught, s.caught, `${id}.caught`); }
    for (const [e, x] of Object.entries(C.exhibits)) over(W.exhibit, x.text, e);
    for (const [k, t] of Object.entries(C.near)) over(W.hint, t, `near ${k}`);
    const m = minutes(C);
    if (m > FORMAT.minutes) no(`a careful player needs about ${m.toFixed(1)} minutes; the most is ${FORMAT.minutes}`);
  },
};

export function problems(C) {
  const out = [];
  for (const [name, fn] of Object.entries(checks)) {
    try { fn(C, (m) => out.push(`${name}: ${m}`)); } catch (e) { out.push(`${name}: could not read the case (${e.message})`); }
    if (name === "shape" && out.length) return out;
  }
  return out;
}
export const CHECKS = Object.keys(checks);

/** What happens when an exhibit is put to a statement: "breaks", "near" (free hint) or "wrong". */
export function judge(C, key, exhibit) {
  return C.exhibits[exhibit].breaks === key ? "breaks" : C.near[`${key}|${exhibit}`] ? "near" : "wrong";
}

if (typeof process !== "undefined" && process.argv?.[1]?.replace(/\\/g, "/").endsWith("src/fair.js")) {
  const { readFileSync } = await import("node:fs");
  let bad = 0;
  for (const f of process.argv.slice(2)) {
    let found, mins = null;
    let cases;
    try { cases = [JSON.parse(readFileSync(f, "utf8"))].flat(); } catch (e) { cases = [null]; found = [`not readable: ${e.message}`]; }
    for (const C of cases) { // a file may hold one case or a list of them
      mins = null;
      if (C) { found = problems(C); if (!found.length) mins = +minutes(C).toFixed(1); }
      bad += found.length;
      console.log(JSON.stringify({ file: f, ...(cases.length > 1 && { id: C.id }), minutes: mins, problems: found }));
    }
  }
  process.exit(bad ? 1 : 0);
}
