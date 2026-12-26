/* Boot: fonts, the gate ("Best with sound"), HUD buttons, the first scene, and the debug hook the QA harness waits for. */
(function () {
  const $ = F.$;
  const syncSound = (F.syncSound = () => { const b = $("#snd"); b.setAttribute("aria-pressed", F.snd); b.textContent = "Sound"; });

  const start = (withSound) => {
    if (withSound) F.sfx.enable();
    syncSound(); $("#gate").classList.add("gone"); setTimeout(() => ($("#gate").hidden = true), 450);
    F.newGame(); F.go("intro", true);
  };

  if (F.QA) gsap.ticker.lagSmoothing(0);
  if (/[?&]qa\b/.test(location.search)) gsap.ticker.lagSmoothing(0);
  window.addEventListener("error", (e) => { (window.__errors = window.__errors || []).push(e.message); });
  window.addEventListener("unhandledrejection", (e) => { (window.__errors = window.__errors || []).push("unhandledrejection: " + (e.reason && e.reason.message || e.reason)); });

  const enable = () => document.querySelectorAll(".gate-btns .btn").forEach((b) => (b.disabled = false));
  const ready = async () => {
    /* the page chrome (gate, buttons) takes the case palette: for a case that sets none, these equal the CSS defaults */
    const css = (n, c) => document.documentElement.style.setProperty(n, "#" + c.toString(16).padStart(6, "0")), P = STAGE.pal;
    css("--night", P.night); css("--night-2", P.night2); css("--field", P.field); css("--field-ink", P.fieldInk); css("--ink", P.ink); css("--paper", P.paper); css("--lamp", P.lamp); css("--chilli", P.red);
    $("#gate-title").innerHTML = F.introArt.split(CASE.title, 2).map(F.esc).join("<br>");
    $("#gate-kicker").textContent = `${STAGE.theme.gateKicker} · Case No. ${CASE.id}`; document.title = CASE.title;
    const fonts = ['900 100px "Londrina Solid"', '800 20px "Archivo"', '700 20px "Courier Prime"', '400 20px "Londrina Solid"'];
    try { await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* fall back to system fonts */ }
    F.makeTextures(); F.boot(); F.fx.init(); F.newGame();
    $("#loading").classList.add("done");
    $("#go-sound").onclick = () => start(true);
    $("#go-silent").onclick = () => start(false);
    $("#help").onclick = () => F.help(); $("#file").onclick = () => F.caseFile.open();
    $("#snd").onclick = () => { if (F.snd) F.sfx.disable(); else F.sfx.enable(); syncSound(); };
    if (F.QA) window.__spike = {
      get scene() { return F.current && F.current.name; },
      get dbg() { return F.current && F.current.dbg && F.current.dbg(); },
      go: (n, a) => F.go(n, true, a), skipIntro: () => F.scenes.intro.leave(),
      fps: () => F.app.ticker.FPS, particles: () => F.fx.count(),
      errors: () => window.__errors || [],
      ready: true,
    };
  };
  document.querySelectorAll(".gate-btns .btn").forEach((b) => (b.disabled = true));
  ready().then(enable).catch((e) => { console.error(e); enable(); });
})();
