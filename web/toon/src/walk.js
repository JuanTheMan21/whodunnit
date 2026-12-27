// Movement, built to never annoy: tap where you want to go, or drag, or use keys. Corners slide, paths go round
// furniture by themselves, and letting go stops you at once. Pure logic plus one input reader; no 3D in here.

const CELL = 0.2;

/** Everything about where a body may stand. solids: [centre x, centre z, half width, half depth]. */
export class Ground {
  constructor(solids, bounds, radius = 0.3) {
    Object.assign(this, { solids, bounds, radius });
    this.w = Math.ceil((bounds.right - bounds.left) / CELL) + 1;
    this.h = Math.ceil((bounds.front - bounds.back) / CELL) + 1;
    this.free = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.free[j * this.w + i] = this.clear(...this.at(i, j)) ? 1 : 0;
  }
  at(i, j) { return [this.bounds.left + i * CELL, this.bounds.back + j * CELL]; }
  clear(x, z, pad = 0.02) {
    const b = this.bounds, r = this.radius + pad;
    if (x < b.left - 1e-6 || x > b.right + 1e-6 || z < b.back - 1e-6 || z > b.front + 1e-6) return false;
    return this.solids.every(([cx, cz, w, d]) => Math.hypot(Math.max(Math.abs(x - cx) - w, 0), Math.max(Math.abs(z - cz) - d, 0)) >= r);
  }
  /** Push a point out of anything solid. Sliding along edges comes free, because only the inward part is removed. */
  push(p, r = this.radius) {
    for (let pass = 0; pass < 2; pass++) for (const [x, z, w, d] of this.solids) {
      const cx = Math.min(Math.max(p.x, x - w), x + w), cz = Math.min(Math.max(p.y, z - d), z + d);
      const dx = p.x - cx, dz = p.y - cz, m = Math.hypot(dx, dz);
      if (m > 0 && m < r) { p.x = cx + (dx / m) * r; p.y = cz + (dz / m) * r; }
      else if (m === 0) {
        // fully inside: leave by the nearest side
        const out = [[x - w - r - p.x, 0], [x + w + r - p.x, 0], [0, z - d - r - p.y], [0, z + d + r - p.y]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0];
        p.x += out[0]; p.y += out[1];
      }
    }
    p.x = Math.min(Math.max(p.x, this.bounds.left), this.bounds.right);
    p.y = Math.min(Math.max(p.y, this.bounds.back), this.bounds.front);
    return p;
  }
  cell(x, z) {
    const ci = Math.round((x - this.bounds.left) / CELL), cj = Math.round((z - this.bounds.back) / CELL);
    let best = null, near = Infinity;
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (this.free[j * this.w + i]) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < near) { near = d; best = [i, j]; } }
    return best;
  }
  sees(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08);
    for (let k = 1; k < n; k++) if (!this.clear(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, -0.01)) return false;
    return true;
  }
  /** Shortest walk as a list of corners. An unreachable goal leads to the closest free spot instead of nowhere. */
  path(from, to) {
    const { w, h, free } = this, [si, sj] = this.cell(...from), [gi, gj] = this.cell(...to), start = sj * w + si, goal = gj * w + gi;
    const cost = new Float32Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), open = new Map([[start, 0]]);
    cost[start] = 0;
    while (open.size) {
      let n = -1, low = Infinity;
      for (const [k, f] of open) if (f < low) { low = f; n = k; }
      if (n === goal) break;
      open.delete(n);
      const i = n % w, j = (n / w) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj, m = b * w + a;
        if ((!di && !dj) || a < 0 || b < 0 || a >= w || b >= h || !free[m] || (di && dj && (!free[j * w + a] || !free[b * w + i]))) continue;
        const c = cost[n] + Math.hypot(di, dj);
        if (c < cost[m] - 1e-4) { cost[m] = c; back[m] = n; open.set(m, c + Math.hypot(a - gi, b - gj)); }
      }
    }
    const raw = [];
    for (let n = goal; n !== -1 && n !== start; n = back[n]) raw.unshift(this.at(n % w, (n / w) | 0));
    if (this.clear(...to) && raw.length) raw[raw.length - 1] = [...to];
    // pull the string tight, so nobody walks in steps
    const out = [];
    let here = from;
    for (let k = 0; k < raw.length; ) { let far = k; for (let m = raw.length - 1; m > k; m--) if (this.sees(here, raw[m])) { far = m; break; } out.push(raw[far]); here = raw[far]; k = far + 1; }
    return out;
  }
}

