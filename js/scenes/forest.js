// Scene "forest": the Vindicta path, from green woods to the dark tower
// Sprites come from the game, sheets replace videos (iPhone friendly)
(() => {
  "use strict";

  const DIR = "assets/img/vindicta/";
  const ATLAS = {"rowH":604,"rects":[[0,0,98,300],[100,0,145,300],[247,0,191,300],[440,0,177,300],[619,0,130,300],[751,0,162,300],[915,0,145,300],[1062,0,191,300],[0,302,177,300],[179,302,130,300],[311,302,187,110],[500,302,165,130],[667,302,152,130],[821,302,149,100],[972,302,125,120],[1099,302,116,110],[1217,302,114,120]]};
  // atlas order: 0-9 trees, 10-12 bushes, 13-14 rocks, 15-16 grass
  const TREES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const BUSHES = [10, 11, 12], ROCKS = [13, 14], GRASS = [15, 16];
  const RUN = { cols: 5, rows: 4, n: 19, ms: 633 };
  const IDLE = { cols: 6, rows: 4, n: 24, ms: 1967 };
  const GOBLINS = [["goblin-green", .5], ["goblin-green", .66], ["goblin-red", .8]];

  // color stops along the trip: [progress, rgb]
  const GRASS_C = [[.3, [116, 187, 72]], [.52, [146, 146, 64]], [.72, [134, 100, 62]], [1, [86, 62, 44]]];
  const PATH_C = [[.3, [235, 176, 136]], [.55, [218, 162, 112]], [.75, [180, 134, 94]], [1, [128, 96, 72]]];
  const SKY_TOP = [[.25, [143, 208, 232]], [.6, [136, 150, 160]], [.9, [46, 38, 52]]];
  const SKY_LOW = [[.25, [223, 241, 214]], [.6, [205, 180, 130]], [.9, [122, 82, 66]]];

  // interpolated color at progress s
  function mix(stops, s) {
    let i = 0;
    while (i < stops.length - 2 && s > stops[i + 1][0]) i++;
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    const k = Math.min(1, Math.max(0, (s - a) / (b - a)));
    return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(",")})`;
  }

  // seeded random, same forest on each visit
  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  };

  const forest = (c) => {
    const { h, p, tr, t, clamp, win, ease, reduce } = c;

    const cv = h("canvas", { class: "vf-bg", "aria-hidden": "true" });
    const g = cv.getContext("2d");
    const cards = p.images.map((src) => h("figure", { class: "vf-card" }, h("img", { src, alt: "", onload: (e) => e.target.classList.toggle("tall", e.target.naturalHeight > e.target.naturalWidth) })));
    // extra panels, wide screens only
    const L = (fr, en) => (c.lang === "fr" ? fr : en);
    const more = (title, ...names) => h("figure", { class: `vf-card vf-more${names.length > 1 ? " trio" : ""}` },
      h("div", {}, names.map((n) => h("img", { src: `${DIR}${n}.webp`, alt: "" }))), h("figcaption", {}, title));
    const extras = [
      more(L("Le village", "The village"), "room-village"),
      more(L("Les gobelins", "The goblins"), "face-green", "face-red", "face-blue"),
      more(L("La grande salle", "The great hall"), "room-fancy")
    ];
    const gobs = GOBLINS.map(([name]) => h("i", { class: `vf-gob ${name}`, "aria-hidden": "true" }));
    const runEl = h("i", { class: "vf-sprite run" }), idleEl = h("i", { class: "vf-sprite idle" });
    const hero = h("div", { class: "vf-hero", "aria-hidden": "true" }, idleEl, runEl);
    const fairy = h("img", { class: "vf-fairy", src: p.cast?.fairy, alt: "" });

    const board = h("div", { class: "vf-board" },
      h("h3", {}, h("img", { src: `${DIR}logo.webp`, alt: tr(p.title) })),
      h("p", {}, tr(p.description)),
      h("div", {}, c.actions("vf-link")));
    board.querySelectorAll("a[target]").forEach((a) => { a.textContent = L("Voir le code sur GitHub", "View the code on GitHub"); });

    // the set of captures is written twice so the carousel loops without a gap
    const slides = () => [...p.images, `${DIR}room-village.webp`, `${DIR}room-fancy.webp`].map((src) => h("img", { src, alt: "" }));
    const reel = h("div", { class: "vf-reel" }, slides(), slides());
    const el = h("div", { class: "vf" }, cv, gobs, reel, hero, fairy, board);
    let drag = 0, pos = 0, way = 1; // pos: 0 (start) to 1 (tower), way: walking direction

    const atlas = new Image(), tower = new Image();
    let W = 0, H = 0, D = 1, TX = 0, TW = 0, layers = [];
    let q = null, lastMs = 0, lastMove = -1e4, dir = 1, drawn = -1;

    // place all sprites for the current screen size
    function build() {
      const r = rng(11);
      const phone = W < 700;
      D = Math.max(W * 4, H * 4.5);
      TX = W * (phone ? .6 : .68);
      TW = Math.min(W * (phone ? .7 : .36), H * .52);
      // par: parallax speed, y: base line, sz: height (ratios of H)
      const row = (par, set, gap, y, dy, sz, dsz, alpha = 1, clear = false) => {
        const items = [];
        for (let x = -H * .1; x < D * par + W + H * .2; x += H * gap * (.6 + r() * .8)) {
          const id = set[Math.floor(r() * set.length)], jit = (r() - .5) * .14;
          const base = H * (y + r() * dy), hgt = H * (sz + r() * dsz);
          // keep tower visible at the end
          if (clear && Math.abs(x - D * par - TX) < TW * .62) continue;
          const s = (x - W / 2) / (D * par) + jit;
          items.push({ id, x, y: base, h: hgt, tone: s < .36 ? 0 : s < .64 ? 1 : 2 });
        }
        return { par, alpha, items };
      };
      layers = [
        row(.25, TREES, .055, .585, .01, .16, .1, .55),
        row(.45, TREES, .14, .63, .02, .26, .12, .85, true),
        row(.7, TREES, .34, .68, .025, .36, .16, 1, true),
        row(1, BUSHES, .75, .735, .02, .045, .04, 1, true),
        row(1, GRASS, .6, .92, .09, .035, .05)
      ];
    }

    // one sprite, foot centered on (x, y)
    function stamp(it, sx) {
      const [ax, ay, aw, ah] = ATLAS.rects[it.id], w = aw * it.h / ah;
      if (sx + w / 2 < 0 || sx - w / 2 > W) return;
      g.drawImage(atlas, ax, ay + it.tone * ATLAS.rowH, aw, ah, sx - w / 2, it.y - it.h, w, it.h);
    }

    // ground color follows world position, not time
    function band(stops, cam) {
      const gr = g.createLinearGradient(0, 0, W, 0);
      for (let i = 0; i <= 4; i++) gr.addColorStop(i / 4, mix(stops, (cam + W * (i / 4 - .5)) / D));
      return gr;
    }

    // redraw background for camera position
    function draw(cam) {
      const s = cam / D;
      const sky = g.createLinearGradient(0, 0, 0, H * .6);
      sky.addColorStop(0, mix(SKY_TOP, s));
      sky.addColorStop(1, mix(SKY_LOW, s));
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      const ready = atlas.complete && atlas.naturalWidth;
      const paint = (l) => {
        g.globalAlpha = l.alpha;
        if (ready) l.items.forEach((it) => stamp(it, it.x - cam * l.par));
        g.globalAlpha = 1;
      };
      paint(layers[0]);

      g.fillStyle = band(GRASS_C, cam);
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W + 60; x += 60) g.lineTo(x, H * .575 + Math.sin((x + cam * .25) / 90) * H * .008);
      g.lineTo(W + 60, H);
      g.fill();

      paint(layers[1]);
      paint(layers[2]);

      // tower at the end of the path
      const tx = D + TX - cam, th = TW * tower.naturalHeight / (tower.naturalWidth || 1);
      if (tx - TW / 2 < W && th) {
        // black shaft rises out of screen, so it reads as a tower
        g.fillStyle = "#1f1f1f";
        g.fillRect(tx - TW / 2, 0, TW, H * .755 - th * .9);
        g.drawImage(tower, tx - TW / 2, H * .755 - th, TW, th);
      }

      paint(layers[3]);

      // winding dirt path
      const py = (x) => H * .822 + Math.sin((x + cam) / (H * .22)) * H * .012;
      g.fillStyle = band(PATH_C, cam);
      g.beginPath();
      for (let x = -30; x <= W + 30; x += 30) g.lineTo(x, py(x) - H * .034);
      for (let x = W + 30; x >= -30; x -= 30) g.lineTo(x, py(x * 1.07) + H * .04);
      g.fill();

      paint(layers[4]);
      drawn = cam;
    }

    // canvas size + layout (dpr capped for phones)
    function resize() {
      const w = el.clientWidth, hh = el.clientHeight;
      if (!w || !hh) return;
      const dpr = Math.min(devicePixelRatio || 1, matchMedia("(pointer: coarse)").matches ? 1.25 : 1.5);
      W = w; H = hh;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      el.classList.toggle("wide", W >= 700);
      drawn = -1;
    }

    // load images only when scene gets close
    function on() {
      if (atlas.src) return;
      atlas.onload = tower.onload = () => { if (W) draw((q || 0) * D); };
      atlas.src = `${DIR}atlas.webp`;
      tower.src = `${DIR}tower.webp`;
    }

    // show one frame of a sprite sheet
    function frame(node, sh, i) {
      node.style.backgroundPosition = `${(i % sh.cols) / (sh.cols - 1) * 100}% ${Math.floor(i / sh.cols) / (sh.rows - 1) * 100}%`;
    }

    function update(sec, ms) {
      if (el.clientWidth !== W || el.clientHeight !== H) resize();
      if (!W) return;
      const dt = Math.min(64, Math.max(1, ms - lastMs));
      lastMs = ms;

      // the hero walks back and forth on his own (45 s each way); a sideways swipe moves him and sets his direction
      if (drag) { pos += drag / D; way = Math.sign(drag); drag = 0; }
      else if (ms) pos += way * dt / 45000;
      if (pos >= 1) { pos = 1; way = -1; }
      else if (pos <= 0) { pos = 0; way = 1; }
      const goal = pos;
      const prev = q === null ? goal : q;
      q = q === null || reduce || !ms ? goal : prev + (goal - prev) * (1 - Math.exp(-dt / 130));
      const step = (q - prev) * D;
      if (ms && Math.abs(step) / dt > .03) { lastMove = ms; dir = step > 0 ? 1 : -1; }
      const running = ms && ms - lastMove < 110;
      const cam = q * D;
      if (Math.abs(cam - drawn) > .3) draw(cam);

      const loop = reel.scrollWidth / 2;
      if (loop) reel.style.transform = `translate3d(${(-((cam * .7) % loop)).toFixed(1)}px, 0, 0)`; // same pace as the trees behind

      const phone = W < 700;
      const hh = Math.min(H * (phone ? .27 : .34), 340);
      const near = ease(clamp((q - .86) / .14));
      const hx = W * (phone ? .26 : .3) + near * (TX - TW * (phone ? .2 : .3) - W * (phone ? .26 : .3));
      const bh = hh * 760 / 736, bw = bh * 500 / 760;
      hero.style.height = `${bh}px`;
      hero.style.width = `${bw}px`;
      hero.style.transform = `translate3d(${(hx - bw / 2).toFixed(1)}px, ${(H * .828 - bh * .992).toFixed(1)}px, 0) scaleX(${dir})`;
      hero.classList.toggle("running", !!running);
      const sh = running ? RUN : IDLE;
      frame(running ? runEl : idleEl, sh, Math.floor((ms || 0) / (sh.ms / sh.n)) % sh.n);

      const t0 = ms || 0, fh = hh * .26;
      fairy.style.height = `${fh}px`;
      fairy.style.transform = `translate3d(${(hx - dir * hh * .34 - fh * .45 + Math.sin(t0 / 900) * 8).toFixed(1)}px, ${(H * .828 - hh * .86 + Math.sin(t0 / 620) * 9).toFixed(1)}px, 0)`;

      // goblins idle beside the path
      const gs = H * .2;
      gobs.forEach((gob, i) => {
        const x = GOBLINS[i][1] * D + W * .76 - cam;
        const seen = x > -gs && x < W + gs;
        gob.style.visibility = seen ? "visible" : "hidden";
        if (!seen) return;
        gob.style.width = gob.style.height = `${gs}px`;
        gob.style.transform = `translate3d(${(x - gs / 2).toFixed(1)}px, ${(H * .775 - gs * .75).toFixed(1)}px, 0)`;
        frame(gob, { cols: 4, rows: 3 }, (Math.floor(t0 / 153) + i * 5) % 12);
      });

    }

    const walk = (dx) => { drag += dx; };
    el.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      walk(e.deltaX);
    }, { passive: false });
    // mouse: hold and drag sideways (the wheel keeps scrolling the page up and down)
    let grab = null;
    el.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.target.closest("a")) { grab = e.clientX; el.setPointerCapture(e.pointerId); } });
    el.addEventListener("pointermove", (e) => { if (grab !== null) { walk((grab - e.clientX) * 2); grab = e.clientX; } });
    el.addEventListener("pointerup", () => { grab = null; });
    el.addEventListener("pointercancel", () => { grab = null; });
    let touch = null;
    el.addEventListener("touchstart", (e) => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, side: null } : null; }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (!touch) return;
      const { clientX: x, clientY: y } = e.touches[0];
      // the first clear movement decides: sideways walks, vertical stays the normal scroll
      if (touch.side === null) {
        if (Math.hypot(x - touch.x, y - touch.y) < 8) return;
        touch.side = Math.abs(x - touch.x) > Math.abs(y - touch.y);
      }
      if (!touch.side) return;
      walk((touch.x - x) * 2.2);
      touch.x = x;
    }, { passive: true }); // never makes scrolling wait: CSS "touch-action: pan-y" keeps sideways swipes for the hero

    return { el, update, resize, on, play: [[0, 0], [45, 1]] };
  };

  forest.span = 100;
  forest.tile = (c) => c.h("div", { class: "mini vf-mini" }, c.h("i", { class: "h1" }), c.h("i", { class: "h2" }), c.h("i", { class: "fa" }));

  window.SCENES.forest = forest;
})();
