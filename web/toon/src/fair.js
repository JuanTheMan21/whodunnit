// The fairness gate. A case file only ships if problems(case) is empty.
// It reads the case as real events, then checks that every line, exhibit, weapon and motive agrees with them, that
// the exhibits leave exactly one possible killer, and that it fits the locked format and the 15 minutes.
//   node web/toon/src/fair.js case.json
import { BACKS, COLOUR_OF, COLOURS, DETAILS, FORMAT, FURNITURE, PROOFS, propExists, SETS, VICTIM_LOOKS } from "./catalog.js";
import { slotsFor } from "./layout.js";
import { OUTFITS, PEOPLE } from "./people.js";
import { DRAWN_SHAPES } from "./shapes.js";

const T = FORMAT.topics;
const FIELD = { where: "at", last: "last", saw: "saw" };
const words = (s) => String(s ?? "").split(/\s+/).filter(Boolean).length;
const same = (a, b) => (Array.isArray(a) ? a.length === b?.length && a.every((x) => b.includes(x)) : a && typeof a === "object" ? a.at === b?.at && a.mood === b?.mood : a === b);
const clock = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
const kind = (C, k) => Object.entries(C.exhibits).filter(([, x]) => x.kind === k);
/** An exhibit may show somebody by the one thing they always wear, so the player has to look at people, not read names. */
const shows = (C, id, text) => text.includes(C.suspects[id]?.name) || (!!C.suspects[id]?.sign && text.includes(C.suspects[id].sign));
/** The same, for things with an initial on them: "marked E." */
const marks = (C, id, text) => shows(C, id, text) || new RegExp(`\\b${C.suspects[id]?.name[0]}\\.`).test(text);
const real = (C, id, t) => C.suspects[id].truth[FIELD[t]];

/**
 * Who could still have done it, going only by what the given exhibits show. It is never told how the case is meant to be
 * solved: it knows six kinds of fact and applies whichever turn up. Leaving `shown` out means every exhibit.
 *   killedIn, reallyAt   where and when it happened, whatever the body and the watch suggest
 *   places, earlier      who was seen where, at the time on the watch and at the real time
 *   reach, stain, lentTo what the weapon says about whoever used it
 */
