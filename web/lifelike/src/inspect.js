// Picking an exhibit up, turning it in the hand, and noticing when the telling side faces the player.
import * as THREE from "three";

/* face = the side (in the object's own axes) that shows the clue; start = how it is first held. */
const HOLD = {
  COOKER: { away: 0.72, start: [0.12, 2.5, 0], shown: [0.95, 0.5, 0], face: [0, 1, 0], need: 0.62 },
  SHEET: { away: 0.56, start: [0.35, 0.5, 0], shown: [1.5, 0, 0], face: [0, 1, 0], need: 0.93 },
  PIN: { away: 0.72, start: [0.5, 0.35, 0.1], shown: [0.7, -0.25, 0.1], face: null, need: 1, low: true },
};
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

export function createInspector(exhibits) {
  const homes = {};
  for (const [id, o] of Object.entries(exhibits)) {
    o.geometry.computeBoundingBox();
    homes[id] = { pos: o.position.clone(), quat: o.quaternion.clone(), mid: o.geometry.boundingBox.getCenter(new THREE.Vector3()) };
  }
  let held = null; // { id, quat, goal, seen }
  const returning = new Set();
  const spot = new THREE.Vector3(), quat = new THREE.Quaternion(), dir = new THREE.Vector3(), off = new THREE.Vector3();

  const pose = ([x, y, z]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

  return {
    get id() { return held?.id ?? null; },
    get busy() { return Boolean(held) || returning.size > 0; },
    take(id) {
      returning.delete(id);
      held = { id, goal: pose(HOLD[id].start), seen: false, t: 0 };
    },
    putBack() {
      if (held) returning.add(held.id);
      held = null;
    },
    spin(dx, dy) {
      if (!held) return;
      held.goal.premultiply(quat.setFromAxisAngle(Y, dx * 0.009)).premultiply(quat.setFromAxisAngle(X, dy * 0.009));
    },
    showClue() {
      if (held) held.goal = pose(HOLD[held.id].shown);
    },
    /** Returns the exhibit id on the frame its clue is first seen. */
    update(dt, camera) {
      const k = 1 - Math.exp(-dt * 7);
      for (const id of [...returning]) {
        const o = exhibits[id], h = homes[id];
        o.position.lerp(h.pos, k);
        o.quaternion.slerp(h.quat, k);
        if (o.position.distanceTo(h.pos) < 0.002) {
          o.position.copy(h.pos);
          o.quaternion.copy(h.quat);
          returning.delete(id);
        }
      }
      if (!held) return null;
      const cfg = HOLD[held.id], o = exhibits[held.id];
      held.t += dt;
      const tall = Math.max(0, 1 - camera.aspect);
      quat.copy(camera.quaternion).multiply(held.goal);
      o.quaternion.slerp(quat, k);
      spot.set(cfg.low ? 0.02 : 0, cfg.low ? -0.09 : 0.05 + tall * 0.05, -cfg.away * (1 + tall * 0.75)).applyQuaternion(camera.quaternion).add(camera.position);
      off.copy(homes[held.id].mid).applyQuaternion(o.quaternion);
      o.position.lerp(spot.sub(off), k);
      if (held.seen || !cfg.face || held.t < 0.7) return null;
      dir.set(...cfg.face).applyQuaternion(o.quaternion);
      off.copy(camera.position).sub(o.position).normalize();
      if (dir.dot(off) < cfg.need) return null;
      held.seen = true;
      held.goal = pose(cfg.shown); // settle on the telling side, so the picture matches the words
      return held.id;
    },
  };
}
