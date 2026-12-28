// Recentrage doux sur le projet à l'écran, seulement quand le visiteur ne scrolle plus
(() => {
  "use strict";

  const DELAY = 350;      // ms sans scroll avant de recentrer
  const DURATION = 550;   // durée du glissement
  const MIN_SHOWN = .5;   // part minimale de l'écran que le projet doit occuper

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  let timer = 0, raf = 0, touching = false, mouseDown = false;

  const blocked = () => touching || mouseDown || document.fullscreenElement ||
    root.classList.contains("on-journey") || root.classList.contains("ar-lock") ||
    document.body.classList.contains("menu-open") || document.querySelector("dialog[open]");

  // Position de scroll qui centre le projet, ou null s'il n'y a rien à faire
  function goal() {
    const vh = innerHeight;
    // Pied de page visible : on laisse le visiteur libre
    const footer = document.getElementById("footer");
    if (footer.getBoundingClientRect().top < vh - 1) return null;
    for (const el of document.querySelectorAll("#view-projects .world")) {
      const r = el.firstElementChild.getBoundingClientRect(); // its own screen, not the overlap
      if (Math.min(r.bottom, vh) - Math.max(r.top, 0) < vh * MIN_SHOWN) continue;
      if (!el.classList.contains("flow")) return scrollY + r.top;
      // Projet plus haut que l'écran : on le lit librement, on ne corrige que son bord haut
      if (r.top > 0) return scrollY + r.top;
    }
    return null;
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(timer);
  }

  function arm() {
    clearTimeout(timer);
    timer = setTimeout(center, DELAY);
  }

  function center() {
    if (blocked()) return;
    const to = goal();
    if (to == null) return;
    const from = scrollY, dist = Math.min(to, root.scrollHeight - innerHeight) - from;
    if (Math.abs(dist) < 2) return;
    if (reduce) { scrollTo({ top: from + dist, behavior: "instant" }); return; }
    if (matchMedia("(pointer: coarse)").matches) { scrollTo({ top: from + dist, behavior: "smooth" }); return; }
    let t0 = null;
    const step = (ms) => {
      t0 ??= ms;
      const k = Math.min(1, (ms - t0) / DURATION);
      const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      scrollTo({ top: from + dist * e, behavior: "instant" });
      raf = k < 1 ? requestAnimationFrame(step) : 0;
    };
    raf = requestAnimationFrame(step);
  }

  // Le visiteur reprend la main : on s'arrête tout de suite
  const interrupt = () => { stop(); arm(); };

  addEventListener("scroll", () => { if (!raf) arm(); }, { passive: true });
  addEventListener("resize", interrupt);
  addEventListener("wheel", interrupt, { passive: true });
  addEventListener("keydown", interrupt);
  addEventListener("touchstart", () => { touching = true; stop(); }, { passive: true });
  const lift = (e) => { touching = e.touches.length > 0; if (!touching) arm(); };
  addEventListener("touchend", lift, { passive: true });
  addEventListener("touchcancel", lift, { passive: true });
  // Souris maintenue (barre de défilement, glisser dans la forêt)
  addEventListener("mousedown", () => { mouseDown = true; stop(); }, true);
  const release = () => { if (mouseDown) { mouseDown = false; arm(); } };
  addEventListener("mouseup", release, true);
  addEventListener("mousemove", (e) => { if (!e.buttons) release(); }, { passive: true });
  addEventListener("blur", release);
})();