export function solve(C, shown = Object.keys(C.exhibits)) {
  const ids = Object.keys(C.suspects), X = shown.map((e) => C.exhibits[e]), W = shown.includes(C.weapon) ? C.exhibits[C.weapon] : {};
  const crime = X.find((x) => x.killedIn)?.killedIn ?? C.scene, early = X.some((x) => x.reallyAt);
  const placed = (id) => X.map((x) => (early ? x.earlier : x.places)?.[id]).find(Boolean);
  const alone = ids.filter((id) => (placed(id) ?? crime) === crime);
  const names = X.find((x) => x.aliases)?.aliases, hands = Object.assign({}, ...X.map((x) => x.stained ?? {}));
  // a code name leads to a secret word, and a word leads to a person only once that person's secret has been found
  const word = names?.[W.lentTo], known = word && ids.some((o) => C.suspects[o].secret.word === word && shown.includes(C.suspects[o].secret.proof));
  const could = ids.filter((id) => (!W.reach || W.reach.includes(id)) && (!W.stain || !Object.keys(hands).length || hands[id] === W.stain) && (!known || C.suspects[id].secret.word === word));
  return { alone, reach: could, both: alone.filter((id) => could.includes(id)) };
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
    if (!Object.entries(C.suspects).some(([id, s]) => id !== C.killer && s.lie === "where")) no("an innocent suspect must lie about where they were, or that lie gives the killer away");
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
      for (const at of Object.values(x.places ?? {})) if (at !== x.room && !(x.how === "stamp" && x.twin === at && x.text.includes(`twin in the ${C.rooms[at]}`))) no(`${e} is in the ${x.room}, so it cannot place anybody in the ${at}`);
      if (x.how === "camera" && x.places && !/dark/i.test(x.text)) no(`${e} must say that the camera can see in the dark`);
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
    const X = Object.values(C.exhibits), crime = X.find((x) => x.killedIn)?.killedIn ?? C.scene;
    if (X.some((x) => x.reallyAt)) return; // the watch is wrong, so nobody need be there at the time it shows
    const there = Object.keys(S).filter((id) => S[id].truth.at === crime);
    if (there.length !== 1 || there[0] !== C.killer) no(`only the killer may be in the ${crime} at ${C.moment}; it had ${there.join(", ") || "nobody"}`);
  },

  exhibitsAreTrue(C, no) {
    for (const [e, x] of Object.entries(C.exhibits)) for (const [who, at] of Object.entries(x.places ?? {})) {
      if (C.suspects[who]?.truth.at !== at) no(`${e} puts ${who} in the ${at}, but they were in the ${C.suspects[who]?.truth.at}`);
      if (!x.text.includes(C.moment)) no(`${e} gives ${who} an alibi, but its text never says ${C.moment}`);
      if (!shows(C, who, x.text)) no(`${e} gives ${who} an alibi, but its text never names them`);
    }
    const B = kind(C, "body")[0][1];
    if (!B.text.includes(C.moment)) no(`the body must show the time, ${C.moment}`);
    if (B.reallyAt) {
      const ahead = clock(C.moment) - clock(B.reallyAt);
      if (ahead <= 0 || !B.text.includes(`${ahead} MINUTES FAST`)) no("the body must say how fast the watch runs");
      if (C.suspects[C.killer].truth.at === C.scene) no("the killer must be somewhere else when the watch says it happened");
      for (const [id, s] of Object.entries(C.suspects)) if (clock(s.truth.last.at) >= clock(B.reallyAt)) no(`${id} spoke to the victim after the real time of the murder`);
    }
    for (const [e, x] of Object.entries(C.exhibits)) {
      for (const [who, at] of Object.entries(x.earlier ?? {})) {
        if (who === C.killer) no(`${e} gives the killer an alibi for the real time`);
        if (at !== x.room || !shows(C, who, x.text)) no(`${e} cannot show that ${who} was in the ${at} earlier`);
      }
      if (x.killedIn && x.killedIn !== C.scene && (x.room !== x.killedIn || !/watch/.test(x.text) || !/missing/.test(B.text))) no(`${e} must show that the victim fell in the ${x.killedIn}, with the thing missing from the body`);
      for (const [id, stain] of Object.entries(x.stained ?? {})) if (!marks(C, id, x.text) || !x.text.includes(stain)) no(`${e} must say that ${id} has ${stain} on something of theirs`);
      if (x.stain && !x.text.includes(x.stain)) no(`${e} must say what is on the handle`);
      if (x.lentTo && (!x.text.includes(x.lentTo) || !B.text.includes(x.lentTo))) no(`${e} and the victim's list must both use the name ${x.lentTo}`);
    }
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
      for (const [key, why] of Object.entries(x.also ?? {})) { const [o, q] = key.split("."); if (C.suspects[o]?.lie !== q || !why) no(`${e} also breaks "${key}", which is not that suspect's lie`); }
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
      const alias = kind(C, "body")[0][1].aliases, called = alias && Object.keys(alias).find((a) => alias[a] === word);
      if (alias ? !called || !body.includes(`${called}: ${word}`) : !body.includes(word) || !body.includes(s.name)) no(`the body must link ${s.name} to the secret word "${word}"`);
      if (alias && body.includes(s.name)) no(`the list of code names must not name ${s.name}`);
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
        if (x.reach && x.reach.length !== FORMAT.reach) no(`exactly ${FORMAT.reach} suspects must be able to reach the real weapon, or anybody`);
        for (const id of x.reach ?? []) if (!marks(C, id, x.text)) no(`${e} must say that ${id} could reach it`);
      } else if (!x.clear || !x.text.includes(x.clear)) no(`${e}.clear must be the words in its text that rule it out`);
    }
  },

  oneKillerLeft(C, no) {
    const { alone, reach, both } = solve(C);
    if (both.length !== 1 || both[0] !== C.killer) no(`alibis and reach leave ${both.join(", ") || "nobody"}, not only ${C.killer}`);
    if (alone.length > 1 && alone.every((id) => reach.includes(id))) no("the alibis and the weapon point at the same people, so one of them is no help");
    for (const e of Object.keys(C.exhibits)) if (solve(C, [e]).both.join() === C.killer) no(`${e} alone names the killer`);
    if (!C.shut && !Object.values(C.exhibits).some((x) => x.closed)) no("nothing rules out an outsider: it needs an exhibit (closed: true) or a film that says so (shut: true)");
    if (C.shut && !/way out was locked/.test(C.film.inside)) no("the film must say that the way out was locked");
    for (const [e, x] of Object.entries(C.exhibits)) if (new RegExp(`${C.suspects[C.killer].name} (killed|did it|murdered)`, "i").test(x.text)) no(`${e} gives the killer away`);
  },

  noHiddenProofs(C, no) {
    // a careful player must never lose a chance for a pairing the exhibits really support
    const breaks = (key, x) => x.breaks === key || !!x.also?.[key], ok = (key, e) => breaks(key, C.exhibits[e]) || C.near[`${key}|${e}`];
    for (const [id, s] of Object.entries(C.suspects)) for (const [e, x] of Object.entries(C.exhibits)) {
      if (x.places?.[id] && x.places[id] !== s.says.where.claim.at && !breaks(`${id}.where`, x)) no(`${e} already disproves ${id}'s "where", but only counts against ${x.breaks}`);
      if (x.places?.[id] && !ok(`${id}.where`, e)) no(`${e} says where ${id} was, so ${id}.where|${e} needs a hint in "near"`);
      for (const o of s.says.saw.claim.saw) if (x.places?.[o] && !ok(`${id}.saw`, e)) no(`${e} says where ${o} was, so ${id}.saw|${e} needs a hint in "near"`);
      if (s.lie === "saw" && s.says.saw.claim.saw.some((o) => x.places?.[o] && x.places[o] !== s.says.where.claim.at) && !breaks(`${id}.saw`, x)) no(`${e} shows that ${id} cannot have noticed anybody there, but does not count`);
      if (x.kind === "lie" && x.breaks.startsWith(`${id}.`)) continue;
      if (s.secret.proof === e && !T.some((t) => C.near[`${id}.${t}|${e}`])) no(`${e} shows ${id}'s secret, so it needs a hint in "near" with one of their answers`);
    }
    // one exhibit can disprove two people at once: if it breaks a lie it is not paired with, the player was right
    for (const [id, s] of Object.entries(C.suspects)) if (s.lie === "where") for (const [e, x] of Object.entries(C.exhibits)) {
      const said = s.says.where.claim.at;
      if (!breaks(`${id}.where`, x) && ((x.denies === said && (x.about ?? id) === id) || (x.closed && said === "outside"))) no(`${e} also proves that ${id} was not in the ${said}, but only counts against ${x.breaks}`);
    }
    for (const pair of Object.keys(C.near)) {
      const [key, e] = pair.split("|"), [id, t] = key.split(".");
      if (!C.suspects[id]?.says[t] || !C.exhibits[e]) no(`near "${pair}" names something that does not exist`);
      else if (breaks(key, C.exhibits[e])) no(`${pair} is both proof and nearly proof`);
    }
  },

  filmHasItsLines(C, no) {
    for (const k of ["place", "inside", "victim"]) if (!C.film[k]) no(`film.${k} is missing`); else if (words(C.film[k]) > 22) no(`film.${k} is longer than 22 words`);
    for (const [i, s] of Object.entries(C.suspects)) {
      if (!s.intro) no(`${i} has no introduction for the film`); else if (words(s.intro) > 23) no(`${i}'s introduction is longer than 23 words`);
      if (s.intro?.toLowerCase().includes(String(s.secret?.text).toLowerCase())) no(`${i}'s introduction gives the secret away`);
    }
    if (new RegExp(`\\b(${Object.values(C.suspects).map((s) => s.name).join("|")})\\b`).test(Object.values(C.film).join(" "))) no("the film's own lines must not name a suspect");
  },

  /** Faults the first real player found, on 28 December. Cases written before then (format 4 and under) are not held to it. */
  playersCanFollow(C, no) {
    if (!(C.format >= 5)) return;
    const S = Object.entries(C.suspects), X = Object.entries(C.exhibits), B = kind(C, "body")[0][1], W = kind(C, "weapon"), K = C.suspects[C.killer];
    for (const [id, s] of S) {
      if (s.lie === "last" && !/\blast\b/i.test(s.says.last.line)) no(`${id}.last must say it was the LAST time, or two talks could both have happened`);
      if (/\b(blackout|dark|lights|power)\b/i.test(Object.values(C.rooms).reduce((t, r) => t.replaceAll(r, ""), s.says.where.line)) || !s.says.where.line.includes(C.moment)) no(`${id}.where must answer for ${C.moment}, not for the whole blackout`);
      if (words(s.secret.text) > 18 || !/^(He|She|They) /.test(s.secret.text)) no(`${id}'s secret must be one plain sentence of 18 words or fewer`);
      if (!s.sign || !s.intro.includes(s.sign)) no(`${id} needs a "sign", one thing they always wear, and the film must point at it`);
      for (const [e, x] of X) if (x.kind !== "body" && x.text.includes(s.name)) no(`${e} names ${s.name}: show their sign or an initial instead`);
    }
    if (new Set(S.map(([, s]) => s.sign)).size !== S.length) no("two suspects share a sign");
    const coats = S.map(([, s]) => s.coat ?? OUTFITS[s.outfit]?.coat), hats = S.map(([, s]) => (s.bare ? null : OUTFITS[s.outfit]?.hat)).filter((h) => h && h !== "helmet");
    if (new Set(coats).size !== coats.length || new Set(hats).size !== hats.length) no("two suspects wear the same colour coat or the same hat");
    if (new Set(S.map(([, s]) => s.name[0])).size !== S.length) no("two suspects share an initial, and the clues use initials");
    if (!B.mark?.text || !B.mark.shape) no("the body needs a mark: what the wound looks like, and its shape");
    for (const [e, x] of W) if (!x.part?.text || (x.part.shape === B.mark?.shape) !== (e === C.weapon)) no(`${e}: only the real weapon may have a part shaped like the wound`);
    const crime = X.find(([, x]) => x.killedIn)?.[1].killedIn ?? C.scene;
    if (![crime, K.truth.at].includes(C.exhibits[C.weapon].room)) no("the weapon lies in a room the killer never went to, so it points at somebody else");
    if (B.reallyAt) {
      if (!B.times?.includes(B.reallyAt) || !B.times.includes(C.moment)) no("the board must offer both the real time and the time on the watch");
      const seen = X.filter(([, x]) => x.earlier);
      for (const [e, x] of seen) for (const id of Object.keys(x.earlier)) if (x.how === "camera" && !/never left/.test(x.text)) no(`${e} must say that ${id} never left`);
      if (!X.some(([, x]) => x.later?.[C.killer] && x.text.includes(x.later[C.killer]) && clock(x.later[C.killer]) > clock(B.reallyAt))) no("an exhibit must say when the killer was first seen after the murder");
    }
  },

  /** Found by a child on 30 December: "it is wearing a paper hat", and it was not. Whatever a clue says can be seen must be drawn. */
  wordsMatchPictures(C, no) {
    if (!(C.format >= 5)) return;
    const others = [...Object.values(C.rooms), ...Object.values(C.suspects).map((s) => s.sign)].filter(Boolean);
    for (const [e, x] of Object.entries(C.exhibits)) {
      if (x.kind === "body") continue;
      if (x.part && !DRAWN_SHAPES.includes(x.part.shape)) no(`${e}: there is no drawing of the shape "${x.part.shape}"`);
      const seen = others.reduce((t, o) => t.replaceAll(o, ""), x.text.replace(/["“][^"”]*["”]/g, "")); // what is quoted is written down, not seen
      const drawn = (x.drawn ?? []).map((d) => d.split(":"));
      for (const [d] of drawn) if (!DETAILS[d]) no(`${e}: nothing called "${d}" can be drawn`); else if (!DETAILS[d].test(seen)) no(`${e} is drawn with "${d}", but its text never says so`);
      for (const [d, says] of Object.entries(DETAILS)) if (says.test(seen) && d !== x.prop && !drawn.some(([k]) => k === d)) no(`${e} says "${seen.match(says)[0]}", but nothing like that is drawn on it`);
      for (const [mess, colour] of Object.entries(COLOUR_OF)) if (seen.includes(mess) && !drawn.some(([, c]) => c === colour)) no(`${e} says ${mess}, but nothing ${colour} is drawn on it`);
    }
    const mark = kind(C, "body")[0][1].mark?.shape;
    if (!DRAWN_SHAPES.includes(mark)) no(`there is no drawing of the wound "${mark}"`);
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
  return C.exhibits[exhibit].breaks === key || C.exhibits[exhibit].also?.[key] ? "breaks" : C.near[`${key}|${exhibit}`] ? "near" : "wrong";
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
