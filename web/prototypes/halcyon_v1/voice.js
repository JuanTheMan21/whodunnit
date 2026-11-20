/* Voice + ambient hum. Off by default. The sound toggle is the user gesture that unlocks audio.
   Clips: voices/clips/<key>.mp3. A missing clip fails silently. Text is always shown regardless. */
(function () {
  const Hum = {
    ctx: null, master: null,
    init() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { this.ctx = new AC(); } catch (e) { return false; }
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
      const hum = c.createGain(); hum.gain.value = 0.045; hum.connect(this.master);
      [[55, "sine", 1], [82.4, "triangle", 0.45], [110.3, "sine", 0.2]].forEach(([f, t, g]) => {
        const o = c.createOscillator(), gg = c.createGain();
        o.type = t; o.frequency.value = f; gg.gain.value = g; o.connect(gg).connect(hum); o.start();
      });
      const lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = 0.13; lg.gain.value = 0.015; lfo.connect(lg).connect(hum.gain); lfo.start();
      return true;
    },
    set(on) {
      if (!this.ctx && !(on && this.init())) return;
      const c = this.ctx;
      if (on && c.resume) c.resume();
      this.master.gain.setTargetAtTime(on ? 0.9 : 0, c.currentTime, 0.08);
      if (!on) setTimeout(() => { if (!window.Voice.enabled && c.suspend) c.suspend(); }, 700);
    }
  };

  const V = {
    enabled: false, cur: null, audio: null,
    toggle() {
      this.enabled = !this.enabled;
      try { Hum.set(this.enabled); } catch (e) { /* audio unavailable: text still works */ }
      if (this.enabled && this.cur) this.play(this.cur); else this.stop();
      document.dispatchEvent(new Event("voice"));
      return this.enabled;
    },
    play(key) {
      this.cur = key;
      this.stop();
      if (!this.enabled) return;
      if (!this.audio) {
        const a = this.audio = new Audio();
        a.preload = "auto";
        a.addEventListener("playing", () => console.info("[voice] " + this.cur));
        a.addEventListener("error", () => { /* missing clip: ignore */ });
      }
      this.audio.src = "voices/clips/" + key + ".mp3";
      try {
        const p = this.audio.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* ignore */ }
    },
    stop() {
      if (this.audio) { try { this.audio.pause(); } catch (e) { /* ignore */ } }
    }
  };
  window.Voice = V;
})();
