// Scene "arcade": la boîte de jeu fait tourner le VRAI jeu (portage JavaScript, dans games/).
// Le jeu ne démarre que lorsque le visiteur clique sur « PRESS START » (ou sur une flèche tactile).
// Sur téléphone : écran carré, flèches juste en dessous. Plein écran avec bouton pour revenir.
// Champs de projet utilisés : play ({ url, name, label, controls, touch }), howto, images, captions, finale, links, tags
(() => {
  "use strict";

  const UNLOAD_AFTER_MS = 25000; // le jeu est déchargé s'il est resté hors écran un moment
  const GAME_KEYS = new Set(["q", "a", "d", "z", "w", " ", "arrowleft", "arrowright", "arrowup", "enter", "r"]);

  const LEFT = '<path d="M6 1h2v8H6V8H5V7H4V6H3V5H2V4h1V3h1V2h1V1h1z"/>';
  const ARROW = {
    left: `<svg viewBox="0 0 10 10" shape-rendering="crispEdges">${LEFT}</svg>`,
    right: `<svg viewBox="0 0 10 10" shape-rendering="crispEdges"><g transform="translate(10 0) scale(-1 1)">${LEFT}</g></svg>`,
    jump: '<svg viewBox="0 0 10 10" shape-rendering="crispEdges"><path d="M4 0h2v1h1v1h1v1h1v1h1v1H0V4h1V3h1V2h1V1h1z"/><path d="M3 5h4v4H3z"/></svg>'
  };

  const arcade = (c) => {
    const { h, p, tr, t } = c;
    const play = p.play;
    let frame = null, unloadTimer = 0, onScreen = false, fakeFull = false;

    // ----- La boîte de jeu -----
    const poster = h("button", { class: "ar-poster", type: "button", "aria-label": play ? tr(play.label) : "" },
      h("img", { src: p.images[0], alt: "" }),
      h("span", { class: "go" }, "▶ PRESS START"));
    const screen = h("div", { class: "ar-screen" }, poster);
    const sign = h("div", { class: "ar-sign" }, h("i", { class: "co" }), h("span", {}, play ? play.name : p.id.replace(/-/g, " ").toUpperCase()), h("i", { class: "co" }));
    const bezel = h("div", { class: "ar-bezel" }, screen);

    const mkPad = (act, label) => {
      const b = h("button", { class: "ar-key", type: "button", "data-act": act, "aria-label": label });
      b.innerHTML = ARROW[act];
      return b;
    };
    const pad = h("div", { class: "ar-pad" },
      h("div", { class: "g" }, mkPad("left", "←"), mkPad("right", "→")),
      h("div", { class: "g" }, mkPad("jump", "↑")));

    const restartBtn = h("button", { class: "ar-btn", type: "button" }, `↻ ${t("restart")}`);
    const fullBtn = h("button", { class: "ar-btn full", type: "button" }, `⛶ ${t("fullscreen")}`);
    const exitBtn = h("button", { class: "ar-exit", type: "button", "aria-label": "Quitter le plein écran" }, "✕ RETOUR");
    const deck = h("div", { class: "ar-deck" },
      h("div", { class: "ar-lcd" },
        h("p", { class: "kb" }, play ? tr(play.controls) : ""),
        h("p", { class: "tc" }, play ? tr(play.touch) : "")),
      h("div", { class: "ar-btns" }, restartBtn, fullBtn));
    const cab = h("div", { class: "ar-cab" }, sign, bezel, pad, deck, exitBtn);

    // ----- Messages vers le jeu (iframe) -----
    const send = (msg) => { try { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ ndc: 1, ...msg }, "*"); } catch (_) {} };

    function startGame() {
      if (!play) return;
      clearTimeout(unloadTimer);
      if (frame) return;
      const sep = play.url.includes("?") ? "&" : "?";
      frame = h("iframe", { class: "ar-frame", src: `${play.url}${sep}embed=1&start=1`, title: tr(play.label), allow: "autoplay; gamepad; fullscreen", scrolling: "no" });
      frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch (_) {} });
      screen.classList.add("live");
      screen.insertBefore(frame, poster);
    }
    function stopGame() {
      if (!frame) return;
      frame.remove(); frame = null;
      screen.classList.remove("live");
    }
    function restart() { stopGame(); startGame(); }

    poster.addEventListener("click", startGame);
    restartBtn.addEventListener("click", restart);

    // ----- Flèches tactiles (appui maintenu, plusieurs doigts) -----
    pad.querySelectorAll(".ar-key").forEach((b) => {
      const act = b.dataset.act, ids = new Set();
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const fresh = !frame;
        if (fresh) startGame();
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
        ids.add(e.pointerId); b.classList.add("on");
        if (fresh) setTimeout(() => ids.size && send({ act, down: true }), 500); else send({ act, down: true });
      });
      const up = (e) => { if (!ids.delete(e.pointerId)) return; if (!ids.size) { b.classList.remove("on"); send({ act, down: false }); } };
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("lostpointercapture", up);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    });

    // ----- Clavier : relayé au jeu quand il est à l'écran (la page ne défile plus avec Espace / ↑) -----
    const isFull = () => document.fullscreenElement === cab || document.webkitFullscreenElement === cab || fakeFull;
    const relay = (down) => (e) => {
      if (!frame || !(onScreen || isFull()) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (!GAME_KEYS.has(k)) return;
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if ((k === " " || k === "enter") && e.target && e.target.closest && e.target.closest("a, button")) return;
      if (k !== "enter" && k !== "r") e.preventDefault();
      send({ key: e.key, down });
    };
    addEventListener("keydown", relay(true));
    addEventListener("keyup", relay(false));

    // ----- Plein écran (avec bouton « RETOUR », y compris quand l'API n'existe pas, ex. iPhone) -----
    const syncFull = () => {
      const on = isFull();
      cab.classList.toggle("is-full", on);
      document.documentElement.classList.toggle("ar-lock", on);
      setTimeout(() => { try { if (frame) frame.contentWindow.focus(); } catch (_) {} }, 50);
    };
    function enterFull() {
      if (!frame) startGame();
      const req = cab.requestFullscreen || cab.webkitRequestFullscreen;
      if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
        try { Promise.resolve(req.call(cab)).catch(() => { fakeFull = true; syncFull(); }); } catch (_) { fakeFull = true; syncFull(); }
      } else { fakeFull = true; syncFull(); }
    }
    function exitFull() {
      fakeFull = false;
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if ((document.fullscreenElement || document.webkitFullscreenElement) && ex) { try { Promise.resolve(ex.call(document)).catch(() => {}); } catch (_) {} }
      syncFull();
    }
    fullBtn.addEventListener("click", enterFull);
    exitBtn.addEventListener("click", exitFull);
    document.addEventListener("fullscreenchange", syncFull);
    document.addEventListener("webkitfullscreenchange", syncFull);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && fakeFull) exitFull(); });
    new IntersectionObserver((es) => { onScreen = es.some((x) => x.isIntersecting); }, { threshold: 0.35 }).observe(screen);

    // Coupe en pixel art
    const trophy = () => {
      const box = h("div", { class: "ar-trophy rv", style: "--d:140" }, h("div", {}, h("p", { class: "ar-finale" }, tr(p.finale)), h("p", { class: "n" }, tr(p.trophy))));
      box.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 0h10v2h-10z" fill="#E9C35B"/><path d="M4 2h8v5h-8z" fill="#E9C35B"/><path d="M5 7h6v1h-6z" fill="#E9C35B"/><path d="M6 8h4v1h-4z" fill="#E9C35B"/><path d="M7 9h2v3h-2z" fill="#c98f2e"/><path d="M5 12h6v1h-6z" fill="#E9C35B"/><path d="M3 13h10v3h-10z" fill="#8B4852"/><path d="M1 1h2v1h-2z" fill="#E9C35B"/><path d="M1 2h1v3h-1z" fill="#E9C35B"/><path d="M2 5h2v1h-2z" fill="#E9C35B"/><path d="M13 1h2v1h-2z" fill="#E9C35B"/><path d="M14 2h1v3h-1z" fill="#E9C35B"/><path d="M12 5h2v1h-2z" fill="#E9C35B"/><path d="M5 2h1v4h-1z" fill="#fff1e8"/><path d="M6 14h4v1h-4z" fill="#E9C35B"/></svg>');
      return box;
    };

    // ----- Contenu autour de la boîte -----
    const card = (cls, ...kids) => h("div", { class: `ar-card ${cls} rv` }, ...kids);
    const info = h("div", { class: "ar-info" },
      h("p", { class: "ar-kind rv" }, tr(p.kind)),
      h("h3", { class: "ar-title rv", style: "--d:80" }, tr(p.title)),
      p.trophy ? trophy() : p.finale && h("p", { class: "ar-finale rv", style: "--d:140" }, h("i", { class: "co" }), tr(p.finale), h("i", { class: "co" })),
      h("p", { class: "ar-tagline rv", style: "--d:200" }, tr(p.tagline)),
      card("dialog", h("p", {}, tr(p.description))),
      p.howto && card("howto", h("p", { class: "k" }, t("howto").toUpperCase()), h("ul", {}, p.howto.map((x) => h("li", {}, tr(x))))),
      h("ul", { class: "ar-tags rv" }, p.tags.map((x) => h("li", {}, tr(x)))),
      h("div", { class: "ar-links rv" }, c.actions("ar-link")));

    // Décor : plateformes et pièces dans le ciel, héros et champignons sur l'herbe
    const sky = h("div", { class: "ar-sky", "aria-hidden": "true" }, h("i", { class: "pf a" }), h("i", { class: "pf b" }), h("i", { class: "pf c" }));
    const walkers = h("div", { class: "ar-walk", "aria-hidden": "true" }, h("i", { class: "wk-hero" }), h("i", { class: "wk-mush" }), h("i", { class: "wk-mush b" }));

    const el = h("div", { class: "ar" }, sky, h("div", { class: "ar-in" }, cab, info), walkers);

    return {
      el,
      on() {}, // le jeu ne se lance que si le visiteur clique dessus
      off() { clearTimeout(unloadTimer); if (isFull()) return; unloadTimer = setTimeout(stopGame, UNLOAD_AFTER_MS); }
    };
  };

  arcade.flow = true; // pas de scène épinglée : la section grandit avec son contenu
  arcade.tile = (c) => c.h("div", { class: "mini ar-mini" }, c.h("i", { class: "co" }), c.h("i", { class: "pl" }), c.h("i", { class: "gr" }));

  window.SCENES.arcade = arcade;
})();
