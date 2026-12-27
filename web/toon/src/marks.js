// The gold stars over evidence, the bubbles over people, and the ring where you tapped. None of them get an ink line.
import * as THREE from "three";
import { starShape } from "./props.js";

const flat = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
function bubble(r) { const s = new THREE.Shape(); s.absellipse(0, 0, r * 1.25, r, -1.2, 4.5, false); s.lineTo(-r * 0.5, -r * 1.7); return new THREE.ShapeGeometry(s, 20); }

export function createMarks(scene, C, props, cast) {
  function marker(outer, inner, color) {
    const g = new THREE.Group();
    [[outer, 0x1d1030, 0], [inner, color, 0.01]].forEach(([geo, c, z]) => { const m = new THREE.Mesh(geo, flat(c)); m.position.z = z; m.layers.set(1); g.add(m); });
    g.visible = false; scene.add(g);
    return g;
  }
  const marks = {
    ...Object.fromEntries(Object.keys(C.exhibits).map((id) => [id, marker(new THREE.ShapeGeometry(starShape(0.27, 0.14)), new THREE.ShapeGeometry(starShape(0.2, 0.092)), 0xffcf4a)])),
    ...Object.fromEntries(Object.keys(C.suspects).map((id) => [id, marker(bubble(0.17), bubble(0.115), 0xff8f96)])),
  };
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, depthWrite: false }));
  ring.layers.set(1); ring.visible = false; scene.add(ring);
  return {
    of: (id) => marks[id],
    ping(x, z) { ring.position.set(x, 0.03, z); ring.material.opacity = 1; },
    /** todo(id): should this one show? big: the id being walked to. */
    draw(t, dt, camera, todo, big, calm) {
      for (const [id, m] of Object.entries(marks)) {
        m.visible = todo(id);
        if (!m.visible) continue;
        const p = props[id];
        if (p) m.position.set(...(p.mark ?? [p.look[0], p.look[1] + 0.62, p.look[2] + 0.55]));
        else m.position.copy(cast[id].root.position).setY(cast[id].height + 0.42);
        m.position.y += calm ? 0 : Math.sin(t * 3 + m.id) * 0.06;
        m.scale.setScalar(big === id ? 1.45 : 1);
        m.quaternion.copy(camera.quaternion);
      }
      ring.material.opacity = Math.max(0, ring.material.opacity - dt * 1.8);
      ring.visible = ring.material.opacity > 0;
    },
  };
}
