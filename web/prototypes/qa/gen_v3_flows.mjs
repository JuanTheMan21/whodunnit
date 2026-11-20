/* node qa/gen_v3_flows.mjs : writes flows/v3_win.json, v3_lose.json, v3_memory.json and mut_v3.json from the v2 flows.
   The v3 confront gesture is tap an answer, tap an exhibit, press CONFRONT (a drag onto the answer still works as a shortcut). */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const load = (n) => JSON.parse(readFileSync(path.join(here, "flows", n + ".json"), "utf8"));
const save = (n, steps) => writeFileSync(path.join(here, "flows", n + ".json"), JSON.stringify({ name: n, steps }, null, 1));
const tap = (name, target, x = {}) => ({ name, act: "tap", target, ...x });
const ev = (name, js, assert, kind, x = {}) => ({ name, act: "eval", js, wait: "none", audit: false, kind, shot: false, assert, ...x });
const where = "({ ...window.__qa.guide(), ...window.__qa.guideWhere() })";
const guideIs = (name, cond, kind = "coach-card") => ev(name, where, `(r) => (${cond}) ? true : JSON.stringify(r)`, kind);
const sizes = (name) => ev(name, "window.__qa.confront()", "(r) => r && r.go && r.cancel && r.go.w >= 44 && r.go.h >= 44 && r.cancel.w >= 44 && r.cancel.h >= 44 ? true : 'confront buttons missing or under 44px: ' + JSON.stringify(r)", "confront-button");
const strings = (name, n) => ev(name, "window.__qa.strings()", `(r) => r === ${n} ? true : 'strings drawn: ' + r + ', expected ${n} (one per proven lie, never aimed)'`, "board-string");
const rename = (s) => JSON.parse(JSON.stringify(s).replaceAll("grab", "hands"));

/* the confront: chip is already tapped; tap the exhibit, then CONFRONT. `after` = extra step props on the confront tap. */
const confront = (pre, tray, after = {}) => [tap(pre + "_stage", "talk.tray:" + tray), sizes(pre + "_sizes"), tap(pre + "_confront", "talk.confront", after)];

/* ---------------- win ---------------- */
const win = [];
for (const s0 of load("v2_win").steps) {
  const s = rename(s0), n = s.name;
  if (n === "guide_step0" || n === "guide_still_on") { win.push(guideIs(n, "r.on && r.step === 0 && !r.node", "coach-misplaced")); continue; }
  if (n === "room_studio") {
    win.push(tap("talk_feba_early", "hub.sus:feba", { scene_change: true }), guideIs("early_coach_ask", "r.node && r.step === 0 && /Feba/.test(r.has)"), tap("early_ask_where", "talk.card:where"),
      guideIs("early_coach_after_ask", "!r.node", "coach-misplaced"), tap("early_back", "#back", { sel: "#back", scene_change: true }),
      guideIs("hub_coach_search", "r.node && r.step === 1 && /Spice Pantry/.test(r.has)"));
    win.push(s, guideIs("studio_no_coach", "!r.node", "coach-misplaced")); continue;
  }
  if (n === "room_spice") { win.push(s); win.push(guideIs("spice_coach", "r.node && r.step === 1", "coach-card")); continue; }
  if (n === "guide_step1") { win.push(guideIs(n, "r.node && r.step === 2 && /Feba/.test(r.has)")); continue; }
  if (n === "feba_hold") { win.push(s, guideIs("guide_step3", "r.node && r.step === 3 && /Saffron/.test(r.has)"), ev("held_state", "window.__qa.state()", "(r) => r.selS === 'feba.where' && !r.confront ? true : JSON.stringify(r)", "confront-gesture")); continue; }
  if (n === "guide_step2") continue;
  if (n === "feba_pick") { continue; }
  if (n === "feba_proof") {
    win.push(tap("feba_stage", "talk.tray:SAFFRON"), guideIs("guide_step4", "r.node && r.step === 4 && /CONFRONT/.test(r.has)"), sizes("feba_sizes"),
      ev("staged_state", "window.__qa.state()", "(r) => r.staged === 'SAFFRON' && window.__qa.view().strikes === 0 && window.__qa.view().proofs.length === 0 ? true : 'staging must not decide anything: ' + JSON.stringify(r)", "confront-gesture"),
      tap("feba_cancel", "talk.cancel"), ev("cancelled_state", "window.__qa.state()", "(r) => !r.staged && !r.confront && r.selS === 'feba.where' ? true : JSON.stringify(r)", "confront-gesture"),
      ...confront("feba2", "SAFFRON")); continue;
  }
  if (n === "feba_again") { win.push(tap("again_stage", "talk.tray:SAFFRON"), tap("again_confront", "talk.confront")); continue; }
  if (n === "emran_pick") { win.push(tap("emran_pick", "talk.chip:emran.hands")); continue; }
  if (n === "emran_proof") { win.push({ name: "emran_proof_drag", act: "drag_target", from_target: "talk.tray:SHEET", to_target: "talk.chip:emran.hands", wait: "none", audit: false, shot: false }, ev("emran_modal_up", "new Promise((r) => { let n = 0; const t = setInterval(() => { if ((F.current && F.current.modal) || ++n > 80) { clearInterval(t); r(!!(F.current && F.current.modal)); } }, 200); })", "(r) => r === true ? true : 'the drag shortcut did not prove the lie'", "confront-gesture")); continue; }
  if (n === "juan_pick") { win.push(tap(n, "talk.chip:juan.with")); continue; }
  if (n === "juan_proof") { win.push(...confront("juan", "LAPTOP")); continue; }
  if (n === "bob_miss") { win.push(...confront("bob_miss", "WHITES")); continue; }
  if (n === "bob_proof" || n === "bob_proven" || n === "bob_pick") continue;
  if (n === "four_proofs") { win.push(ev(n, "window.__qa.view().proofs.length === 3 && window.__qa.view().strikes === 1", "(r) => r === true ? true : 'proofs/strikes wrong'", "state")); win[win.length - 1].expect = undefined; continue; }
  if (n === "board_open") {
    win.push(s, strings("board_strings_3", 3), { name: "reveal_bob", call: "board.reveal", args: ["bob.hands"] }, tap("board_select_bob", "board.card:bob.hands"),
      ev("board_selected", "({ sel: F.scenes.board.qa.sel(), c: window.__qa.confront() })", "(r) => r.sel === 'bob.hands' && !r.c ? true : JSON.stringify(r)", "confront-gesture"), strings("board_strings_selected", 3),
      { name: "reveal_sink", call: "board.reveal", args: ["ex:SINK"] }, tap("board_stage_sink", "board.ex:SINK"), sizes("board_sizes"), strings("board_strings_staged", 3),
      tap("board_confront", "board.confront", { wait: "none" }), tap("board_proven_ok", "modal.OK"), strings("board_strings_4", 4),
      ev("board_four_proofs", "window.__qa.view().proofs.length === 4 && window.__qa.view().strikes === 1", "(r) => r === true ? true : 'proofs/strikes wrong'", "state"));
    continue;
  }
  win.push(s);
}
win.forEach((s) => { if (s.name === "bob_proven") s.name = "x"; });
save("v3_win", win.filter((s) => s.name !== "x"));

