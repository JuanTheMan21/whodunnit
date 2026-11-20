/* Boot: fonts, gate ("Best with sound"), HUD buttons, scene flow, debug hook. */
(function () {
  const $ = F.$;
  F.reset = () => {
    F.tray.got = {}; if (F.tray.root) { F.tray.root.destroy({ children: true }); F.tray.root = null; } F.tray.slots = [];
    F.sfx.bed(false); F.state = F.freshState(); F.boardFrom = null;
  };
  const syncSound = () => { const b = $("#snd"); b.setAttribute("aria-pressed", F.snd); b.textContent = F.snd ? "Sound on" : "Sound off"; };

  const start = (withSound) => {
    if (withSound) F.sfx.enable();
    syncSound(); $("#gate").classList.add("gone"); setTimeout(() => ($("#gate").hidden = true), 450);
    F.go("intro", true);
  };

  window.addEventListener("error", (e) => { (window.__errors = window.__errors || []).push(e.message); });
  window.addEventListener("unhandledrejection", (e) => { (window.__errors = window.__errors || []).push("unhandledrejection: " + (e.reason && e.reason.message || e.reason)); });

  const enable = () => document.querySelectorAll(".gate-btns .btn").forEach((b) => (b.disabled = false));
  const ready = async () => {
    const fonts = ['900 100px "Londrina Solid"', '800 20px "Archivo"', '700 20px "Courier Prime"', '400 20px "Londrina Solid"'];
    try { await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* fall back to system fonts */ }
    F.makeTextures(); F.boot(); F.fx.init();
    $("#loading").classList.add("done");
    $("#go-sound").onclick = () => start(true);
    $("#go-silent").onclick = () => start(false);
    $("#board").onclick = () => { F.boardFrom = "talk"; F.go("board"); };
    $("#back").onclick = () => F.go("talk");
    $("#snd").onclick = () => { if (F.snd) F.sfx.disable(); else F.sfx.enable(); syncSound(); };
    window.__spike = {
      get scene() { return F.current && F.current.name; },
      get dbg() { return F.current && F.current.dbg && F.current.dbg(); },
      go: (n) => F.go(n, true), skipIntro: () => F.scenes.intro.leave(),
      fps: () => F.app.ticker.FPS, particles: () => F.fx.count(),
      errors: () => window.__errors || [],
      seek: (t) => { const tl = F.scenes.intro.tl; if (tl) { tl.pause(); tl.time(t); } },
      ready: true,
    };
  };
  document.querySelectorAll(".gate-btns .btn").forEach((b) => (b.disabled = true));
  ready().then(enable).catch((e) => { console.error(e); enable(); });
})();