/** Moves a body along a stick direction or a path. Same feel at any frame rate. */
export class Walker {
  constructor(ground, x, z) {
    Object.assign(this, { ground, pos: { x, y: z }, vel: { x: 0, y: 0 }, route: [], yaw: 0, boost: 1 });
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.y); }
  go(to) { this.route = this.ground.path([this.pos.x, this.pos.y], to); }
  stop() { this.route = []; }
  /** Somebody is standing on the spot, or in the way: once it stops getting nearer, this is close enough. */
  settle(dt) {
    if (!this.route.length) { this.best = Infinity; return; }
    const far = this.left();
    if (this.route !== this.goal || far < this.best - 0.04) { this.goal = this.route; this.best = far; this.idle = 0; return; }
    this.idle += dt;
    if (this.idle > 0.6) this.stop();
  }
  left() { let d = 0, p = [this.pos.x, this.pos.y]; for (const q of this.route) { d += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return d; }
  move(dt, stick = null) {
    let x = 0, y = 0, speed = 3.2;
    if (stick) {
      this.route = [];
      const m = Math.hypot(stick.x, stick.y), k = Math.min(m, 1);
      x = stick.x / m; y = stick.y / m;
      speed = 1.6 + 2.9 * k * k; // a small push creeps, a full push runs
    } else if (this.route.length) {
      const far = this.left();
      while (this.route.length) {
        const [gx, gz] = this.route[0], d = Math.hypot(gx - this.pos.x, gz - this.pos.y);
        if (d < (this.route.length > 1 ? 0.22 : 0.06)) { this.route.shift(); continue; }
        x = (gx - this.pos.x) / d; y = (gz - this.pos.y) / d;
        break;
      }
      speed = this.hurry ? 4.5 : Math.min(far > 2.6 ? 4.5 : 3.4, 0.9 + far * 5); // run long walks, ease into the last step
    }
    const go = x || y, rate = 1 - Math.exp(-dt * (go ? 13 : 22));
    speed *= this.boost;
    this.vel.x += (x * speed - this.vel.x) * rate;
    this.vel.y += (y * speed - this.vel.y) * rate;
    const before = { ...this.pos };
    this.pos.x += this.vel.x * dt; this.pos.y += this.vel.y * dt;
    this.ground.push(this.pos);
    const went = Math.hypot(this.pos.x - before.x, this.pos.y - before.y);
    if (this.speed > 0.3) {
      const want = Math.atan2(this.vel.x, this.vel.y), diff = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
      this.yaw += diff * (1 - Math.exp(-dt * 14));
      this.turn = diff;
    } else this.turn = 0;
    return went;
  }
}

/** Reads fingers, mouse and keys. A still press is a tap; a moving press is a stick, from wherever it began. */
export function readInput(el, { onTap, onKey, onStick }) {
  const keys = new Set(), stick = { id: null, x0: 0, y0: 0, x: 0, y: 0, live: false };
  const DIR = { a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0], w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1] };
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("#app, dialog")) return; // typing in the app is not walking
    const k = e.key.toLowerCase(), button = e.target.closest?.("button, a");
    if (button && (k === "enter" || k === " ")) return;
    if (DIR[k]) { keys.add(k); e.preventDefault(); } else if (!e.repeat && onKey(k)) e.preventDefault();
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());
  el.addEventListener("pointerdown", (e) => { if (stick.id !== null) return; Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, live: false }); el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0;
    const d = Math.hypot(dx, dy);
    if (!stick.live && d < 14) return;
    stick.live = true;
    // the base trails the thumb, so changing direction never needs a long drag back
    if (d > 56) { stick.x0 = e.clientX - (dx / d) * 56; stick.y0 = e.clientY - (dy / d) * 56; dx = (dx / d) * 56; dy = (dy / d) * 56; }
    stick.x = dx / 56; stick.y = dy / 56;
    onStick(stick, dx, dy);
  });
  const up = (e) => { if (e.pointerId !== stick.id) return; if (!stick.live && e.type === "pointerup") onTap(e.clientX, e.clientY); Object.assign(stick, { id: null, live: false, x: 0, y: 0 }); onStick(null); };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  return {
    clear() { keys.clear(); },
    get() {
      if (stick.live && Math.hypot(stick.x, stick.y) > 0.15) return { x: stick.x, y: stick.y };
      let x = 0, y = 0;
      for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
      return x || y ? { x: x / Math.hypot(x, y), y: y / Math.hypot(x, y) } : null;
    },
  };
}
