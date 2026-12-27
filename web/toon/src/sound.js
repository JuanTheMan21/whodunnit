// Music, effects and voices. Nothing plays before the first tap; music dips under anyone speaking.
/** voices: the folder of recorded lines. known: the lines that exist, or null to try them all. */
export function createSound(effects, songs, voices = "voice", known = null) {
  let ctx = null, out, music, talking = null, song = null, songGain = null, muted = false;
  const clips = new Map();
  const raw = new Map(), probe = { node: null, data: null };
  const get = (url) => { if (!raw.has(url)) raw.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url))))); return raw.get(url); };
  const load = (url) => { if (!clips.has(url)) clips.set(url, get(url).then((b) => ctx.decodeAudioData(b.slice(0))).catch(() => null)); return clips.get(url); };
  const clip = (k) => (k.startsWith("every/") ? `voice/${k}.mp3` : `${voices}/${k}.mp3`);
  const file = (n) => `sound/noel/${n}.mp3`;
  const duck = (to, secs) => { music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(to, ctx.currentTime, secs); };
  return {
    start() {
      if (ctx) return;
      ctx = window.whodunit?.audio ?? new (window.AudioContext || window.webkitAudioContext)(); // the app opens one during the tap, or phones stay silent
      out = ctx.createGain(); out.connect(ctx.destination); out.gain.value = muted ? 0 : 1;
      music = ctx.createGain(); music.gain.value = 0.42; music.connect(out);
      [...effects, ...songs].forEach((n) => load(file(n)));
    },
    async play(name, gain = 0.7, rate = 1) {
      if (!ctx || document.hidden) return;
      const b = await load(file(name));
      if (!b) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
      s.connect(g).connect(out); s.start();
    },
    async song(name) {
      if (!ctx || song === name) return;
      song = name;
      songGain?.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      if (!name) return;
      const b = await load(file(name));
      if (!b || song !== name) return;
      const s = ctx.createBufferSource();
      songGain = ctx.createGain(); songGain.gain.value = 0; songGain.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
      s.buffer = b; s.loop = true; s.connect(songGain).connect(music); s.start();
    },
    /** Fetch before the first tap, so the film never starts ahead of its own voice. */
    fetchEarly(keys) { keys.filter((k) => !known || known.has(k)).forEach((k) => get(clip(k)).catch(() => null)); },
    preload(keys) { return ctx ? Promise.all(keys.filter((k) => !known || known.has(k)).map((k) => load(clip(k)))) : Promise.resolve(); },
    /** How loud the voice is right now, 0 to 1, or null when nobody is being played. */
    loud() { if (!talking?.node || !probe.node) return null; probe.node.getByteTimeDomainData(probe.data); let m = 0; for (const v of probe.data) m = Math.max(m, Math.abs(v - 128)); return m / 128; },
    /** Comic mumble for a line with no recording: soft blips, one per syllable, at the speaker's own pitch. */
    mumble(text, secs, pitch = 220) {
      this.hush();
      if (!ctx || muted || document.hidden) return;
      const n = Math.max(2, Math.round((text.match(/[aeiouy]+/gi) ?? []).length)), g = ctx.createGain(); g.gain.value = 0.16; g.connect(out);
      const mine = (talking = { key: text, node: null, mumbles: [] });
      for (let i = 0; i < n; i++) {
        const at = ctx.currentTime + 0.03 + (i / n) * secs, o = ctx.createOscillator(), e = ctx.createGain(), f = pitch * (0.9 + 0.22 * Math.abs(Math.sin(text.charCodeAt((i * 3) % text.length) * 1.7)));
        o.type = "triangle"; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.82, at + 0.08);
        e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(1, at + 0.012); e.gain.exponentialRampToValueAtTime(0.01, at + 0.1);
        o.connect(e).connect(g); o.start(at); o.stop(at + 0.12); mine.mumbles.push(o);
      }
    },
    /** Says a line and resolves to its length in seconds as soon as it starts (0 if there is no clip). */
    async say(key) {
      this.hush();
      if (!ctx) return 0;
      if (known && !known.has(key) && !key.startsWith("s-")) return 0; // "s-" names come from the server, once earned
      const mine = (talking = { key }), b = await load(clip(key));
      if (!b || talking !== mine) return 0;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = 1.15; s.buffer = b; s.connect(g).connect(out); s.start(); mine.node = s;
      if (!probe.node) { probe.node = ctx.createAnalyser(); probe.node.fftSize = 256; probe.data = new Uint8Array(256); }
      g.connect(probe.node);
      duck(0.16, 0.08);
      s.onended = () => { if (talking === mine) { talking = null; duck(0.42, 0.4); } };
      return b.duration;
    },
    hush() { const t = talking; talking = null; try { t?.node?.stop(); t?.mumbles?.forEach((o) => o.stop()); } catch { /* already over */ } if (ctx) duck(0.42, 0.3); },
    mute(on) { muted = on; if (out) out.gain.value = on ? 0 : 1; },
    pause(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); },
  };
}
