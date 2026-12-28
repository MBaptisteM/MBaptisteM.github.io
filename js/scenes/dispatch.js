// Scene "dispatch": a crisis-zone delivery map. Scrolling goes from one drone delivering in arrival order
// to three drones on optimized tours. Distances are computed from the drawn routes (an illustration, not
// the project's real results).
// Optional project fields: finale
(() => {
  "use strict";

  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Virtual map space: 1000 x 600, scaled to the screen at draw time
  const VW = 1000, VH = 600, DEPOT = { x: 110, y: 300 }, N = 10, K = 3;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const len = (path) => path.reduce((s, q, i) => (i ? s + dist(path[i - 1], q) : 0), 0);

  function genPoints(seed) {
    const r = rng(seed), pts = [];
    while (pts.length < N) {
      const q = { x: 230 + r() * 530, y: 100 + r() * 400 };
      if (dist(q, DEPOT) > 150 && pts.every((o) => dist(o, q) > 95)) pts.push({ ...q, id: pts.length });
    }
    return pts;
  }

  // Nearest neighbour then 2-opt, depot fixed at both ends
  function tour(pts) {
    const left = pts.slice(), path = [DEPOT];
    while (left.length) {
      const last = path[path.length - 1];
      left.sort((a, b) => dist(a, last) - dist(b, last));
      path.push(left.shift());
    }
    path.push(DEPOT);
    for (let improved = true; improved;) {
      improved = false;
      for (let i = 1; i < path.length - 2; i++) {
        for (let j = i + 1; j < path.length - 1; j++) {
          const d = dist(path[i - 1], path[j]) + dist(path[i], path[j + 1]) - dist(path[i - 1], path[i]) - dist(path[j], path[j + 1]);
          if (d < -1e-6) { path.splice(i, j - i + 1, ...path.slice(i, j + 1).reverse()); improved = true; }
        }
      }
    }
    return path;
  }

  function plan() {
    let best = null;
    for (let seed = 1; seed < 80; seed++) {
      const pts = genPoints(seed);
      const naive = [DEPOT, ...pts, DEPOT];
      const byAngle = pts.slice().sort((a, b) => Math.atan2(a.y - DEPOT.y, a.x - DEPOT.x) - Math.atan2(b.y - DEPOT.y, b.x - DEPOT.x));
      const groups = Array.from({ length: K }, (_, g) => byAngle.filter((_, i) => i % K === g)).map(() => []);
      const size = Math.ceil(N / K);
      byAngle.forEach((q, i) => groups[Math.min(K - 1, Math.floor(i / size))].push(q));
      const tours = groups.map(tour);
      const ratio = tours.reduce((s, t) => s + len(t), 0) / len(naive);
      if (!best || ratio < best.ratio) best = { pts, naive, tours, ratio };
      if (ratio < .6) break;
    }
    return best;
  }

  // A route with cumulative lengths so it can be drawn up to a fraction
  const mk = (path) => {
    const cum = [0];
    path.forEach((q, i) => i && cum.push(cum[i - 1] + dist(path[i - 1], q)));
    return { path, cum, total: cum[cum.length - 1] };
  };
  function at(route, f) {
    const d = f * route.total;
    let i = 1;
    while (i < route.cum.length - 1 && route.cum[i] < d) i++;
    const k = (d - route.cum[i - 1]) / Math.max(1e-6, route.cum[i] - route.cum[i - 1]);
    const a = route.path[i - 1], b = route.path[i];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, seg: i, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  const COLORS = ["#c4a1ff", "#7dffb0", "#ffd166"];
  const PRIO = ["#ff5a5a", "#ffb020", "#c4a1ff"];

  const dispatch = (c) => {
    const { h, p, tr, clamp, lerp, ease, win } = c;
    const fr = c.lang === "fr";
    const L = (a, b) => (fr ? a : b);
    const P = plan();
    const naive = mk(P.naive), tours = P.tours.map(mk);
    const saved = Math.round((1 - P.ratio) * 100);
    // When each point is reached by its optimized drone, as a fraction of that tour
    const reach = P.pts.map((q) => {
      const ti = tours.findIndex((t) => t.path.includes(q));
      return { ti, f: tours[ti].cum[tours[ti].path.indexOf(q)] / tours[ti].total };
    });
    const events = [
      [.02, L("> zone sinistrée détectée", "> crisis zone detected")], [.06, L("> routes coupées", "> roads cut")],
      [.1, L("> commandes reçues", "> orders received")], [.22, L(`> ${N} livraisons à planifier`, `> ${N} deliveries to plan`)],
      [.33, L("> 1 drone, ordre d'arrivée", "> 1 drone, arrival order")], [.46, L("> trajet long, livraison lente", "> long route, slow delivery")],
      [.53, L("> optimisation des trajets", "> optimizing routes")], [.62, L(`> ${K} drones, tournées courtes`, `> ${K} drones, short tours`)],
      [.74, L("> toutes les livraisons planifiées", "> all deliveries planned")], [.86, `> ${tr(p.finale || p.kind)}`]
    ];
    const phases = [L("ZONE", "ZONE"), L("COMMANDES", "ORDERS"), L("NAÏF", "NAIVE"), L("OPTIMISÉ", "OPTIMIZED")];

    const cv = h("canvas", { class: "hd-cv" });
    const g = cv.getContext("2d");
    const log = h("pre", { class: "hd-log-text" });
    const phaseEls = phases.map((n) => h("li", {}, h("i"), n));
    const title = h("div", { class: "hd-title" },
      h("p", { class: "hd-tag" }, `MISSION ${p.id.toUpperCase()}`),
      h("h3", {}, tr(p.title)), h("p", { class: "hd-kind" }, tr(p.kind)));
    const brief = h("div", { class: "hd-panel hd-brief" },
      h("p", { class: "hd-tag" }, L("BRIEFING", "BRIEFING")), h("p", {}, tr(p.description)),
      h("ul", {}, p.tags.map((x) => h("li", {}, tr(x)))),
      p.venue ? h("figure", { class: "hd-venue" },
        h("img", { src: p.venue, alt: "Grand Palais" }),
        h("figcaption", {}, L("Réalisé au Grand Palais, Paris", "Built at the Grand Palais, Paris"))) : null,
      p.site ? h("a", { class: "hd-site", href: p.site.url, target: "_blank", rel: "noopener" }, h("span", {}, tr(p.site.label), " ↗")) : null);
    const nBar = h("i"), oBar = h("i"), nVal = h("b", {}, "0"), oVal = h("b", {}, "0"), delta = h("p", { class: "hd-delta" }, " ");
    const metrics = h("div", { class: "hd-panel hd-metrics" },
      h("p", { class: "hd-tag" }, L("DISTANCE TOTALE", "TOTAL DISTANCE")),
      h("div", { class: "hd-row" }, h("span", {}, L("Naïf", "Naive")), h("div", { class: "hd-bar n" }, nBar), nVal),
      h("div", { class: "hd-row" }, h("span", {}, L("Optimisé", "Optimized")), h("div", { class: "hd-bar o" }, oBar), oVal),
      delta, h("small", {}, L("SIMULATION ILLUSTRATIVE", "ILLUSTRATIVE SIMULATION")));
    const logPanel = h("div", { class: "hd-panel hd-log" }, h("p", { class: "hd-tag" }, L("JOURNAL", "LOG")), log);
    const result = h("div", { class: "hd-result" },
      h("p", { class: "hd-tag" }, L("RÉSULTAT", "RESULT")), h("h4", {}, tr(p.finale || p.kind)), h("div", {}, c.actions("hd-btn")));

    const el = h("div", { class: "hd" }, cv, h("i", { class: "hd-c a" }), h("i", { class: "hd-c b" }), h("i", { class: "hd-c c" }), h("i", { class: "hd-c d" }),
      title, brief, metrics, h("ol", { class: "hd-phases" }, phaseEls), result,
      h("div", { class: "scroll-hint hd-hint" }, c.t("scroll"), h("span", {}, "▼")));
    const hint = el.querySelector(".hd-hint");

    let W = 0, H = 0, S = 1, ox = 0, oy = 0, lastLog = -1, lastN = -1, lastO = -1;
    const X = (x) => ox + x * S, Y = (y) => oy + y * S;

    function resize() {
      const dpr = Math.min(matchMedia("(pointer: coarse)").matches ? 1.5 : 2, devicePixelRatio || 1);
      W = el.clientWidth; H = el.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = W < 760;
      (narrow ? brief : el).append(result);
      // phones: stack from the bottom (briefing, then comparison just above it), the map takes what is left
      metrics.style.top = "auto";
      metrics.style.bottom = narrow ? `${H - brief.offsetTop + 8}px` : "";
      if (!narrow) metrics.style.top = "";
      const bx = narrow ? 8 : W * .3, bw = narrow ? W - 16 : W * .66;
      const by = narrow ? Math.min(H * .27, title.offsetTop + title.offsetHeight + 4) : 124;
      const bh = narrow ? Math.max(70, metrics.offsetTop - by - 6) : H - 124 - 90;
      S = Math.min(bw / VW, bh / VH);
      ox = bx + (bw - VW * S) / 2; oy = by + (bh - VH * S) / 2;
    }

    const line = (color, w, alpha = 1) => { g.strokeStyle = color; g.lineWidth = w; g.globalAlpha = alpha; };
    const ZONE = { x: 560, y: 300, rx: 300, ry: 230 };

    function grid(color) {
      g.beginPath();
      for (let x = 0; x <= VW; x += 50) { g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(VH)); }
      for (let y = 0; y <= VH; y += 50) { g.moveTo(X(0), Y(y)); g.lineTo(X(VW), Y(y)); }
      g.strokeStyle = color; g.lineWidth = 1; g.stroke();
    }

    function drawMap(prog, ms) {
      const a = clamp(prog / .05);
      g.globalAlpha = a;
      grid("rgba(196, 161, 255,.12)");
      // Cut roads inside the crisis zone
      g.save();
      g.beginPath(); g.ellipse(X(ZONE.x), Y(ZONE.y), ZONE.rx * S, ZONE.ry * S, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = "rgba(255,70,70,.08)"; g.fillRect(X(0), Y(0), VW * S, VH * S);
      grid("rgba(255,90,90,.3)");
      g.restore();
      const pulse = .5 + .5 * Math.sin(ms / 500);
      g.setLineDash([8, 7]); line("#ff5a5a", 1.5, (.45 + pulse * .4) * a);
      g.beginPath(); g.ellipse(X(ZONE.x), Y(ZONE.y), ZONE.rx * S, ZONE.ry * S, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      g.globalAlpha = a; g.fillStyle = "rgba(255,120,120,.9)"; g.font = "12px 'Share Tech Mono', monospace"; g.textAlign = "center";
      g.fillText(L("ZONE SINISTRÉE", "CRISIS ZONE"), X(ZONE.x), Y(ZONE.y - ZONE.ry) - 8);
      g.globalAlpha = 1;
    }

    function drawRoute(route, f, color, w, dash, alpha) {
      if (f <= 0) return;
      const end = at(route, f);
      g.beginPath(); g.moveTo(X(route.path[0].x), Y(route.path[0].y));
      for (let i = 1; i < end.seg; i++) g.lineTo(X(route.path[i].x), Y(route.path[i].y));
      g.lineTo(X(end.x), Y(end.y));
      g.setLineDash(dash); line(color, w, alpha); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }

    function drone(q, ang, color, alpha = 1) {
      g.save(); g.translate(X(q.x), Y(q.y)); g.rotate(ang); g.globalAlpha = alpha;
      g.fillStyle = color; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, 6); g.lineTo(-3, 0); g.lineTo(-6, -6); g.closePath(); g.fill();
      g.restore(); g.globalAlpha = 1;
    }

    function drawPoints(prog, of) {
      P.pts.forEach((q, i) => {
        const a = clamp((prog - (.1 + i * .014)) / .03);
        if (a <= 0) return;
        const done = of > 0 && of >= reach[i].f;
        const x = X(q.x), y = Y(q.y), r = (7 + (1 - a) * 14);
        g.globalAlpha = a;
        g.fillStyle = "rgba(5,11,20,.85)"; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill();
        line(done ? "#7dffb0" : PRIO[i % 3], 2, a); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
        g.globalAlpha = a; g.fillStyle = done ? "#7dffb0" : PRIO[i % 3];
        if (done) { g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText("✓", x, y + 4); }
        else if (i % 3 === 0) { g.fillRect(x - 1.5, y - 4.5, 3, 9); g.fillRect(x - 4.5, y - 1.5, 9, 3); }
        else { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
        g.globalAlpha = 1;
      });
      // Depot
      const da = clamp((prog - .02) / .04);
      g.globalAlpha = da; line("#fff", 2, da); g.strokeRect(X(DEPOT.x) - 9, Y(DEPOT.y) - 9, 18, 18);
      g.fillStyle = "#fff"; g.font = "12px 'Share Tech Mono', monospace"; g.textAlign = "left";
      g.fillText(L("DÉPÔT", "DEPOT"), X(DEPOT.x) + 14, Y(DEPOT.y) - 12);
      g.globalAlpha = 1;
    }

    function update(prog, ms) {
      g.clearRect(0, 0, W, H);
      const nf = clamp((prog - .32) / .16), of = clamp((prog - .52) / .2);
      drawMap(prog, ms);
      const dim = 1 - .72 * clamp((prog - .5) / .05);
      drawRoute(naive, nf, "#ff7a7a", 2, [7, 6], dim);
      if (nf > 0 && nf < 1) drone(at(naive, nf), at(naive, nf).ang, "#ff7a7a");
      tours.forEach((t, i) => {
        drawRoute(t, of, COLORS[i], 2.5, [], 1);
        if (of <= 0) return;
        const f = of < 1 ? of : (ms / 5000 + i * .33) % 1;
        const q = at(t, Math.max(.001, f));
        drone(q, q.ang, COLORS[i]);
      });
      drawPoints(prog, of);

      const phase = prog < .08 ? 0 : prog < .3 ? 1 : prog < .5 ? 2 : 3;
      phaseEls.forEach((li, i) => { li.classList.toggle("on", i === phase); li.classList.toggle("done", i < phase); });
      const shown = events.filter((e) => e[0] <= prog);
      if (shown.length !== lastLog) { lastLog = shown.length; log.textContent = shown.slice(-6).map((e) => e[1]).join("\n"); }

      // Distance bars: naive is the 100 reference, optimized is the same orders on K tours
      const nv = Math.round(nf * 100), ov = Math.round(of * P.ratio * 100);
      if (nv !== lastN) { lastN = nv; nBar.style.width = `${nv}%`; nVal.textContent = nv; }
      if (ov !== lastO) { lastO = ov; oBar.style.width = `${ov}%`; oVal.textContent = ov; }
      delta.textContent = of > .98 ? `−${saved} %` : " ";

      brief.style.opacity = clamp(prog / .04);
      metrics.style.opacity = clamp((prog - .3) / .06);
      const f = clamp((prog - .74) / .06);
      result.style.opacity = f;
      result.style.transform = `translateY(${((1 - ease(f)) * 24).toFixed(1)}px)`;
      result.style.visibility = f > .01 ? "visible" : "hidden";
      result.style.pointerEvents = f > .6 ? "auto" : "none";
      hint.style.opacity = 1 - clamp(prog / .05);
    }

    return { el, update, resize, play: [[0, 0], [1.5, .25], [3.5, .5], [4.5, .52], [7, .76], [8, .82]] };
  };

  dispatch.span = 100;
  dispatch.tile = (c) => c.h("div", { class: "mini hd-mini" }, c.h("i", { class: "r1" }), c.h("i", { class: "r2" }), c.h("i", { class: "r3" }));

  window.SCENES.dispatch = dispatch;
})();
