// Scene "ocr": the word search solver. A window replays what the program does: the input picture, the cleaned
// image, the letters being cut out, each one read by the neural network, then the words it found. Project fields used: grids ([{ id, level }]), shots (folder)
(() => {
  "use strict";

  // timeline of one grid, in ms: clean the picture, cut the letters, read them, show the solved grid
  const CLEAN = 900, CUT = 1800, READ = 3600, SOLVE = 8600, DONE = 9800, NEXT = 13500;

  // The network of the project: 42x49 pixels in, two hidden layers (512 and 128), 26 letters out
  const LAYERS = [[30, 6, "42×49"], [95, 5, "512"], [160, 4, "128"], [225, 3, "26"]];
  const netSvg = () => {
    const ys = (n) => Array.from({ length: n }, (_, i) => 35 + (i - (n - 1) / 2) * 11);
    let out = "";
    LAYERS.forEach(([x, n], l) => {
      const next = LAYERS[l + 1];
      if (next) out += `<g class="w w${l}">${ys(n).map((a) => ys(next[1]).map((b) => `<line x1="${x}" y1="${a}" x2="${next[0]}" y2="${b}"/>`).join("")).join("")}</g>`;
    });
    LAYERS.forEach(([x, n, label], l) => { out += `<g class="n n${l}">${ys(n).map((y) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}<text x="${x}" y="80">${label}</text></g>`; });
    return `<svg viewBox="0 0 255 84" aria-hidden="true">${out}</svg>`;
  };

  const ocr = (c) => {
    const { h, p, tr, clamp, ease, reduce } = c;
    const L = (fr, en) => (c.lang === "fr" ? fr : en);
    const src = (name) => `${p.shots}${name}.webp`;

    const data = window.OCR_DATA;
    const before = h("img", { class: "oc-before", alt: L("Image de la grille fournie au programme", "Grid picture given to the program") });
    const clean = h("img", { class: "oc-clean", alt: "" });
    const overlay = h("canvas", { class: "oc-boxes", width: "1000", height: "600", "aria-hidden": "true" });
    const g2 = overlay.getContext("2d");
    const after = h("img", { class: "oc-after", alt: L("Mots trouvés, barrés en rouge", "Words found, crossed out in red") });
    const scan = h("i", { class: "oc-scan", "aria-hidden": "true" });
    const screen = h("div", { class: "oc-screen" }, before, clean, overlay, after, scan);
    const status = h("span", { class: "oc-status" });

    // under the picture: the current letter goes through the network
    const crop = h("i", { class: "oc-crop" }), net = h("div", { class: "oc-net" }), out = h("b", { class: "oc-out" }, "?");
    net.innerHTML = netSvg();
    const reader = h("div", { class: "oc-reader" },
      h("figure", {}, crop, h("figcaption", {}, L("Lettre extraite", "Cut-out letter"))), net,
      h("figure", {}, out, h("figcaption", {}, L("Reconnue", "Recognised"))));
    const win = h("div", { class: "oc-win" }, h("div", { class: "oc-bar" }, h("span", {}, "ocr_word_solver"), status), screen, reader);

    const steps = p.stages.map((x, i) => h("li", {}, h("b", {}, String(i + 1)), tr(x.name)));
    // the explanation of each stage: a list beside the window, one caption under it on phones
    const stages = p.stages.map((x, i) => h("li", {}, h("b", {}, String(i + 1)), h("p", {}, h("strong", {}, tr(x.name)), L(" : ", ": "), tr(x.text))));
    const caption = h("p", { class: "oc-caption" });

    let current = 0, still = null, t0 = null, state = "", drawn = "", fed = -1;

    const picks = p.grids.map((g, i) => h("button", { class: "oc-pick", type: "button", "aria-label": `${L("Grille", "Grid")} ${i + 1}, ${L("niveau", "level")} ${g.level}`, onclick: () => show(i) },
      h("img", { src: src(`${g.id}-input`), alt: "", loading: "lazy" })));
    const extra = [["menu", "Menu"], ["train", L("Entraînement", "Training")]].map(([name, label]) =>
      h("button", { class: "oc-tab", type: "button", onclick: () => showStill(name) }, label));

    function mark() {
      picks.forEach((b, i) => b.classList.toggle("on", !still && i === current));
      extra.forEach((b, i) => b.classList.toggle("on", still === ["menu", "train"][i]));
      el.classList.toggle("is-still", !!still);
    }
    function show(i) {
      const id = p.grids[i].id;
      current = i; still = null; t0 = null; state = ""; drawn = ""; fed = -1;
      before.src = src(`${id}-input`);
      clean.src = src(`${id}-clean`);
      after.src = src(`${id}-solved`);
      crop.style.backgroundImage = `url("${src(`${id}-letters`)}")`;
      mark();
      paint(reduce ? DONE : 0);
    }
    function showStill(name) {
      still = name; state = "";
      before.src = after.src = src(name);
      stages.forEach((li) => li.classList.remove("on"));
      clean.style.opacity = 0;
      g2.clearRect(0, 0, 1000, 600);
      after.style.clipPath = "none";
      scan.style.opacity = 0;
      status.textContent = name === "menu" ? "Menu" : L("Entraînement du réseau", "Training the network");
      mark();
    }

    // boxes around the letters found so far; the read ones are replaced by the character the network gave
    function boxes(cut, read, focus) {
      const key = `${cut}/${read}/${focus}`;
      if (key === drawn) return;
      drawn = key;
      const list = data[p.grids[current].id].boxes;
      g2.clearRect(0, 0, 1000, 600);
      g2.textAlign = "center"; g2.textBaseline = "middle"; g2.lineWidth = 1.5;
      for (let i = 0; i < cut; i++) {
        const [x, y, w, hh, ch] = list[i];
        const bw = Math.max(w, hh * .6), bx = x + w / 2 - bw / 2;
        if (i < read) {
          g2.fillStyle = "#dfe4ff"; g2.fillRect(bx - 2, y - 2, bw + 4, hh + 4);
          g2.fillStyle = "#0b24bd"; g2.font = `700 ${Math.round(hh * 1.15)}px "Pixelify Sans", monospace`;
          g2.fillText(ch, x + w / 2, y + hh / 2 + 1);
        } else { g2.strokeStyle = "#0b24bd"; g2.strokeRect(bx - 2, y - 2, bw + 4, hh + 4); }
      }
      if (focus >= 0) {
        const [x, y, w, hh] = list[focus], r = Math.max(w, hh) / 2 + 7;
        g2.strokeStyle = "#e5232b"; g2.lineWidth = 4; g2.strokeRect(x + w / 2 - r, y + hh / 2 - r, r * 2, r * 2);
      }
    }

    // one letter enters the network
    function feed(n) {
      if (n === fed) return;
      fed = n;
      const d = data[p.grids[current].id];
      crop.style.backgroundPosition = `${(Math.max(0, n) / 11) * 100}% 0`;
      reader.classList.toggle("live", n >= 0);
      out.textContent = n < 0 ? "?" : d.boxes[d.feat[n]][4];
      net.classList.remove("go");
      if (n >= 0 && !reduce) { void net.offsetWidth; net.classList.add("go"); }
    }

    function paint(t) {
      const d = data[p.grids[current].id], total = d.boxes.length;
      clean.style.opacity = clamp((t - CLEAN) / 700);
      const cut = Math.round(clamp((t - CUT) / (READ - CUT - 200)) * total);
      const q = clamp((t - READ) / (SOLVE - READ));
      const n = t >= READ && t < SOLVE ? Math.min(11, Math.floor(q * 12)) : -1;
      const read = t >= SOLVE ? total : Math.round(q * total);
      boxes(cut, read, n < 0 ? -1 : d.feat[n]);
      feed(n);

      const k = ease(clamp((t - SOLVE) / (DONE - SOLVE)));
      after.style.clipPath = `inset(0 ${((1 - k) * 100).toFixed(2)}% 0 0)`;
      scan.style.left = `${(k * 100).toFixed(2)}%`;
      scan.style.opacity = k > 0 && k < 1 ? 1 : 0;

      const s = t < CUT ? 0 : t < READ ? 1 : t < SOLVE ? 2 : 3;
      const label = [L("Nettoyage de l'image…", "Cleaning the picture…"), L(`Extraction : ${cut} lettres`, `Cutting out: ${cut} letters`),
        L(`Lecture : ${read} / ${total}`, `Reading: ${read} / ${total}`), L("Résolu", "Solved")][s];
      if (status.textContent !== label) status.textContent = label;
      if (String(s) === state) return;
      state = String(s);
      [steps, stages].forEach((list) => list.forEach((li, i) => li.classList.toggle("on", i === s)));
      caption.textContent = tr(p.stages[s].text);
    }

    const el = h("div", { class: "oc" },
      h("div", { class: "oc-in" },
        h("div", { class: "oc-text" },
          h("p", { class: "oc-kind" }, tr(p.kind)),
          h("h3", {}, tr(p.title)),
          h("p", { class: "oc-tagline" }, tr(p.tagline)),
          h("ol", { class: "oc-stages" }, stages),
          h("div", { class: "oc-links" }, c.actions("oc-link"))),
        h("div", { class: "oc-demo" },
          win,
          h("ol", { class: "oc-steps" }, steps),
          caption,
          h("div", { class: "oc-picks" }, picks),
          h("div", { class: "oc-tabs" }, extra))));

    show(0);

    function update(prog, ms) {
      if (still || !ms) return;
      if (t0 === null) t0 = ms;
      if (ms - t0 >= NEXT) { show((current + 1) % p.grids.length); t0 = ms; return; }
      paint(ms - t0);
    }

    return { el, update, off() { t0 = null; } };
  };

  ocr.span = 100;
  ocr.tile = (c) => c.h("div", { class: "mini oc-mini" });

  window.SCENES.ocr = ocr;
})();
