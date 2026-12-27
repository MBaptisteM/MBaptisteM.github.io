// Scene "kingdom": un manuscrit enluminé (même univers que le 12e site).
// Le défilement tourne les folios : titre à lettrine dorée, récit sur parchemin avec cadre doré,
// éventail d'écrans, puis le sceau de cire « GitHub » qui s'abat comme un tampon.
// Champs de projet utilisés : kind, title, tagline, description, tags, images, captions, heroes, monsters, links, page
(() => {
  "use strict";

  const tower = `<svg viewBox="0 0 40 40" class="ms-seal-ico" aria-hidden="true"><path d="M8 38V16h4v-4h4v4h3v-6h-2V4l5-3 5 3v6h-2v6h3v-4h4v4h4v22Z" fill="currentColor"/><path d="M17 38v-9a3 3 0 0 1 6 0v9Z" fill="#7a1209"/></svg>`;

  const kingdom = (c) => {
    const { h, p, tr, t, clamp, ease, win } = c;
    const title = String(tr(p.title));
    const shots = p.images || [];
    const fanShots = shots.slice(1);
    const caption = (i) => tr((p.captions || [])[i]) || "";
    const html = (el, s) => { el.innerHTML = s; return el; };

    const dust = h("div", { class: "ms-dust", "aria-hidden": "true" },
      Array.from({ length: 16 }, (_, i) => h("i", { style: `left:${(i * 37 + 11) % 100}%;--t:${11 + (i * 7) % 9}s;--d:${-(i * 3) % 14}s;--s:${2 + (i % 3)}px` })));

    // Personnages animés, posés directement sur le parchemin
    const troop = (list, cls) => h("ul", { class: `ms-troop ${cls}` },
      (list || []).map((x) => h("li", {}, h("img", { src: x.src, alt: tr(x.name), loading: "lazy", decoding: "async" }))));

    // Folio 1 : titre
    const s1 = h("div", { class: "ms-slide ms-s1" },
      h("p", { class: "ms-kind" }, h("span", {}, tr(p.kind))),
      h("h3", { class: "ms-title" }, h("span", { class: "drop" }, title[0]), title.slice(1)),
      h("p", { class: "ms-tag" }, tr(p.tagline)));

    // Folio 2 : les écrans du jeu en éventail, puis le récit
    const cards = shots.map((src, i) => h("figure", { class: "ms-card" },
      h("img", { src, alt: caption(i) || title, loading: "lazy" }),
      h("figcaption", {}, caption(i))));
    const s2 = h("div", { class: "ms-slide ms-s2" },
      h("div", { class: "ms-grid" }, h("div", { class: "ms-fan" }, cards),
        h("div", { class: "ms-text" },
          h("p", { class: "ms-desc" }, tr(p.description)),
          h("ul", { class: "ms-tags" }, p.tags.map((x) => h("li", {}, tr(x)))))));

    // Sceau GitHub, petit, en haut
    const seals = h("div", { class: "ms-top" }, (p.links || []).map((lk) =>
      h("a", { class: "ms-seal", href: lk.url, target: "_blank", rel: "noopener", "aria-label": `${tr(lk.label) || "GitHub"} (${t("kdSeal")})` },
        html(h("span", { class: "ico" }), tower), h("span", { class: "lbl" }, tr(lk.label) || "GitHub"))),
      h("p", { class: "ms-hintseal" }, c.lang === "fr" ? "Clique sur le sceau pour voir le GitHub" : "Click the seal to see the GitHub"));
    const heroes = troop(p.heroes, "heroes");
    const el = h("div", { class: "ms" },
      h("div", { class: "ms-grain", "aria-hidden": "true" }), h("div", { class: "ms-vig", "aria-hidden": "true" }),
      h("div", { class: "ms-frame", "aria-hidden": "true" }), dust, s1, s2, heroes, seals);
    const fade = (node, o) => { node.style.opacity = o.toFixed(3); node.style.visibility = o > .01 ? "visible" : "hidden"; };
    function update(q) {
      fade(s1, 1 - clamp((q - .3) / .15));
      s1.style.transform = `translateY(${(-60 * ease(clamp((q - .3) / .15))).toFixed(1)}px)`;
      fade(s2, clamp((q - .42) / .15));
      el.classList.toggle("told", q > .32);
      el.classList.toggle("sealed", q > .8);
      // the cards spread out
      const f = ease(clamp((q - .45) / .4));
      cards.forEach((card, i) => {
        const k = i - (cards.length - 1) / 2;
        card.style.transform = `translate(${(-k * (1 - f) * 70).toFixed(1)}%, ${(f * k * k * 5).toFixed(1)}px) rotate(${(f * k * 4).toFixed(2)}deg)`;
      });
    }

    return { el, update, play: [[0, 0], [1.6, .28], [3.4, .7], [4.4, 1]] };
  };

  kingdom.span = 100;
  kingdom.tile = (c) => c.h("div", { class: "mini ms-mini" }, c.h("b", {}, "Ik"), c.h("i", { class: "ms-m-seal" }));

  window.SCENES.kingdom = kingdom;
})();
