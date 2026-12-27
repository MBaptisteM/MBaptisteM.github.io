// Abstract space: rotating dot sphere on canvas
window.SPACE = (() => {
  "use strict";

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  // Even spread of points (Fibonacci), wavy bands for surface
  const POINTS = Array.from({ length: 2600 }, (_, i) => {
    const y = 1 - (i / 2599) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    return [x, y, z, Math.sin(y * 9 + Math.sin(x * 3) * 2 + z * 2) > 0 ? 1 : .28];
  });

  // place(w, h) gives center and radius, draws only when on screen
  function globe(place, color, ring = true) {
    const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
    let w = 0, h = 0, raf = 0, seen = false, spin = 0;
    const now = rgb(color);
    let goal = rgb(color);

    // Dot on orbit ring, hidden when behind sphere
    function orbit(cx, cy, R, t, front) {
      const tilt = -.38;
      for (let i = 0; i < 260; i++) {
        const a = i / 260 * 6.2832, x = Math.cos(a) * R * 1.45, y = Math.sin(a) * R * .36;
        if ((Math.sin(a) > 0) !== front) continue;
        ctx.globalAlpha = front ? .7 : .22;
        ctx.fillRect(cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), 1.2, 1.2);
      }
      const a = t * .00035;
      if ((Math.sin(a) > 0) !== front) return;
      const x = Math.cos(a) * R * 1.45, y = Math.sin(a) * R * .36;
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), 5, 0, 6.2832); ctx.fill();
    }

    function draw(t) {
      const [cx, cy, R] = place(w, h), turn = (still ? 0 : t * .00008) + spin;
      const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(.42), st = Math.sin(.42);
      for (let k = 0; k < 3; k++) now[k] += (goal[k] - now[k]) * (still ? 1 : .05);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#e9ecf5";
      if (ring) orbit(cx, cy, R, t, false);
      ctx.fillStyle = `rgb(${now.map(Math.round)})`;
      for (const [x, y, z, land] of POINTS) {
        const X = x * c + z * s, Z = z * c - x * s;
        const Y = y * ct - Z * st, depth = y * st + Z * ct;
        if (depth < -.05) continue;
        const light = Math.max(0, depth * .65 - X * .45 - Y * .35);
        ctx.globalAlpha = Math.min(1, (.34 + light) * land + .1);
        const d = Math.max(1, R * .0105 * (.6 + depth * .7));
        ctx.fillRect(cx + X * R, cy + Y * R, d, d);
      }
      ctx.fillStyle = "#e9ecf5";
      if (ring) orbit(cx, cy, R, t, true);
      ctx.globalAlpha = 1;
    }

    function loop(t) {
      draw(t);
      raf = seen && !still ? requestAnimationFrame(loop) : 0;
    }
    const wake = () => { if (!raf && w) raf = requestAnimationFrame(loop); };

    new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wake();
    }).observe(cv);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(cv);

    cv.className = "globe";
    cv.setAttribute("aria-hidden", "true");
    return {
      el: cv,
      tint(hex) { goal = rgb(hex); wake(); },
      spin(v) { spin = v; wake(); }
    };
  }

  // Journey planet: abstract buildings stand on the surface, the camera travels from one to the next
  const RAD = Math.PI / 180;
  // Blocks per place: [east, north, width, depth, height, roof]
  const SHAPES = {
    epita: [[-.05, 0, .07, .07, .22], [.05, .01, .11, .07, .12]],
    vinci: [[-.07, 0, .05, .05, .17], [0, .02, .06, .06, .28], [.07, -.01, .05, .05, .21]],
    shibaura: [[0, 0, .1, .1, .14], [0, 0, .07, .07, .25], [0, 0, .03, .03, .36]],
    cabrini: [[0, 0, .18, .08, .09, .06], [-.11, 0, .05, .09, .14, .04]]
  };
  const vec = (lon, lat) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), -Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
  const mix = (a, b, k) => {
    const v = a.map((n, i) => n + (b[i] - n) * k), l = Math.hypot(...v) || 1;
    return v.map((n) => n / l);
  };

  function voyage(place, stops) {
    const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
    let w = 0, h = 0, raf = 0, seen = false, goal = 0, at = 0;

    function draw() {
      at += (goal - at) * (still ? 1 : .07);
      const i = Math.min(Math.floor(at), stops.length - 2), f = at - i, k = f * f * (3 - 2 * f);
      const a = stops[i], b = stops[i + 1];
      const lon = a.spot[0] + (b.spot[0] - a.spot[0]) * k, lat = a.spot[1] + (b.spot[1] - a.spot[1]) * k;
      const [cx, cy, R0] = place(w, h), R = R0 * (1 - .14 * Math.sin(Math.PI * f));
      const tilt = (43 - lat) * RAD, c = Math.cos(-lon * RAD), s = Math.sin(-lon * RAD), ct = Math.cos(tilt), st = Math.sin(tilt);
      const view = ([x, y, z]) => {
        const X = x * c + z * s, Z = z * c - x * s;
        return [X, y * ct - Z * st, y * st + Z * ct];
      };
      const xy = (p, r = 1) => [cx + p[0] * R * r, cy + p[1] * R * r];
      const col = rgb((k < .5 ? a : b).color);
      ctx.clearRect(0, 0, w, h);

      const halo = ctx.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.25);
      halo.addColorStop(0, `rgba(${col},.2)`); halo.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = `rgb(${col})`;
      for (const [x, y, z, land] of POINTS) {
        const p = view([x, y, z]);
        if (p[2] < 0) continue;
        ctx.globalAlpha = Math.min(1, (.2 + p[2] * .35) * land + .08);
        const d = Math.max(1, R * .007);
        ctx.fillRect(...xy(p), d, d);
      }

      // Dotted route between stops, lit up to where you are
      for (let n = 0; n < stops.length - 1; n++) {
        const from = vec(...stops[n].spot), to = vec(...stops[n + 1].spot);
        for (let q = 0; q <= 46; q++) {
          const p = view(mix(from, to, q / 46));
          if (p[2] < 0) continue;
          ctx.fillStyle = "#f3f4f7";
          ctx.globalAlpha = n + q / 46 <= at ? .85 : .25;
          ctx.beginPath(); ctx.arc(...xy(p, 1.008), 1.6, 0, 6.2832); ctx.fill();
        }
      }

      // Buildings, far ones first
      stops.map((st_, n) => ({ st_, n, depth: view(vec(...st_.spot))[2] })).filter((o) => o.depth > .05).sort((p, q) => p.depth - q.depth).forEach(({ st_, n, depth }) => {
        const [slon, slat] = st_.spot, up = vec(slon, slat);
        const east = [Math.cos(slon * RAD), 0, -Math.sin(slon * RAD)];
        const north = [-Math.sin(slat * RAD) * Math.sin(slon * RAD), -Math.cos(slat * RAD), -Math.sin(slat * RAD) * Math.cos(slon * RAD)];
        const near = Math.max(0, 1 - Math.abs(at - n)), tone = rgb(st_.color);
        const P = (e, no, ht) => xy(view(up.map((v, j) => v * (1 + ht) + east[j] * e + north[j] * no)));
        const face = (pts, alpha) => {
          ctx.beginPath(); pts.forEach((p, j) => ctx[j ? "lineTo" : "moveTo"](...p)); ctx.closePath();
          ctx.globalAlpha = alpha; ctx.fillStyle = `rgb(${tone})`; ctx.fill();
          ctx.globalAlpha = Math.min(1, alpha + .25); ctx.strokeStyle = "#e9ecf5"; ctx.lineWidth = .8; ctx.stroke();
        };
        const fade = Math.min(1, depth * 2) * (.3 + .45 * near);
        // Ground ring
        face(Array.from({ length: 28 }, (_, j) => P(Math.cos(j / 4.456) * .17, Math.sin(j / 4.456) * .17, .004)), fade * .25);
        for (const [e, no, bw, bd, bh, roof] of SHAPES[st_.id] || SHAPES.epita) {
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [e + x * bw / 2, no + y * bd / 2]);
          const low = corners.map((q) => P(...q, 0)), top = corners.map((q) => P(...q, bh * (.8 + .2 * near)));
          [2, 1, 3, 0].forEach((j) => face([low[j], low[(j + 1) % 4], top[(j + 1) % 4], top[j]], fade * (j ? .55 : .85)));
          face(top, fade);
          if (roof) {
            const peak = [P(e - bw / 2, no, bh + roof), P(e + bw / 2, no, bh + roof)];
            face([top[0], top[1], peak[1], peak[0]], fade);
          }
        }
        const [tx, ty] = P(0, 0, .47);
        ctx.globalAlpha = Math.min(1, depth * 2) * (.45 + .55 * near);
        ctx.fillStyle = "#f3f4f7"; ctx.font = `600 ${13 + 3 * near}px Geist, sans-serif`; ctx.textAlign = "center";
        ctx.fillText(st_.short, tx, ty);
      });
      ctx.globalAlpha = 1;
    }

    function loop() {
      draw();
      raf = seen && !still && Math.abs(goal - at) > .001 ? requestAnimationFrame(loop) : 0;
    }
    const wake = () => { if (!raf && w) raf = requestAnimationFrame(loop); };
    new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wake();
    }).observe(cv);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(cv);
    cv.className = "globe";
    cv.setAttribute("aria-hidden", "true");
    return { el: cv, travel(v) { goal = v; wake(); } };
  }

  return { globe, voyage };
})();
