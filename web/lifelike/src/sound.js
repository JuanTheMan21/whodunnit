// One audio graph: voice, effects, and a bed of music and room tone that ducks under speech.
const EFFECTS = ["lift_cooker", "lift_pin", "lift_sheet", "down", "tap", "clue", "wrong", "break"];
const VOICES = ["intro", "greeting", "where", "with", "hands", "break", "miss0", "miss1"];

export function createSound(base) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const bed = ctx.createGain();
  bed.connect(master);
  const buffers = {};
  let voice = null;
  let muted = false;

  async function load(key, url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status}`);
      buffers[key] = await ctx.decodeAudioData(await res.arrayBuffer());
    } catch (e) {
      console.warn(`sound ${key} did not load: ${e.message}`); // the game stays playable from subtitles
    }
  }

  function start(key, gain, into, loop = false) {
    if (!buffers[key]) return null;
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    src.buffer = buffers[key];
    src.loop = loop;
    amp.gain.value = gain;
    src.connect(amp).connect(into);
    src.start();
    return src;
  }

  function duck(level, secs) {
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(level, ctx.currentTime, secs);
  }

  return {
    ctx,
    ready: Promise.all([
      ...EFFECTS.map((n) => load(`fx_${n}`, `${base}sound/${n}.mp3`)),
      ...VOICES.map((n) => load(`vo_${n}`, `${base}voice/${n}.mp3`)),
      load("music", `${base}sound/music.mp3`),
      load("room", `${base}sound/room.mp3`),
    ]),
    begin() {
      ctx.resume();
      bed.gain.value = 0;
      start("music", 0.42, bed, true);
      start("room", 0.55, bed, true);
      duck(1, 1.5);
    },
    fx: (name) => start(`fx_${name}`, 0.8, master),
    stopVoice() {
      if (!voice) return;
      const old = voice;
      voice = null;
      old.stop();
    },
    /** Plays a line. Returns { clock, done }. Without audio it runs on a timer, so subtitles still work. */
    say(name, fallbackSecs = 3) {
      this.stopVoice();
      const src = start(`vo_${name}`, 1, master);
      const audioTime = Boolean(src) && ctx.state === "running";
      const tick = audioTime ? () => ctx.currentTime : () => performance.now() / 1000;
      const from = tick();
      const secs = src?.buffer.duration ?? fallbackSecs;
      voice = src;
      duck(0.35, 0.15);
      const done = new Promise((resolve) => {
        setTimeout(() => {
          if (voice === src) { voice = null; duck(1, 0.6); }
          resolve();
        }, secs * 1000 + 120);
      });
      return { clock: () => tick() - from, done };
    },
    toggleMute() {
      muted = !muted;
      master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
      return muted;
    },
  };
}
