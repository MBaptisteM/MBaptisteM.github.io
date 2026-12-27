// Scene "terminal": a CRT terminal that types a scripted session while you scroll.
// Optional project fields: ascii (array of lines), demo ([{ cmd, out: [...] }])
(() => {
  "use strict";

  const terminal = (c) => {
    const { h, p, tr, clamp, win } = c;
    const prompt = `visitor@${p.id}:~$ `;
    const script = [];
    const cmd = (text) => script.push({ text: prompt + text, cls: "cmd", w: 1 });
    const out = (text, cls = "out", w = .22, link = null) => script.push({ text: text || " ", cls, w, link });

    (p.ascii || [`# ${tr(p.title)}`]).forEach((l) => out(l, "banner", .03));
    out(`${tr(p.title)} · ${tr(p.kind)}`, "hl");
    out(tr(p.tagline), "hl");
    out(" ");
    out(tr(p.description));
    out(" ");
    if (p.demo) {
      out("# illustration", "dim");
      p.demo.forEach((d) => { cmd(d.cmd); d.out.forEach((l) => out(l, /[│├└]|\/$/.test(l) ? "tree" : "out", .12)); });
      out(" ");
    }
    cmd(`${p.id} help`);
    out(p.tags.map((x) => `[${tr(x)}]`).join(" "), "hl");
    out(" ");
    cmd("open --links");
    (p.page ? [{ label: "page", url: p.page }] : []).concat(p.links || [], p.site ? [p.site] : []).forEach((lk) => out(`→ ${tr(lk.label) || "link"}   ${lk.url}`, "link", .1, lk.url));
    cmd("");

    let total = 0;
    script.forEach((l) => { l.off = total; l.pre = l.cls === "cmd" ? prompt.length : 0; l.cost = Math.max(1, (l.text.length - l.pre) * l.w); total += l.cost; });

    const cursor = h("span", { class: "cur" }, "█");
    const body = h("div", { class: "tm-body" });
    const els = script.map((l) => {
      const el = l.link
        ? h("a", { class: `ln ${l.cls}`, href: l.link, target: "_blank", rel: "noopener" })
        : h("div", { class: `ln ${l.cls}` });
      body.append(el);
      return el;
    });
    const last = els.map(() => -1);
    const pct = h("span", {});
    // Explanation video; while the file is missing, the frame links to the documentation instead
    const media = p.video
      ? h("video", { src: p.video, controls: "", preload: "metadata", playsinline: "" })
      : h("img", { src: p.images[0], alt: tr(p.title) });
    const shot = h("figure", { class: "tm-shot" }, h("figcaption", {}, p.video ? "preview.mp4" : "preview.png"), media);
    if (p.video) media.addEventListener("error", () => media.replaceWith(h("a", { class: "tm-novideo", href: (p.site || p.links[0]).url, target: "_blank", rel: "noopener" },
      c.lang === "fr" ? "▶ Voir la documentation" : "▶ Open the documentation")));

    const el = h("div", { class: "tm" },
      h("div", { class: "tm-win" },
        h("div", { class: "tm-bar" }, h("img", { class: "tm-logo", src: p.thumb, alt: "Jarvis" }), h("span", {}, `${prompt.trim()} — zsh`), pct),
        body),
      shot,
      h("div", { class: "scroll-hint tm-hint" }, c.t("scroll"), h("span", {}, "▼")));
    const hint = el.querySelector(".tm-hint");

    // The video starts on its own once it has appeared (muted, or browsers refuse), and stops when out of view
    let inView = false, shown = false, playing = false;
    function autoplay() {
      const want = inView && shown;
      if (want === playing || !media.play) return;
      playing = want;
      if (want) media.play().catch(() => {}); else media.pause();
    }
    if (p.video) {
      media.muted = true;
      new IntersectionObserver(([e]) => { inView = e.intersectionRatio >= .5; autoplay(); }, { threshold: [0, .5] }).observe(media);
    }

    let size = "";
    function fit() {
      const key = `${body.clientWidth}x${body.clientHeight}`;
      if (key === size || !body.clientHeight) return;
      size = key;
      script.forEach((l, i) => { els[i].textContent = l.text; last[i] = -1; });
      const needed = () => els.reduce((n, el, i) => n + (script[i].cls === "banner" ? 0 : el.offsetHeight), 34);
      let f = 20;
      do { body.style.fontSize = `${f}px`; f -= .5; } while (f > 6.5 && needed() > body.clientHeight);
    }

    function update(prog) {
      fit();
      const budget = clamp(prog / .8) * total;
      let active = 0;
      script.forEach((l, i) => {
        const typed = clamp((budget - l.off) / l.cost) * (l.text.length - l.pre) | 0;
        const n = budget > 0 && budget >= l.off ? l.pre + typed : 0;
        if (n !== last[i]) {
          els[i].textContent = l.text.slice(0, n);
          last[i] = n;
        }
        if (n > 0) active = i;
      });
      if (cursor.parentNode !== els[active]) els[active].append(cursor);
      else if (els[active].lastChild !== cursor) els[active].append(cursor);
      pct.textContent = `${Math.round(prog * 100)}%`;
      const seen = win(prog, .45, .6, 1, 1);
      shot.style.setProperty("--shot", seen.toFixed(3));
      shot.style.visibility = seen > .05 ? "visible" : "hidden";
      shown = seen > .05;
      autoplay();
      hint.style.opacity = 1 - clamp(prog / .06);
    }

    return { el, update, play: [[0, 0], [.5, 0], [6, .8], [6.5, 1]] };
  };

  terminal.span = 100;
  terminal.tile = (c) => c.h("pre", { class: "mini tm-mini" }, `$ ${c.p.id}\n> ${c.tr(c.p.title)}\n`, c.h("span", { class: "cur" }, "█"));

  window.SCENES.terminal = terminal;
})();
