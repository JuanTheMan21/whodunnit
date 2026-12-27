// Where the player's eyes are: named views, drag-to-look, and the torch that follows the pointer.
import * as THREE from "three";

const VIEWS = {
  cover: { from: [-0.75, 1.5, 2.25], to: [0.25, 1.3, 0], fov: 40 },
  look: { from: [0, 1.6, 2.35], to: [0, 1.22, 0], fov: 42 },
  inspect: { from: [0, 1.62, 1.75], to: [0, 1.2, 0.3], fov: 40 },
  gap: { from: [0.62, 1.62, 1.25], to: [0.62, 0.93, 0.62], fov: 40 },
  talk: { from: [0.1, 1.66, 1.32], to: [0, 1.6, 0], fov: 34 },
};

export function createCamera(calmMotion) {
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 30);
  const from = new THREE.Vector3(...VIEWS.cover.from);
  const to = new THREE.Vector3(...VIEWS.cover.to);
  const goalFrom = from.clone(), goalTo = to.clone();
  const drag = { yaw: 0, pitch: 0 };
  const eased = { yaw: 0, pitch: 0 };
  let fov = 40, goalFov = 40, view = "cover", wide = 1;

  return {
    camera,
    drag,
    get view() { return view; },
    go(name) {
      view = name;
      drag.yaw = drag.pitch = 0;
      this.frame();
    },
    /** Tall screens see less to the sides, so step back and open the lens. */
    frame() {
      const v = VIEWS[view];
      const tall = Math.max(0, 1.15 - wide);
      goalFrom.set(...v.from);
      goalTo.set(...v.to);
      goalFov = v.fov + tall * (view === "talk" ? 14 : view === "gap" ? 22 : 32);
      if (view === "talk") {
        goalFrom.z += tall * 0.25;
        goalTo.y -= 0.1 + tall * 0.16; // keep the face clear of the buttons below
        if (wide > 1.9) goalTo.x += 0.16; // short landscape phones have the buttons on the right
      }
      if (view === "look") {
        goalTo.y -= tall * 0.12;
        goalFrom.z += tall * 0.55;
      }
      if (view === "gap") goalTo.z += 0.05 + tall * 0.12;
    },
    resize(w, h) {
      wide = w / h;
      camera.aspect = wide;
      this.frame();
    },
    jump() {
      from.copy(goalFrom); to.copy(goalTo); fov = goalFov;
    },
    update(t, dt) {
      const k = calmMotion ? 1 : 1 - Math.exp(-dt * 3.6);
      from.lerp(goalFrom, k);
      to.lerp(goalTo, k);
      fov += (goalFov - fov) * k;
      const reach = view === "look" ? [0.62, 0.3] : [0.12, 0.08];
      drag.yaw = THREE.MathUtils.clamp(drag.yaw, -reach[0], reach[0]);
      drag.pitch = THREE.MathUtils.clamp(drag.pitch, -reach[1], reach[1]);
      const d = calmMotion ? 1 : 1 - Math.exp(-dt * 10);
      eased.yaw += (drag.yaw - eased.yaw) * d;
      eased.pitch += (drag.pitch - eased.pitch) * d;
      camera.position.copy(from);
      if (!calmMotion) {
        camera.position.y += Math.sin(t * 1.1) * 0.004;
        camera.position.x += Math.sin(t * 0.6) * 0.005;
      }
      camera.lookAt(to);
      camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), eased.yaw);
      camera.rotateX(eased.pitch);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
  };
}

const ray = new THREE.Raycaster();
const aim = new THREE.Vector3(0, 1.1, 0);
const side = new THREE.Vector3();

const centre = new THREE.Vector2(0, 0.1);

/* While something is in the hand, the torch opens up and stays on it. */
export function moveTorch(torch, camera, pointer, dt, power, holding) {
  ray.setFromCamera(holding ? centre : pointer, camera);
  aim.copy(ray.ray.origin).addScaledVector(ray.ray.direction, holding ? 0.8 : 3.2);
  const k = 1 - Math.exp(-dt * 9);
  torch.target.position.lerp(aim, k);
  side.set(0.22, -0.16, 0.05).applyQuaternion(camera.quaternion);
  torch.position.copy(camera.position).add(side);
  torch.angle += ((holding ? 0.62 : 0.3) - torch.angle) * k;
  torch.intensity += (power - torch.intensity) * k;
}

export function pickAt(pointer, camera, targets) {
  ray.setFromCamera(pointer, camera);
  return ray.intersectObjects(targets, true)[0]?.object ?? null;
}