/* ---------------- lose ---------------- */
const lose = [];
for (const s0 of load("v2_lose").steps) {
  const s = rename(s0), n = s.name;
  if (n === "guide_on") { lose.push(guideIs(n, "r.on && r.step === 0 && !r.node", "coach-misplaced")); continue; }
  if (n === "talk_bob") { lose.push(s, guideIs("bob_no_coach", "!r.node", "coach-misplaced"), tap("back_from_bob", "#back", { sel: "#back", scene_change: true }), tap("talk_feba_dismiss", "hub.sus:feba", { scene_change: true }),
    guideIs("feba_coach", "r.node && r.step === 0"), ev("dismiss_size", "(() => { const t = window.__qa.target('guide.dismiss'); return t || null; })()", "(r) => r && r.w >= 44 && r.h >= 44 ? true : 'dismiss under 44px or missing: ' + JSON.stringify(r)", "tap-size", { only: ["iphone_se", "iphone_15", "desktop_1440", "small_reduced"] }), tap("coach_dismiss", "guide.dismiss", { only: ["iphone_se", "iphone_15", "desktop_1440", "small_reduced"] }),
    { ...guideIs("coach_dismissed", "!r.on && !r.node", "coach-card"), ...{ only: ["iphone_se", "iphone_15", "desktop_1440", "small_reduced"] } }, tap("back_from_feba", "#back", { sel: "#back", scene_change: true }), tap("talk_bob_2", "hub.sus:bob", { scene_change: true })); continue; }
  if (/^(miss_\d)$/.test(n)) { lose.push(tap(n + "_stage", s.target), sizes(n + "_sizes"), tap(n, "talk.confront", s.scene_change ? { scene_change: true } : {})); continue; }
  lose.push(s);
}
save("v3_lose", lose);

/* ---------------- memory ---------------- */
save("v3_memory", load("v2_memory").steps.map(rename));

/* ---------------- fast mutation flow ---------------- */
const seed = "(() => { Object.keys(CASE.EV).forEach((e) => F.game.find(e)); CASE.ORDER.forEach((w) => CASE.CARDS.forEach((c) => F.game.hear(w + '.' + c.id))); [CASE.RULES[0], CASE.RULES[2]].forEach((r) => F.game.confront(r.s, r.e)); return true; })()";
save("mut_v3", [
  { name: "gate", act: "tap", sel: "#go-silent", wait: "scene:intro", audit: false }, { name: "intro_end", call: "intro.end" }, { name: "hub", act: "tap", sel: "#cta", scene_change: true },
  guideIs("hub_no_coach", "!r.node", "coach-misplaced"),
  { name: "seed_found", act: "eval", js: "(() => { Object.keys(CASE.EV).forEach((e) => F.game.find(e)); return true; })()", wait: "none", audit: false, expect: true },
  tap("talk_feba", "hub.sus:feba", { scene_change: true }), guideIs("coach_on_feba", "r.node && r.step === 0"), tap("ask_where", "talk.card:where"), tap("chip", "talk.chip:feba.where"),
  tap("stage", "talk.tray:SAFFRON"), sizes("sizes"), tap("confront", "talk.confront"), tap("proven", "modal.keep going"),
  { name: "seed_rest", act: "eval", js: seed, wait: "none", audit: false, expect: true },
  { name: "board", call: "scene.go", args: ["board", { from: "hub" }], initial_view: ["desktop_1440"] }, strings("strings_3", 3),
  { name: "reveal_bob", call: "board.reveal", args: ["bob.hands"] }, tap("select_bob", "board.card:bob.hands"), strings("strings_selected", 3),
  { name: "reveal_sink", call: "board.reveal", args: ["ex:SINK"] }, tap("stage_sink", "board.ex:SINK"), sizes("board_sizes"), strings("strings_staged", 3),
  tap("board_confront", "board.confront"), tap("board_ok", "modal.OK"), strings("strings_4", 4),
]);
console.log("v3 flows written");
