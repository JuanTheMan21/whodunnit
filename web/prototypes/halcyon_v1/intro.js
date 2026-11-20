/* The intro: five screens (title, victim, crew, evidence, job). Each is a rendered clip with live text over it.
   A missing clip falls back silently to the CSS backdrop. */
const Intro = (() => {
  const C = CASE, SC = C.scenes, N = 5;
  let i = 0, done = null, active = false;

  const body = [
    () => `<p class="label i-kick">${esc(SC.title[0])}</p><h1 class="cut i-h">${esc(SC.title[1])}</h1><p class="cut i-last">${esc(SC.title[2])}</p>`,
    () => `<p class="i-p">${esc(SC.victim)}</p><div class="map" role="img" aria-label="Station map: ${esc(C.rooms.join(", "))}. Body found in ${esc(C.bodyFound)}.">${
      C.rooms.map((r) => `<div class="rm${r === C.bodyFound ? " body" : ""}">${esc(r)}${r === C.bodyFound ? `<i class="bm">${UI.x}Body found</i>` : ""}</div>`).join("")}</div>`,
    () => `<p class="i-p">${esc(SC.crew)}</p><ul class="crew">${C.ORDER.map((w) => { const s = C.SUS[w];
      return `<li>${disc(w)}<div><b>${esc(s.name)}</b><small>${esc(s.role)}. ${esc(s.why)}</small><small class="mk">Mark: ${esc(s.mark)}</small></div></li>`; }).join("")}</ul>`,
    () => `<p class="i-p">${esc(SC.evidence)}</p><ul class="shelf-i">${Object.keys(C.EV).map((k) => { const e = C.EV[k];
      return `<li>${ICON[k]}<div><b>${esc(e.title)}</b><small>${esc(e.short)}</small></div></li>`; }).join("")}</ul>`,
    () => `<p class="i-p">${esc(SC.job)}</p><div class="rules-c"><h3>${esc(C.rules.head)}</h3><ul>${C.rules.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>`
  ];

  function video(n) {
    const v = document.createElement("video");
    v.className = "bgv";
    v.setAttribute("muted", ""); v.muted = true;
    v.setAttribute("playsinline", ""); v.playsInline = true;
    v.setAttribute("preload", "auto"); v.preload = "auto";
    v.setAttribute("aria-hidden", "true");
    v.poster = `intro/screen${n}.jpg`;
    v.addEventListener("error", () => { v.classList.add("gone"); if (v.parentNode && v.parentNode.parentNode) v.parentNode.parentNode.classList.add("nofr"); });
    v.src = `intro/screen${n}.mp4`;
    if (motion()) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    return v;
  }

  function show() {
    const n = i + 1, host = $("#scenes");
    if (window.gsap) gsap.killTweensOf(".in-body > *");
    host.innerHTML = "";
    const sc = document.createElement("section");
    sc.className = "sc";
    sc.setAttribute("aria-label", `Intro ${n} of ${N}`);
    sc.style.setProperty("--poster", `url(intro/screen${n}.jpg)`);
    sc.innerHTML = '<div class="bd"></div><div class="frame"></div>';
    sc.querySelector(".frame").appendChild(video(n));
    sc.insertAdjacentHTML("beforeend", `<div class="in-body">${body[i]()}</div>`);
    host.appendChild(sc);
    $("#ticks").style.setProperty("--p", `${(n / N) * 100}%`);
    $("#ticks").setAttribute("aria-label", `Intro ${n} of ${N}`);
    $("#next").textContent = n === N ? "Start" : "Next";
    $("#sndTop").innerHTML = sndBtn();
    Voice.play("intro." + n);
    if (gfx()) {
      gsap.from(".in-body > *", { y: 16, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power3.out", clearProps: "all" });
      if (i === 1) gsap.from(".bm", { y: -36, scale: 1.8, opacity: 0, duration: 0.7, delay: 0.5, ease: "bounce.out", clearProps: "all" });
    }
    sc.scrollTop = 0;
  }

  function end() {
    if (!active) return;
    active = false;
    Voice.stop(); Voice.cur = null;
    if (window.gsap) gsap.killTweensOf(".in-body > *");
    $("#scenes").innerHTML = "";
    $("#stage").hidden = true;
    if (done) done();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("#stage [data-act]");
    if (!b || !active) return;
    if (b.dataset.act === "skip") end();
    else if (b.dataset.act === "next") { if (i >= N - 1) end(); else { i++; show(); } }
  });

  return { start(cb) { done = cb; i = 0; active = true; $("#stage").hidden = false; show(); $("#next").focus({ preventScroll: true }); }, skip: end };
})();
