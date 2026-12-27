// Emran as a performer: lip-sync, blinking, eye contact, breathing and mood.
import * as THREE from "three";

const MOODS = {
  calm: { browDownLeft: 0.12, browDownRight: 0.12, mouthPressLeft: 0.1, mouthPressRight: 0.1 },
  guarded: { browDownLeft: 0.42, browDownRight: 0.34, eyeSquintLeft: 0.3, eyeSquintRight: 0.3, mouthPressLeft: 0.25, mouthPressRight: 0.25 },
  annoyed: { browDownLeft: 0.7, browDownRight: 0.7, noseSneerLeft: 0.3, noseSneerRight: 0.2, eyeSquintLeft: 0.4, eyeSquintRight: 0.4, mouthFrownLeft: 0.3, mouthFrownRight: 0.3 },
  shaken: { browInnerUp: 0.85, eyeWideLeft: 0.35, eyeWideRight: 0.35, mouthFrownLeft: 0.45, mouthFrownRight: 0.45 },
};
const JAW = { aa: 0.42, O: 0.3, E: 0.24, I: 0.16, U: 0.14, RR: 0.12, kk: 0.14, CH: 0.1, nn: 0.1, DD: 0.1, TH: 0.12, SS: 0.05 };

export function createActor(root, calmMotion) {
  const faces = [];
  const bones = {};
  root.traverse((o) => {
    if (o.isMesh && o.morphTargetDictionary) faces.push(o);
    if (o.isBone) bones[o.name] = { bone: o, rest: o.quaternion.clone() };
  });
  const now = {};
  const goal = {};
  const names = new Set(faces.flatMap((f) => Object.keys(f.morphTargetDictionary)));
  for (const n of names) now[n] = goal[n] = 0;

  let mood = "calm";
  let speech = null; // { track, clock }
  let blinkAt = 1.5;
  let lookAway = 0;
  let nextGlance = 4;
  const turn = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const headPos = new THREE.Vector3();
  let yaw = 0, pitch = 0;

  function bend(name, x, y, z) {
    const b = bones[name];
    if (!b) return;
    // rotate in the parent's world frame, so x/y/z mean nod/turn/tilt whatever the bone's own axes are
    const parent = b.bone.parent.getWorldQuaternion(new THREE.Quaternion());
    turn.setFromEuler(euler.set(x, y, z));
    b.bone.quaternion.copy(parent.clone().invert().multiply(turn).multiply(parent).multiply(b.rest));
  }

  return {
    head: bones.head?.bone,
    names,
    speak(track, clock) { speech = { track, clock }; },
    hush() { speech = null; },
    setMood(next) { mood = next; },
    get speaking() { return Boolean(speech); },

    update(t, dt, eye) {
      for (const n of names) goal[n] = 0;
      for (const [n, v] of Object.entries(MOODS[mood])) goal[n] = v;

      let level = 0;
      if (speech) {
        const at = speech.clock();
        const { steps, level: curve, secs } = speech.track;
        if (at > secs + 0.1) speech = null;
        else if (at >= 0) {
          level = curve[Math.min(curve.length - 1, Math.floor(at * 25))] ?? 0;
          let i = steps.findLastIndex((s) => s[0] <= at + 0.05);
          if (i >= 0) {
            const shape = steps[i][1];
            const loud = 0.45 + 0.55 * level;
            if (shape !== "sil") {
              goal[`viseme_${shape}`] = 0.85 * loud;
              goal.jawOpen = (JAW[shape] ?? 0) * loud;
              for (const n of ["mouthPressLeft", "mouthPressRight"]) goal[n] = 0;
            }
          }
          goal.browInnerUp = (goal.browInnerUp || 0) + level * 0.18;
        }
      }

      if (t > blinkAt) {
        const k = (t - blinkAt) / 0.16;
        if (k > 1) blinkAt = t + (mood === "shaken" ? 0.7 : 1.8) + Math.random() * 3;
        else goal.eyeBlinkLeft = goal.eyeBlinkRight = Math.sin(Math.PI * k) * 1.15;
      }
      if (t > nextGlance) {
        lookAway = lookAway ? 0 : (Math.random() < 0.5 ? -1 : 1) * (mood === "calm" ? 0.35 : 0.6);
        nextGlance = t + (lookAway ? 0.7 : 3 + Math.random() * 4);
      }

      // hold the player's eye: head does part of the turn, eyes do the rest
      bones.head.bone.getWorldPosition(headPos);
      const dx = eye.x - headPos.x, dy = eye.y - (headPos.y + 0.09), dz = eye.z - headPos.z;
      const wantYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.6, 0.6);
      const wantPitch = THREE.MathUtils.clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.3, 0.3);
      yaw += (wantYaw * 0.7 - yaw) * Math.min(1, dt * 3);
      pitch += (wantPitch * 0.7 + (mood === "shaken" ? 0.09 : 0) - pitch) * Math.min(1, dt * 3);
      const side = (wantYaw - yaw) * 1.6 + lookAway;
      goal[side > 0 ? "eyeLookOutLeft" : "eyeLookInLeft"] = Math.abs(side);
      goal[side > 0 ? "eyeLookInRight" : "eyeLookOutRight"] = Math.abs(side);

      const s = calmMotion ? 0 : 1;
      const nod = level * 0.05 * Math.sin(t * 6.1) * s;
      bend("spine_03", Math.sin(t * 1.35) * 0.008 * s, Math.sin(t * 0.4) * 0.01 * s, 0);
      bend("neck_01", pitch * 0.35 + nod * 0.4, yaw * 0.35, 0);
      bend("head", pitch * 0.65 + nod + Math.sin(t * 0.7) * 0.01 * s, yaw * 0.65 + Math.sin(t * 0.53) * 0.018 * s, Math.sin(t * 0.37) * 0.02 * s);

      for (const n of names) {
        const speed = n.startsWith("eyeBlink") ? 45 : n.startsWith("viseme") || n === "jawOpen" ? 20 : n.startsWith("eyeLook") ? 16 : 5;
        now[n] += (goal[n] - now[n]) * Math.min(1, dt * speed);
      }
      for (const f of faces) for (const [n, i] of Object.entries(f.morphTargetDictionary)) f.morphTargetInfluences[i] = now[n];
    },
  };
}
