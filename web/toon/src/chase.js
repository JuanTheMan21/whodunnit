// The chase at the end. You run after them by yourself; steering and the Dash button are for cutting them off.
import { BOUNDS } from "./layout.js";
import { Walker } from "./walk.js";

const HIDES = [[-9.2, 1.7], [-7, 0.5], [-9.9, -0.6], [-5.2, 1.9], [-3.6, 0], [-2.8, 1.9], [0, 1.9], [0.2, -0.9], [3.6, 1.9], [3.6, -1.2], [5.2, 1.7], [8.7, 1.0], [8.6, -1.1], [4.9, -0.3]];

/** G: { ground, me, killer (the actor), sound, stick(), lean(old, walker), onSlip(), onCaught() } */
export function createChase(G) {
  const { ground, me, sound } = G;
  let killer = null, runner = null, hunting = false, burst = 0, slips = 0, stumble = 0, lead = 0, clock = 0, dashFor = 0, dashWait = 0;
  /** Run for wherever is furthest from the player, by the least risky start. */
  function flight(here, away, lazy) {
    const gap = away(here);
    runner.route = HIDES.map((h) => { const route = ground.path(here, h), first = route[0] ?? here, long = Math.hypot(h[0] - here[0], h[1] - here[1]); return { route, score: away(h) - long * lazy + Math.min(away(first) - gap, 0) * 2.5 - (long < 1 ? 9 : 0) }; }).sort((p, q) => q.score - p.score)[0].route;
  }
  return {
    get runner() { return runner; },
    get slips() { return slips; },
    get hunting() { return hunting; },
    hunt(on) { hunting = on; },
    start(who) {
      killer = who;
      runner = new Walker(ground, killer.root.position.x, killer.root.position.z);
      runner.yaw = killer.yaw; runner.hurry = true;
      burst = 1; slips = 0; stumble = 0; lead = 1.1; clock = 0; hunting = true;
      killer.act = "run"; killer.mood = "panic";
    },
    stop() { runner = null; hunting = false; },
    dash() { if (dashWait <= 0) { dashFor = 0.32; dashWait = 0.9; sound.play("step", 0.8, 0.7); } },
    /** How fast the player goes right now, compared with walking. */
    pace(dt, steering, chasing) {
      dashFor -= dt; dashWait -= dt; stumble -= dt;
      return (!chasing ? 1 : hunting && !steering ? 0.88 : 1.08) * (stumble > 0 ? 0.3 : dashFor > 0 ? 1.75 : 1);
    },
    update(dt) {
      const away = (p) => Math.hypot(p[0] - me.pos.x, p[1] - me.pos.y), here = [runner.pos.x, runner.pos.y], gap = away(here);
      clock += dt; lead -= dt; burst -= dt;
      if (!runner.route.length) flight(here, away, 0.25);
      // slower and slower, so nobody is ever stuck in the chase
      runner.boost = burst > 0 ? 1.3 : Math.max(0.5, 0.98 - Math.max(0, clock - 5) * 0.03);
      killer.stride += runner.move(dt) * 0.55;
      killer.root.position.set(runner.pos.x, 0, runner.pos.y); killer.yaw = runner.yaw; killer.lean = G.lean(killer.lean, runner);
      // steer yourself whenever you like; let go, or reach the spot you tapped, and the chase carries on
      if (!G.stick() && !me.route.length) hunting = true;
      if (hunting && !G.stick()) me.route = ground.path([me.pos.x, me.pos.y], here);
      if (lead > 0 || gap > (dashFor > 0 ? 1.45 : 0.82)) return; // a dash is a lunge: it reaches further
      if (slips === 2) { G.onCaught(); return; }
      // the first two grabs do not hold: they wriggle out and bolt for the open side of the building
      slips += 1; lead = 1.3; burst = 1.4; stumble = 0.7;
      const open = me.pos.x > (BOUNDS.left + BOUNDS.right) / 2 ? BOUNDS.left + 1.2 : BOUNDS.right - 1.2;
      runner.route = ground.path(here, [open, slips === 1 ? 1.7 : -0.6]);
      G.onSlip();
    },
  };
}
