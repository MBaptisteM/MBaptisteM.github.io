// Stacked cards between projects. The browser itself holds the outgoing project still (position: sticky,
// see css/transitions.css), so it cannot jitter; this only shrinks and darkens it under the incoming one.
(() => {
  "use strict";

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  let raf = 0;

  function paint() {
    raf = 0;
    if (root.classList.contains("on-journey") || root.classList.contains("ar-lock")) return;
    const vh = innerHeight, worlds = [...document.querySelectorAll("#view-projects .world")];
    const tops = worlds.map((w) => w.getBoundingClientRect().top); // read everything first, then write
    worlds.forEach((w, i) => {
      const k = i + 1 < worlds.length && !reduce ? Math.min(1, Math.max(0, 1 - tops[i + 1] / vh)) : 0;
      const key = k.toFixed(3), stage = w.querySelector(":scope > .stage");
      w.querySelector(":scope > .stage").classList.toggle("fx-card", i > 0 && tops[i] > 1 && tops[i] < vh);
      if (w.dataset.k === key) return;
      w.dataset.k = key;
      const moving = k > 0 && k < 1;
      stage.style.transform = moving ? `scale(${(1 - k * .1).toFixed(4)})` : "";
      stage.querySelector(":scope > .fx-shade").style.opacity = moving ? (k * .6).toFixed(3) : 0;
    });
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };

  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  kick();
})();
