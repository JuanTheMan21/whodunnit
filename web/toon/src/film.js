// The opening film, played live by the same actors on the same set. It tells the story, then teaches the game.
// Each shot sets the stage once and then only moves the camera, so it can be skipped at any moment.
import { actIn } from "./acts.js";
import { readTime } from "./talk.js";
const mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k);

/** stage: { cast, player, press, sound, setScene, markers, props, floor }. view: (x, y, z, far, tilt, swing) */
export function createFilm(film, C, stage, view, ui) {
  const { cast, player, press, sound } = stage;
  const put = (a, x, z, yaw = 0, act = "idle", mood = "calm") => { a.root.visible = true; a.root.position.set(x, 0, z); a.root.rotation.x = 0; a.yaw = yaw; a.act = act; a.mood = mood; a.quiet(); };
  const tall = () => innerHeight > innerWidth;
  const close = (a, k, side = 0.35) => { stage.clear(null, true); const p = a.root.position, h = a.height; view(p.x + side * 0.3, h * 0.66, p.z, tall() ? 6.9 : 4.6 - 0.25 * k, 0.1, side * (0.7 - 0.25 * k)); };
  const rehearsal = () => {
    stage.setScene("in"); stage.clear(null); stage.markers(false); player.root.visible = false;
    const spots = [[-6.9, -0.7, 0.3], [-2.75, -0.85, 0.35], [-0.45, -0.6, -0.4], [7.6, -0.6, 0]];
    Object.keys(C.suspects).forEach((id, i) => put(cast[id], ...spots[i])); put(cast.victim, 2.5, -0.2, -0.35);
  };
  const hello = (id) => ({ start() { const a = cast[id]; a.act = id === "victim" ? "cheer" : "idle"; if (id !== "victim") a.doing(C.suspects[id].doing ?? actIn(C.suspects[id].intro)); sound.play("tap", 0.5); }, cam: (k) => close(cast[id], k, id === Object.keys(C.suspects).at(-1) ? 0.5 : -0.5) });
  const demo = (to, marks) => { stage.demo(to); stage.markers(marks); };
  const shots = {
    outside: { start() { stage.setScene("out"); sound.play("toll", 0.6); }, cam(k) { const e = soft(k), t = tall(); view(mix(-1.4, 0.4, e), mix(3.4, 1.9, e), 0, mix(t ? 25 : 17, t ? 17 : 10.5, e), 0.1, mix(-0.32, 0.12, e)); } },
    hall: { start: rehearsal, cam(k) { view(mix(tall() ? -7.8 : -6.5, 5.2, soft(k)), 1.5, -0.6, tall() ? 14 : 9.6, 0.22, 0); } },
    ...Object.fromEntries(Object.keys(cast).map((id) => [id, hello(id)])),
    dark: {
      start() { rehearsal(); cast.victim.root.visible = false; this.beat = 0; },
      cam(k, t) {
        view(mix(-1.2, 0.6, soft(k)), 1.45, -0.6, tall() ? 13 : 10.2, 0.2, 0);
        if (this.beat === 0 && t > 0.9) { this.beat = 1; press.night.value = 1; sound.play("power", 0.9); sound.song(null); for (const a of Object.values(cast)) a.root.visible = false; }
        if (this.beat === 1 && t > 3.3) { this.beat = 2; sound.play("thud", 0.9); stage.shake(0.5); }
      },
    },
    body: {
      start() { stage.toCrime(); press.night.value = 0; player.root.visible = false; sound.play("power", 0.7, 1.3); sound.song("music"); },
      cam(k) { const [x, z] = stage.floor; view(x - 0.15, 0.35, z - 0.1, mix(tall() ? 6.4 : 4.4, tall() ? 9.4 : 7.4, soft(k)), 0.42, 0.18); },
    },
    look: { start(s) { stage.toCrime(); player.root.visible = false; sound.play("tap", 0.6, 0.8); this.p = stage.props[s.at]; stage.clear(this.p); }, cam(k) { const { look: [x, y, z], size } = this.p; view(x, y, z, size * (tall() ? 4.6 : 3.1) * (1.1 - 0.16 * soft(k)), 0.14, mix(-0.3, 0.12, k)); } },
    you: { start() { stage.toCrime(); const [x, z] = stage.floor; put(player, x - 3.0, z - 1.2, 0.2); this.x = x - 3.0; sound.play("toll", 0.45); }, cam(k) { view(mix(this.x - 0.1, this.x - 0.6, k), mix(0.7, 0.95, k), -1, mix(tall() ? 7 : 4.8, tall() ? 8.5 : 6.4, soft(k)), 0.12, mix(-0.4, -0.15, k)); } },
    monty: { start() { stage.toCrime(); const [x, z] = stage.floor; put(player, x - 3.0, z - 1.2, 0.1, "tip"); player.jolt(stage.now()); sound.play("tap", 0.6); }, cam: (k) => close(player, k, 0.5) },
    how1: { start() { player.act = "idle"; demo([1.6, 0.4], true); }, cam() { view(1.9, 1.3, -0.5, tall() ? 12 : 8.6, 0.36, 0); } },
    how2: { start() { demo([1.6, 0.4], false); ui.lesson("lie"); }, cam() { view(1.9, 1.5, -0.8, tall() ? 12 : 8.2, 0.3, 0); } },
    how3: { start() { demo([1.6, 0.4], false); ui.lesson("lists"); }, cam() { view(1.9, 1.5, -0.8, tall() ? 12 : 8.2, 0.3, 0); } },
  };

  let at = -1, clock = 0, length = 0, done = null, waiting = 0;
  function next() {
    at += 1;
    const s = film.shots[at];
    ui.lesson(null);
    if (!s) return finish();
    clock = 0; length = Math.max(s.secs, s.say ? readTime(s.say) + 0.7 : 0); waiting = 0;
    shots[s.shot].start(s);
    ui.caption(s.how ?? s.say ?? "", !!s.how);
    ui.sticker(s.name ?? "", s.job ?? "");
    const mine = at;
    // the picture waits for the voice, and the cut waits for the last word
    if (s.say) { waiting = 2.5; sound.say(s.clip).then((d) => { if (at !== mine) return; waiting = 0; if (d) length = Math.max(s.secs, clock + d + 0.6); }); }
  }
  function finish() {
    const end = done; done = null; at = -1;
    press.iris.value = 9; press.night.value = 0;
    sound.hush(); ui.caption("", false); ui.sticker("", ""); ui.lesson(null); stage.markers(true);
    end?.();
  }
  return {
    get on() { return done !== null; },
    get shot() { return film.shots[at]?.shot; },
    /** Who is talking on screen, so their mouth can move. The narrator has no mouth. */
    get speaker() { return film.shots[at]?.by ?? null; },
    /** Close the iris while the voices load. */
    black() { press.iris.value = 0; },
    play(then) { done = then; at = -1; next(); },
    skip() { if (done) finish(); },
    /** Only the tests use this. A stray tap must never cut a scene short. */
    hurry() { if (done) next(); },
    update(dt) {
      if (!done) return;
      if (waiting > 0) waiting -= dt; else clock += dt;
      const s = film.shots[at], k = Math.min(clock / length, 1);
      shots[s.shot].cam(k, clock);
      if (s.shot === "how2") ui.step(k); // the example keeps time with the voice
      // iris in at the very start, round the big cuts, and out at the end, like an old cartoon reel
      const big = ["outside", "hall", "dark"].includes(s.shot), closes = ["outside", Object.keys(C.suspects).at(-1), "body"].includes(s.shot);
      const open = big ? soft(Math.min(clock / 0.55, 1)) : 1, shut = closes ? soft(Math.min(Math.max(length - clock, 0) / 0.45, 1)) : 1;
      press.iris.value = open * shut >= 1 ? 9 : open * shut * 1.25;
      if (clock >= length) next();
    },
  };
}
