// Nuit du Code — portage JavaScript fidèle du jeu Pyxel (main.py).
// Même logique, mêmes sprites (4.pyxres), 128x128 px à 30 images/s. Aucune dépendance.
(() => {
  "use strict";

  const D = window.NDC_DATA;
  const W = 128, H = 128, FPS = 30;

  // ------------------------------------------------------------------ ressources
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const IMG = b64(D.img);              // 256x256, indices de palette
  const TM0_SRC = b64(D.tm0);          // paires (tx, ty), mapCols x mapRows
  const TM1 = b64(D.tm1);
  const COLS = D.mapCols, ROWS = D.mapRows;
  const PAL = D.palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  let TM0 = new Uint8Array(TM0_SRC);

  // pyxel.tilemaps[n].pget(x, y) -> (tx, ty) ; hors carte -> (0, 0)
  const tileAt = (tm, x, y) => {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return [0, 0];
    const i = (y * COLS + x) * 2;
    return [tm[i], tm[i + 1]];
  };
  const key = (t) => t[0] * 32 + t[1];
  const K = (x, y) => x * 32 + y;

  // ------------------------------------------------------------------ constantes (classe Tuiles / Sprite)
  const T = {
    SPAWN_ENNEMI: K(7, 24), SPAWN_PLATEFORME: K(6, 24),
    COFFRE: K(1, 20), COFFRE_OUVERT: K(2, 20), DRAPEAU: K(3, 21), PIECE: K(4, 20),
    CLE_ROUGE: K(4, 24), MUR_ROUGE: K(4, 23), MUR_ROUGE_P: K(3, 23), PICS: K(1, 24), FOND: K(0, 0),
  };
  const MURS = new Set([[9, 28], [10, 28], [4, 23], [5, 21], [9, 29], [12, 28], [3, 28]].map(([x, y]) => K(x, y)));
  const SOL = new Set([
    [0, 25], [1, 25], [2, 25], [0, 26], [1, 26], [2, 26], [3, 26], [0, 27], [1, 27], [2, 27], [3, 27], [4, 27], [5, 27], [6, 27], [2, 30], [3, 30], [4, 30],
    [9, 26], [10, 26], [11, 26], [12, 26], [9, 27], [10, 27], [11, 27], [12, 27], [13, 27], [14, 27], [15, 27], [11, 30], [12, 30], [13, 30],
    [3, 25], [4, 25], [5, 25], [11, 29],
  ].map(([x, y]) => K(x, y)));

  const G = "G", Dr = "D";
  const SPR = {
    marche: { G: [[0, 24], [48, 24]], D: [[0, 16], [48, 16]] },
    saut_depart: { G: [8, 24], D: [8, 16] },
    saut_moyen: { G: [16, 24], D: [16, 16] },
    saut_haut: { G: [56, 24], D: [56, 16] },
    champignon: { G: [[0, 48], [48, 48]], D: [[0, 40], [48, 40]] },
    piece: [[32, 160], [40, 160], [48, 160], [56, 160]],
  };

  // ------------------------------------------------------------------ "pyxel" minimal : framebuffer 128x128
  const fb = new Uint8Array(W * H);
  let camX = 0, camY = 0, frameCount = 0;

  const cls = (c) => fb.fill(c);
  const camera = (x = 0, y = 0) => { camX = x; camY = y; };
  const pset = (x, y, c) => {
    x = Math.floor(x - camX); y = Math.floor(y - camY);
    if (x >= 0 && y >= 0 && x < W && y < H) fb[y * W + x] = c;
  };
  const blt = (x, y, u, v, w, h, colkey) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = IMG[(v + j) * 256 + (u + i)];
      if (c !== colkey) pset(x + i, y + j, c);
    }
  };
  // bltm : dessine la tilemap (sans caméra, comme dans le jeu d'origine : camera() est remise à zéro avant)
  const bltm = (tm, u, v, w, h, colkey) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const wx = u + i, wy = v + j;
      const tx = Math.floor(wx / 8), ty = Math.floor(wy / 8);
      const [a, b] = tileAt(tm, tx, ty);
      const c = IMG[(b * 8 + (wy & 7)) * 256 + (a * 8 + (wx & 7))];
      if (c !== colkey) pset(i, j, c);
    }
  };
  const circb = (cx, cy, r, c) => {
    let x = r, y = 0, e = 1 - r;
    while (x >= y) {
      for (const [a, b] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) pset(cx + a, cy + b, c);
      y++;
      if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
    }
  };

  // police bitmap 3x5 (cellule 4x6, comme pyxel.text)
  const FONT = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
    F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010",
    K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010",
    P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
    U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
    Z: "111001010100111", 0: "111101101101111", 1: "010110010010111", 2: "110001010100111", 3: "110001010001110",
    4: "101101111001001", 5: "111100110001110", 6: "011100111101111", 7: "111001010010010", 8: "111101111101111",
    9: "111101111001110", ":": "000010000010000", ",": "000000000010100", ".": "000000000000010", "!": "010010010000010",
    "-": "000000111000000", "/": "001001010100100", "?": "110001010000010", "'": "010010000000000",
  };
  const text = (x, y, s, c, scale = 1) => {
    s = String(s).toUpperCase();
    for (let n = 0; n < s.length; n++) {
      const g = FONT[s[n]];
      if (g) for (let k = 0; k < 15; k++) if (g[k] === "1") {
        const gx = (k % 3) * scale, gy = Math.floor(k / 3) * scale;
        for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) pset(x + n * 4 * scale + gx + a, y + gy + b, c);
      }
    }
  };
  const textW = (s, scale = 1) => String(s).length * 4 * scale - scale;
  const textC = (y, s, c, scale = 1) => text(Math.floor((W - textW(s, scale)) / 2), y, s, c, scale);

  // ------------------------------------------------------------------ entrées
  const kb = new Set(), touch = new Set(), ext = new Set(); // clavier, flèches de la page, commandes envoyées par le site hôte
  const KEYMAP = {
    left: ["q", "a", "arrowleft"], right: ["d", "arrowright"], jump: [" ", "z", "w", "arrowup"],
  };
  const keyAction = (e) => {
    const k = e.key.toLowerCase();
    for (const a in KEYMAP) if (KEYMAP[a].includes(k)) return a;
    return null;
  };
  const btn = (a) => kb.has(a) || touch.has(a) || ext.has(a);

  // ------------------------------------------------------------------ état du jeu
  let joueur, murs_rouges, liste_pieces, liste_plateformes, dico_ennemis; // dico_ennemis : Map(ennemi -> actif)

  const get_tuile = (x, y) => key(tileAt(TM0, x, y));
  const set_tuile = (x, y, k) => { const i = (y * COLS + x) * 2; TM0[i] = Math.floor(k / 32); TM0[i + 1] = k % 32; };

  function collision(x, y) {
    const x1 = Math.floor(x / 8), y1 = Math.floor(y / 8);
    const x2 = Math.floor((x + 7) / 8), y2 = Math.floor((y + 7) / 8);
    for (let xi = x1; xi <= x2; xi++) for (let yi = y1; yi <= y2; yi++) {
      const t = get_tuile(xi, yi);
      if (SOL.has(t) || MURS.has(t)) return true;
    }
    for (const i of liste_plateformes) {
      if (((i.x <= x && x <= i.x + 24) || (i.x <= x + 8 && x + 8 <= i.x + 24)) && y + 7 === i.y) return true;
    }
    return false;
  }

  function collision_j(x, y) {
    const x1 = Math.floor(x / 8), y1 = Math.floor(y / 8);
    const x2 = Math.floor((x + 7) / 8), y2 = Math.floor((y + 7) / 8);
    for (let xi = x1; xi <= x2; xi++) for (let yi = y1; yi <= y2; yi++) {
      const t = get_tuile(xi, yi);
      if (t === T.PICS) joueur.vivant = false;
      else if (t === T.CLE_ROUGE) {
        set_tuile(xi, yi, T.FOND);
        for (const [mx, my] of murs_rouges) set_tuile(mx, my, T.MUR_ROUGE_P);
      } else if (t === T.COFFRE) {
        set_tuile(xi, yi, T.COFFRE_OUVERT);
        joueur.points += 10;
        if (joueur.vies < 2 && joueur.vivant) joueur.vies += 1;
      } else if (t === T.DRAPEAU) joueur.gagne = true;
    }
  }

  function ajouter_contenu() {
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const t = get_tuile(x, y);
      if (t === T.MUR_ROUGE) murs_rouges.push([x, y]);
      if (t === T.PIECE) { set_tuile(x, y, T.FOND); liste_pieces.push(new Piece(x * 8, y * 8)); }
      if (t === T.SPAWN_PLATEFORME) { set_tuile(x, y, T.FOND); liste_plateformes.push(new Plateforme(x * 8, y * 8)); }
      if (t === T.SPAWN_ENNEMI) { set_tuile(x, y, T.FOND); dico_ennemis.set(new Ennemi1(x * 8, y * 8), true); }
    }
  }

  function deplacer(x, y, dx, dy) {
    for (let n = Math.ceil(Math.abs(dx)); n > 0; n--) {
      const step = Math.max(-1, Math.min(1, dx));
      if (collision(x + step, y) || !(0 <= x + step && x + step <= 1016)) break;
      x += step; dx -= step;
    }
    for (let n = Math.ceil(Math.abs(dy)); n > 0; n--) {
      const step = Math.max(-1, Math.min(1, dy));
      if (collision(x, y + step) || !(0 <= y + step && y + step <= 1016)) break;
      y += step; dy -= step;
    }
    return [x, y];
  }

  class Piece {
    constructor(x, y) { this.x = x; this.y = y; }
    update() {
      if (joueur.x <= this.x && this.x <= joueur.x + 8 && joueur.y <= this.y && this.y <= joueur.y + 8) {
        joueur.points += 1;
        liste_pieces.splice(liste_pieces.indexOf(this), 1);
      }
    }
    draw() { blt(this.x, this.y, ...SPR.piece[Math.floor(frameCount / 5) % 4], 8, 8, 5); }
  }

  class Joueur {
    constructor() {
      this.vitesse = 2; this.x = 0; this.y = 64; this.dx = this.x; this.dy = this.y;
      this.saute = -4; this.peut_sauter = true; this.vies = 2; this.vivant = true;
      this.direction = Dr; this.points = 0; this.gagne = false; this.couleur = 10;
    }
    update() {
      this.dx = 0; this.dy = 0;
      if (btn("left")) { this.dx = -1 * this.vitesse; this.direction = G; }
      if (btn("right")) { this.dx = 1 * this.vitesse; this.direction = Dr; }
      if (btn("jump") && this.peut_sauter && collision(this.x, this.y + 1)) { this.saute = 5; this.peut_sauter = false; }

      if (this.saute > 0) this.dy = -this.saute * 2 + 1;
      else if (this.saute <= -3 && !this.peut_sauter) this.dy = 2 * (-this.saute - 2);
      else if (this.saute <= -3) this.dy = 3;

      if (this.saute > -4) this.saute -= 1;
      if (collision(this.x, this.y + 1) && this.saute < 0) this.peut_sauter = true;

      [this.x, this.y] = deplacer(this.x, this.y, this.dx, this.dy);
      collision_j(this.x, this.y);
    }
    draw() {
      let s;
      if (this.peut_sauter) s = SPR.marche[this.direction][Math.abs(this.dx) ? Math.floor(frameCount / 5) % 2 : 0];
      else if (this.saute < -9) s = SPR.marche[this.direction][1];
      else if (this.saute < -4) s = SPR.saut_haut[this.direction];
      else if (this.saute < 0) s = SPR.saut_haut[this.direction];
      else if (this.saute < 4) s = SPR.saut_moyen[this.direction];
      else s = SPR.saut_depart[this.direction];
      blt(this.x, this.y, s[0], s[1], 8, 8, 5);
    }
  }

  class Ennemi1 {
    constructor(x, y) {
      this.vitesse = 1; this.x = x; this.y = y; this.dy = 0; this.dx = 0;
      this.direction = Math.random() < 0.5 ? G : Dr;
    }
    update() {
      if (this.direction === G && (collision(this.x - 1, this.y) || !collision(this.x - 9, this.y + 9))) this.direction = Dr;
      if (this.direction === Dr && (collision(this.x + 1, this.y) || !collision(this.x + 9, this.y + 9))) this.direction = G;
      if (this.direction === G) this.dx = -1;
      if (this.direction === Dr) this.dx = 1;
      [this.x, this.y] = deplacer(this.x, this.y, this.dx, this.dy);
      if (joueur.x <= this.x && this.x <= joueur.x + 8 && joueur.y <= this.y && this.y <= joueur.y + 8) {
        joueur.vies -= 1;
        dico_ennemis.set(this, false);
        if (joueur.vies <= 0) joueur.vivant = false;
      }
    }
    draw() {
      if (dico_ennemis.get(this)) blt(this.x, this.y, ...SPR.champignon[this.direction][Math.floor(frameCount / 5) % 2], 8, 8, 5);
    }
  }

  class Plateforme {
    constructor(x, y, direction = Dr) { this.vitesse = 1; this.x = x; this.y = y; this.dy = 0; this.dx = 0; this.direction = direction; }
    update() {
      if (this.direction === G && collision(this.x - 1, this.y)) this.direction = Dr;
      if (this.direction === Dr && collision(this.x + 17, this.y)) this.direction = G;
      this.dx = this.direction === Dr ? 1 : -1;
      [this.x, this.y] = deplacer(this.x, this.y, this.dx, this.dy);
    }
    draw() { blt(this.x, this.y, 24, 200, 24, 8, 5); }
  }

  // ------------------------------------------------------------------ boucle update / draw
  function reset() {
    TM0 = new Uint8Array(TM0_SRC);
    murs_rouges = []; liste_pieces = []; liste_plateformes = []; dico_ennemis = new Map();
    joueur = new Joueur();
    ajouter_contenu();
    frameCount = 0;
  }

  function update() {
    // (le jeu d'origine continuait à bouger le joueur sur les écrans de fin : on fige l'état à la place)
    if (joueur.gagne || !joueur.vivant) return;
    joueur.update();
    for (const [ennemi, actif] of [...dico_ennemis]) if (actif) ennemi.update();
    for (const p of liste_plateformes) p.update();
    for (let i = 0; i < liste_pieces.length; i++) liste_pieces[i].update(); // même saut d'élément que la boucle Python
  }

  function draw() {
    cls(0);
    if (joueur.gagne) {
      if (frameCount % 5 === 0) joueur.couleur = Math.floor(Math.random() * 16);
      camera(0, 0);
      text(43, 50, "BRAVO, FIN", 11);
      text(43, 70, `POINTS : ${joueur.points}`, 3);
      circb(63, 62, 30, joueur.couleur);
    } else if (joueur.vivant) {
      camera();
      let cX = joueur.x - 60;
      if (cX < 0) cX = 0; else if (cX + 128 > 1024) cX = 1024;
      bltm(TM1, cX, 0, 128, 128, -1);
      bltm(TM0, cX, 0, 128, 128, 5);
      camera(cX, 0);
      for (const [e, actif] of dico_ennemis) if (actif) e.draw();
      for (const p of liste_plateformes) p.draw();
      for (const p of liste_pieces) p.draw();
      joueur.draw();
      for (let i = 0; i < 2; i++) {
        if (joueur.vies >= i + 1) blt(2 + cX + 9 * i, 10, 48, 168, 8, 7, 5);
        else blt(2 + cX + 9 * i, 10, 56, 168, 8, 7, 5);
      }
      text(2 + cX, 2, `POINTS : ${joueur.points}`, 0);
    } else {
      camera(0, 0);
      text(45, 55, "GAME OVER", 7);
      text(43, 65, `POINTS : ${joueur.points}`, 7);
    }
    // aide discrète pour rejouer sur les écrans de fin
    if (joueur.gagne || !joueur.vivant) {
      camera(0, 0);
      if (Math.floor(frameCount / 15) % 2 === 0) textC(104, "ENTREE / TAP : REJOUER", 13);
    }
  }

  // ------------------------------------------------------------------ écran titre (tant que l'utilisateur n'a pas cliqué)
  function drawTitle() {
    // aperçu du niveau, assombri en damier, puis titre
    camera(0, 0);
    bltm(TM1, 0, 0, 128, 128, -1);
    bltm(TM0, 0, 0, 128, 128, 5);
    blt(0, 64, 0, 16, 8, 8, 5);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x + y) & 1) === 0) fb[y * W + x] = 0;
    for (let y = 34; y < 92; y++) for (let x = 6; x < 122; x++) fb[y * W + x] = 0;
    const blink = Math.floor(performance.now() / 500) % 2 === 0;
    textC(40, "NUIT", 10, 2);
    textC(54, "DU CODE", 8, 2);
    textC(74, "CLIQUE POUR JOUER", blink ? 7 : 13);
    camera(0, 0);
  }

  // ------------------------------------------------------------------ rendu canvas
  const canvas = document.getElementById("screen");
  const ctx = canvas.getContext("2d");
  const imageData = ctx.createImageData(W, H);
  const present = () => {
    const d = imageData.data;
    for (let i = 0; i < W * H; i++) {
      const c = PAL[fb[i]];
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
  };

  let started = false, acc = 0, last = 0, endSince = 0;
  const root = document.documentElement;
  const EMBED = /[?&]embed=1\b/.test(location.search); // affiché dans la borne du site : l'écran remplit toute la boîte
  if (EMBED) root.classList.add("embed");
  const ended = () => joueur.gagne || !joueur.vivant;

  function start() {
    if (started) return;
    started = true;
    root.classList.add("playing");
    reset();
    last = performance.now(); acc = 0;
    try { canvas.focus(); } catch (_) {}
  }
  function replay() { reset(); endSince = 0; }

  function loop(now) {
    requestAnimationFrame(loop);
    if (!started) { drawTitle(); present(); return; }
    acc += Math.min(now - last, 250); last = now;
    const step = 1000 / FPS;
    let drew = false;
    while (acc >= step) {
      acc -= step;
      update(); draw(); drew = true;
      frameCount++;
    }
    if (drew) present();
    if (joueur.gagne || !joueur.vivant) endSince = endSince || now; else endSince = 0;
  }

  // ------------------------------------------------------------------ évènements
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const a = keyAction(e);
    if (!started) { if (a || e.key === "Enter") { e.preventDefault(); start(); } return; }
    if (a) { kb.add(a); e.preventDefault(); }
    if ((e.key === "Enter" || e.key.toLowerCase() === "r") && (joueur.gagne || !joueur.vivant)) { e.preventDefault(); replay(); }
  });
  addEventListener("keyup", (e) => { const a = keyAction(e); if (a) kb.delete(a); });
  addEventListener("blur", () => { kb.clear(); touch.clear(); });

  const stage = document.getElementById("stage");
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".pad")) return;
    if (!started) { start(); return; }
    if ((joueur.gagne || !joueur.vivant) && performance.now() - endSince > 600) replay();
  });

  // flèches tactiles (multi-touch, appui maintenu)
  document.querySelectorAll("[data-act]").forEach((b) => {
    const a = b.dataset.act, ids = new Set();
    const sync = () => { if (ids.size) touch.add(a); else touch.delete(a); b.classList.toggle("on", ids.size > 0); };
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!started) start();
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      ids.add(e.pointerId); sync();
      if (a === "jump" && (joueur.gagne || !joueur.vivant) && performance.now() - endSince > 600) replay();
    });
    const up = (e) => { ids.delete(e.pointerId); sync(); };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  addEventListener("touchstart", () => root.classList.add("touch"), { passive: true, once: true });
  addEventListener("contextmenu", (e) => e.preventDefault());

  // ------------------------------------------------------------------ commandes envoyées par le site hôte (postMessage)
  addEventListener("message", (e) => {
    const m = e.data;
    if (!m || m.ndc !== 1) return;
    if (m.act) {
      if (!started) start();
      if (m.down) { ext.add(m.act); if (m.act === "jump" && ended() && performance.now() - endSince > 600) replay(); } else ext.delete(m.act);
    } else if (typeof m.key === "string") {
      const a = keyAction({ key: m.key });
      if (!started && (a || m.key === "Enter")) start();
      if (a) { if (m.down) kb.add(a); else kb.delete(a); }
      if (m.down && (m.key === "Enter" || m.key.toLowerCase() === "r") && ended()) replay();
    }
  });

  // ------------------------------------------------------------------ mise à l'échelle (pixels nets)
  function fit() {
    if (EMBED) { canvas.style.width = canvas.style.height = "100%"; return; }
    const vw = innerWidth, vh = innerHeight;
    const touchUi = root.classList.contains("touch") || matchMedia("(pointer: coarse)").matches;
    const portrait = vh > vw;
    const padH = touchUi && portrait ? 150 : 40;
    const availW = vw - 56, availH = vh - padH - 40;
    const s0 = Math.min(availW, availH) / 128;
    const s = s0 >= 2 ? Math.floor(s0) : s0;
    const size = Math.max(64, Math.floor(128 * s));
    canvas.style.width = canvas.style.height = size + "px";
  }
  addEventListener("resize", fit);
  addEventListener("orientationchange", fit);
  new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ["class"] });
  fit();

  reset();
  requestAnimationFrame(loop);
  if (/[?&]start=1\b/.test(location.search)) start();

  // ------------------------------------------------------------------ fond de la page : la verdure du jeu, dessinée avec ses vraies tuiles
  const bg = document.getElementById("bg");
  function paintBg() {
    if (EMBED) return;
    const PX = Math.max(3, Math.round(Math.min(innerWidth, innerHeight) / 120)); // taille d'un pixel du jeu à l'écran
    const w = Math.ceil(innerWidth / PX), h = Math.ceil(innerHeight / PX);
    bg.width = w; bg.height = h;
    const buf = new Uint8Array(w * h).fill(12); // ciel du jeu
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) buf[y * w + x] = c; };
    const tile = (tx, ty, dx, dy, key = 5) => {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const c = IMG[(ty * 8 + j) * 256 + tx * 8 + i];
        if (c !== key) put(dx + i, dy + j, c);
      }
    };
    const sprite = (u, v, sw, sh, dx, dy) => {
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
        const c = IMG[(v + j) * 256 + u + i];
        if (c !== 5) put(dx + i, dy + j, c);
      }
    };
    let seed = 11; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const rows = Math.max(3, Math.round(h / 8 * 0.18));
    const gy = h - rows * 8;                       // sommet de l'herbe
    // plateformes flottantes et pièces dans le ciel
    for (let n = 0; n < Math.max(3, Math.floor(w / 60)); n++) {
      const x = Math.floor(rnd() * (w - 24)), y = 12 + Math.floor(rnd() * Math.max(10, gy * 0.55));
      sprite(24, 200, 24, 8, x, y);
      for (let k = 0; k < 3; k++) sprite(32, 160, 8, 8, x + 4 + k * 8, y - 9 - (k === 1 ? 2 : 0));
    }
    // sol : herbe + terre
    for (let tx = 0; tx * 8 < w; tx++) {
      tile(11, 27, tx * 8, gy, -1);
      for (let r = 1; r < rows; r++) tile(11, 28, tx * 8, gy + r * 8, -1);
    }
    // décors posés sur l'herbe : cactus et champignons
    for (let tx = 1; tx * 8 < w - 8; tx += 3 + Math.floor(rnd() * 5)) {
      const r = rnd();
      if (r < 0.4) { // cactus de 2 ou 3 tuiles
        const hh = r < 0.2 ? 3 : 2;
        for (let k = 0; k < hh; k++) tile(0, k === 0 ? 20 : 21, tx * 8, gy - (hh - k) * 8);
      } else tile(1, 21, tx * 8, gy - 8);
    }
    const g = bg.getContext("2d"), id = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const c = PAL[buf[i]]; id.data[i * 4] = c[0]; id.data[i * 4 + 1] = c[1]; id.data[i * 4 + 2] = c[2]; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0);
  }
  addEventListener("resize", paintBg);
  paintBg();
})();
