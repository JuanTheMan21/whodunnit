/* All sound is synthesised with WebAudio. Nothing plays until F.sfx.enable() runs from a tap. */
(function () {
  let ctx, master, noiseBuf, bed, beatTimer, level = 0;
  const S = (F.sfx = {});
  S.on = () => !!ctx && F.snd;

  S.enable = () => {
    F.snd = true;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") ctx.resume();
    S.loadVoices && S.loadVoices();
    if (master) master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.05);
  };
  S.disable = () => { F.snd = false; if (master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05); S.stopVoice(); };

  const env = (g, t, a, d, pk) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const osc = (type, f, t, dur, pk, o = {}) => {
    if (!S.on()) return;
    const t0 = ctx.currentTime + (t || 0), os = ctx.createOscillator(), g = ctx.createGain(); os.type = type;
    os.frequency.setValueAtTime(f, t0); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    if (o.detune) os.detune.value = o.detune;
    env(g, t0, o.a || 0.005, dur, pk);
    let n = os; if (o.lp) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = o.lp; os.connect(lp); n = lp; }
    n.connect(g); g.connect(master); os.start(t0); os.stop(t0 + dur + (o.a || 0.005) + 0.05);
  };
  const noise = (t, dur, pk, type, f, o = {}) => {
    if (!S.on()) return;
    const t0 = ctx.currentTime + (t || 0), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = o.q || 1;
    if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    env(g, t0, o.a || 0.003, dur, pk); s.connect(fl); fl.connect(g); g.connect(master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.1);
  };

  S.thunk = () => { osc("sine", 120, 0, 0.32, 0.9, { to: 42 }); noise(0, 0.06, 0.25, "lowpass", 600); };
  S.glint = () => { osc("sine", 2093, 0, 0.5, 0.05); osc("sine", 3136, 0.04, 0.45, 0.035); };
  S.slap = () => { noise(0, 0.09, 0.5, "bandpass", 1400, { q: 0.7 }); osc("sine", 140, 0, 0.12, 0.5, { to: 60 }); };
  S.whoosh = () => noise(0, 0.35, 0.18, "bandpass", 300, { to: 2400, a: 0.12, q: 0.8 });
  S.sting = () => {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc("triangle", f, i * 0.07, 0.5, 0.2, { a: 0.01 }));
    osc("sine", 1568, 0.32, 0.9, 0.08); noise(0.3, 0.5, 0.05, "highpass", 6000);
  };
  S.blip = (pitch = 1) => osc("square", F.rand(170, 250) * pitch, 0, 0.05, 0.05, { lp: 1400, a: 0.004 });
  S.strike = () => { osc("sine", 90, 0, 0.45, 1, { to: 34 }); noise(0, 0.15, 0.4, "lowpass", 400); osc("sawtooth", 98, 0, 0.35, 0.12, { to: 70, lp: 300 }); };
  S.drum = () => { osc("sine", 160, 0, 0.4, 1, { to: 42 }); noise(0, 0.18, 0.45, "bandpass", 1800, { q: 0.5 }); };
  S.stab = () => {
    [[110, 0], [164.8, 7], [220, -6], [277.2, 4], [330, -5]].forEach(([f, d]) => osc("sawtooth", f, 0, 0.9, 0.22, { detune: d, a: 0.012, lp: 1800 }));
    osc("square", 55, 0, 0.9, 0.3, { lp: 400 }); noise(0, 0.5, 0.18, "lowpass", 3200, { to: 400 });
  };
  S.hum = () => osc("sine", 55, 0, 0.8, 0.2);

  /* Tension bed: detuned drone + slow pulse. level 0..1. */
  S.bed = (on) => {
    if (!ctx) return;
    if (!on) { if (bed) { bed.g.gain.setTargetAtTime(0, ctx.currentTime, 0.6); const b = bed; bed = null; setTimeout(() => b.stop(), 2500); } clearInterval(beatTimer); return; }
    if (bed) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    g.gain.value = 0; g.gain.setTargetAtTime(0.07, ctx.currentTime, 1.2); lp.type = "lowpass"; lp.frequency.value = 220; lp.Q.value = 3;
    const os = [[55, "sawtooth", 0], [55, "sawtooth", 9], [82.4, "sine", 0], [110.3, "triangle", -7]].map(([f, t, d]) => { const o = ctx.createOscillator(); o.type = t; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(); return o; });
    lfo.frequency.value = 0.35; lg.gain.value = 0.03; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    lp.connect(g); g.connect(master); bed = { g, lp, stop: () => { os.forEach((o) => o.stop()); lfo.stop(); } };
    S.tension(level);
  };
  S.tension = (v) => {
    level = v; if (!ctx) return;
    if (bed) bed.lp.frequency.setTargetAtTime(200 + v * 700, ctx.currentTime, 0.8);
    clearInterval(beatTimer);
    beatTimer = setInterval(() => { if (!S.on() || !bed) return; osc("sine", 62, 0, 0.22, 0.18 + level * 0.2, { to: 38 }); osc("sine", 62, 0.2, 0.2, 0.09 + level * 0.12, { to: 36 }); }, 1700 - v * 950);
  };

  /* Recorded voice clips (Kokoro mp3), played through WebAudio. HTMLAudio outside a gesture is blocked on iOS, a decoded
     buffer on the unlocked context is not. NOTE: the iPhone's silent (ring/mute) switch mutes WebAudio too; nothing in code
     can override it, so "Sound on" with the switch down is still silent. Returns { dur, played }; dur is seconds. */
  const DUR = { "intro.1": 8.375, "dex.where": 3.45, "proof.meter": 5.0 };
  const raw = {}, bufs = {}; let cur, decoding = false;
  Object.keys(DUR).forEach((n) => { raw[n] = fetch(`audio/${n}.mp3`).then((r) => r.arrayBuffer()).catch(() => null); }); /* bytes only; decoding waits for the unlock */
  const decode = (data) => new Promise((res, rej) => { const p = ctx.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); }); /* callback form for old Safari */
  S.loadVoices = () => {
    if (decoding || !ctx) return; decoding = true;
    Object.keys(DUR).forEach((n) => raw[n].then((d) => d && decode(d)).then((b) => { if (b) bufs[n] = b; }).catch(() => {}));
  };
  /* iOS only lets audio start from a real touchend or click: make/resume the context there, then decode the clips. */
  S.unlock = () => {
    if (!F.snd) return;
    if (!ctx) S.enable(); else if (ctx.state !== "running") ctx.resume();
    if (ctx && !S.primed) { S.primed = true; const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); }
    S.loadVoices();
  };
  ["touchend", "click"].forEach((n) => addEventListener(n, S.unlock, { capture: true, passive: true }));
  S.voice = (name) => {
    S.stopVoice();
    const b = bufs[name]; if (!S.on() || !b) return { dur: DUR[name], played: false };
    cur = ctx.createBufferSource(); cur.buffer = b; cur.connect(master); cur.start();
    return { dur: b.duration, played: true };
  };
  S.stopVoice = () => { if (cur) { try { cur.stop(); } catch (e) { /* already ended */ } cur = null; } };
})();
