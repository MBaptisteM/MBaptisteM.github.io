(() => {
  "use strict";

  const { profile, ui, projects, journey } = window.DATA;
  const SCENES = window.SCENES;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);
  // Trapezoid: 0 before a, rises to 1 at b, stays 1 until c, falls to 0 at d
  const win = (p, a, b, c, d) => clamp((p - a) / Math.max(1e-6, b - a)) * (1 - clamp((p - c) / Math.max(1e-6, d - c)));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  const defaultTheme = { bg: "#0d0d12", fg: "#f2f2f5", accent: "#ffcf3f" };
  const state = { lang: "fr", view: "projects", active: null };
  const scrollMemory = {};
  const worlds = new Map();
  const live = new Set();

  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
  };

  const tr = (v) => (v && typeof v === "object" && !Array.isArray(v) ? (v[state.lang] ?? v.en) : v);
  const t = (key) => ui[state.lang][key];
  const label = (x) => tr(x.short || x.title);
  const pad = (n) => String(n + 1).padStart(2, "0");

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) {
      if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
  }

  const themeAttrs = (th) => ({ "data-bg": th.bg, "data-fg": th.fg, "data-accent": th.accent });

  // Everything a scene needs, so a scene file stays self-contained
  function ctxFor(p) {
    return {
      h, p, tr, t, clamp, lerp, ease, win, reduce: reduceMotion, lang: state.lang,
      actions(cls = "") {
        const out = [];
        if (p.page) out.push(h("a", { class: `${cls} primary`.trim(), href: p.page }, t("openProject"), " →"));
        (p.links || []).forEach((lk, i) => out.push(h("a", {
          class: `${cls}${!p.page && i === 0 ? " primary" : ""}`.trim(), href: lk.url, target: "_blank", rel: "noopener"
        }, tr(lk.label) || t("openCode"), " ↗")));
        if (p.site) out.push(h("a", { class: cls, href: p.site.url, target: "_blank", rel: "noopener" }, tr(p.site.label), " ↗"));
        return out;
      }
    };
  }

  /* ---------- Rendering ---------- */
  function renderNav() {
    $("#brand img").src = profile.photo;
    $("#brand span").textContent = profile.name;
    $$("#tabs button").forEach((b) => {
      b.textContent = t(b.dataset.view === "projects" ? "navProjects" : "navJourney");
      b.setAttribute("aria-selected", String(b.dataset.view === state.view));
    });
    $$("#lang span").forEach((s) => s.classList.toggle("on", s.dataset.l === state.lang));
    $("#lang").setAttribute("aria-label", t("langLabel"));
    $(".menu-label").textContent = t("index");
    $("#menu-btn").setAttribute("aria-label", t("index"));
    root.lang = state.lang;
    document.title = `${profile.name} - ${t("docTitle")}`;
    placeIndicator();
  }

  function placeIndicator() {
    const b = $(`#tabs button[data-view="${state.view}"]`);
    const ind = $(".tab-ind");
    ind.style.setProperty("--x", `${b.offsetLeft}px`);
    ind.style.setProperty("--w", `${b.offsetWidth}px`);
  }

  // A project as a satellite in orbit around the planet
  document.addEventListener("error", (e) => {
    const el = e.target, p = el.tagName === "IMG" && projects.find((x) => x.thumbFallback && el.getAttribute("src") === x.thumb);
    if (p) el.src = p.thumbFallback;
  }, true);

  function satellite(p, i) {
    return h("button", {
      class: "sat", type: "button", title: tr(p.kind),
      style: `--accent:${p.theme.accent};--a:${(i * 360) / projects.length - 90}deg`,
      onclick: () => jumpTo(p.id)
    }, h("img", { src: p.thumb || p.images[0], alt: "" }), h("span", {}, label(p)));
  }

  const ICONS = {
    linkedin: '<circle cx="5" cy="5" r="2.2"/><rect x="2.9" y="9" width="4.2" height="12" rx=".6"/><path d="M10 9h3.8v1.7c.6-1.1 1.9-2 3.7-2 3.3 0 4.5 2 4.5 5.2V21h-4v-6c0-1.6-.5-2.6-1.9-2.6S14 13.4 14 15v6h-4z"/>',
    github: '<path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/>',
    email: '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" d="M3.5 5.5h17a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM3 7l9 6.5L21 7"/>',
    instagram: '<path fill="none" stroke="currentColor" stroke-width="1.9" d="M7.5 2.9h9a4.6 4.6 0 0 1 4.6 4.6v9a4.6 4.6 0 0 1-4.6 4.6h-9a4.6 4.6 0 0 1-4.6-4.6v-9a4.6 4.6 0 0 1 4.6-4.6z"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17.4" cy="6.6" r="1.2"/>',
    x: '<path d="M3 3h4.6l4.6 6.3L17.6 3H21l-7.3 8.4L21.5 21h-4.6l-5-6.8L6 21H2.6l7.8-8.9z"/>',
    youtube: '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15.2V8.8l5.3 3.2z"/>',
    itch: '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M4 3.5h16l1.8 4.5a2.6 2.6 0 0 1-5 .9 2.6 2.6 0 0 1-4.8 0 2.6 2.6 0 0 1-4.8 0 2.6 2.6 0 0 1-5-.9zM5 11v9.5h14V11M9.5 20.5v-5h5v5"/>',
    discord: '<path d="M19.3 5.4A17 17 0 0 0 15.1 4l-.5 1a15.7 15.7 0 0 0-5.2 0l-.5-1a17 17 0 0 0-4.2 1.4C2 9.4 1.3 13.3 1.6 17.1A17 17 0 0 0 6.7 20l1.1-1.8a11 11 0 0 1-1.7-.8l.4-.3a12 12 0 0 0 11 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.8a17 17 0 0 0 5.1-2.9c.4-4.4-.7-8.3-3.1-11.7zM8.7 14.8c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/>'
  };
  const iconSvg = (k) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[k]}</svg>`;
  const NETWORK_NAMES = { linkedin: "LinkedIn", github: "GitHub", email: "Email", instagram: "Instagram", x: "X", youtube: "YouTube", itch: "itch.io", discord: "Discord" };

  const svgIn = (el, html) => { el.innerHTML = html; return el; };
  const netList = () => Object.entries(profile.links).filter(([k, v]) => NETWORK_NAMES[k] && v);
  const extLink = (k, v, label) => h("a", { href: k === "email" ? `mailto:${v}` : v, target: k === "email" ? null : "_blank", rel: k === "email" ? null : "noopener" }, label || (k === "email" ? v : NETWORK_NAMES[k]));
  // Big contact buttons, email first
  function ctaRow(cls = "") {
    const order = ["email", "github", "linkedin"];
    const nets = netList().sort(([a], [b]) => (order.indexOf(a) + 1 || 9) - (order.indexOf(b) + 1 || 9));
    return h("div", { class: `cta-row ${cls}` }, nets.map(([k, v]) => {
      const a = extLink(k, v, k === "email" ? t("mailMe") : NETWORK_NAMES[k]);
      a.className = `cta cta-${k}`;
      // icon-only round button, the name stays readable by screen readers
      a.title = a.textContent;
      a.setAttribute("aria-label", a.textContent);
      a.textContent = "";
      a.insertAdjacentHTML("afterbegin", iconSvg(k));
      return a;
    }));
  }

  const HERO_THEME = { bg: "#090a0d", fg: "#f3f4f7", accent: "#8fb0ff" };

  function renderHero() {
    const hero = $("#hero");
    Object.assign(hero.dataset, HERO_THEME);
    const globe = SPACE.globe((w, h) => [w / 2, h / 2, Math.min(w, h) * .29], "#8fb0ff", false);
    hero.replaceChildren(
      h("div", { class: "me" },
        h("div", { class: "me-text" },
          h("h1", { class: "rv" }, profile.firstName, " ", h("span", {}, profile.lastName)),
          h("p", { class: "me-intro rv", style: "--d:100" }, t("intro")),
          h("p", { class: "my-mail rv" }, profile.links.email),
          ctaRow("rv"),
          cvLink()),
        h("div", { class: "planet" },
          globe.el,
          h("img", { class: "me-photo", src: profile.photo, alt: profile.name }),
          h("nav", { "aria-label": t("choose") }, projects.map(satellite)))));
  }

  // Timeline start per scene, skips the blank intro
  const START_AT = { terminal: .14, dispatch: .09 };

  function world(p) {
    const factory = SCENES[p.scene] || SCENES.generic;
    const scene = factory(ctxFor(p));
    const el = h("section", {
      class: `world track${factory.flow ? " flow" : ""}`, id: `projects-${p.id}`, style: factory.flow ? null : `--len:${factory.span || 400}`, ...themeAttrs(p.theme)
    },
    h("i", { class: "slot", "aria-hidden": "true", ...themeAttrs(p.theme) }),
    h("div", { class: "stage" }, scene.el, h("i", { class: "fx-shade", "aria-hidden": "true" })));
    scene.start = START_AT[p.scene] || 0;
    worlds.set(el, scene);
    return el;
  }

  function renderProjects() {
    worlds.clear();
    $("#view-projects").replaceChildren(...projects.map(world));
  }

  /* ---------- Journey: one globe, tinted by the current stop ---------- */
  const voy = { cur: -1, secs: [], globe: null };

  // Clean photo grid, first one wide
  // Travel prints: each keeps its own proportions, they overlap, a click opens them full size
  function gallery(s) {
    const shots = (s.collage || []).filter((it) => it.src);
    return h("div", { class: `v-pile n${shots.length}` }, shots.map((it) =>
      h("button", { class: "v-shot", type: "button", onclick: () => zoom(it) },
        h("img", { src: it.src, alt: tr(it.cap), onload: (e) => e.target.parentNode.style.setProperty("--ar", (e.target.naturalWidth / e.target.naturalHeight).toFixed(3)) }),
        h("span", {}, tr(it.cap)))));
  }

  // Full-size viewer: closes with the cross, a click anywhere or Escape
  function zoom(it) {
    const box = h("dialog", { class: "zoom", onclick: () => box.close(), onclose: () => box.remove() },
      h("button", { type: "button", "aria-label": state.lang === "fr" ? "Fermer" : "Close" }, "✕"),
      h("img", { src: it.src, alt: tr(it.cap) }),
      h("p", {}, tr(it.cap)));
    document.body.append(box);
    box.showModal();
  }

  const PDF_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5h8.5L19 7v14.5H6z"/><path d="M14.5 2.5V7H19"/><text x="12.5" y="17.5" text-anchor="middle" font-size="5.6" font-weight="700" fill="currentColor" stroke="none">PDF</text></svg>`;
  function saveCv(e) {
    if (!window.CV_DATA) return; // the plain link still works
    e.preventDefault();
    const bytes = Uint8Array.from(atob(window.CV_DATA), (c) => c.charCodeAt(0));
    // a generic type stops the browser from previewing the file
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
    const a = h("a", { href: url, download: "CV-Baptiste-MAHE.pdf" });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const cvLink = () => {
    const a = h("a", { class: "cv-btn rv", href: "assets/docs/cv-baptiste-mahe.pdf", download: "CV-Baptiste-MAHE.pdf", onclick: saveCv },
      h("span", {}, state.lang === "fr" ? "Télécharger mon CV" : "Download my CV (in French)"));
    a.insertAdjacentHTML("afterbegin", PDF_ICON);
    return a;
  };

  function renderJourney() {
    voy.cur = -1;
    const cards = journey.map((s) => h("div", { class: "v-sec", "data-id": s.id }, s.mark ? h("img", { class: "v-mark", src: s.mark, alt: "" }) : null, h("article", { class: "v-card", style: `--pc:${s.color}` },
      h("div", { class: "v-text" },
      h("p", { class: "kind" }, tr(s.kind)),
      h("h3", {}, tr(s.title)),
      h("p", { class: "v-places" }, s.places.map(tr).join(", ")),
      h("p", { class: "desc" }, tr(s.description)),
      s.subjects ? h("ul", { class: "v-line" }, s.subjects.map((x) => h("li", { class: x.dropped ? "off" : null }, tr(x)))) : null,
      s.skills.length ? h("ul", { class: "v-line" }, s.skills.map((k) => h("li", {}, tr(k)))) : null,
      s.document ? h("a", { class: "v-doc", href: s.document.url, download: "" },
        h("b", {}, tr(s.document.label)), h("small", {}, tr(s.document.meta))) : null),
      gallery(s))));
    voy.globe = SPACE.voyage((w, h) => w > 860 ? [w * .74, h * .67, Math.min(w * .27, h * .45)] : [w * .5, h * .4, Math.min(w * .44, h * .25)], journey);
    const box = h("div", { class: "voyage themed", ...themeAttrs({ ...HERO_THEME }) },
      voy.globe.el,
      h("div", { class: "m-intro" },
        h("h2", { class: "rv" }, t("navJourney")),
        h("p", { class: "lead rv", style: "--d:150" }, t("journeyLead"))),
      h("div", { class: "v-wrap" }, cards));
    $("#view-journey").replaceChildren(box);
    voy.secs = $$(".v-sec", box);
    const arrive = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("here", e.intersectionRatio >= .55)), { threshold: [0, .55] });
    voy.secs.forEach((s) => arrive.observe(s));
  }

  const navH = () => parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) || 64;
  // Where a stop "counts" as reached: the centre of its section (or a bit below its top for tall ones)
  const voyAnchor = (r) => r.top + r.height / 2;
  const voyLine = () => innerHeight / 2; // a stop fills exactly one screen

  // Closest stop gives color, scroll turns globe
  function voyUpdate() {
    if (state.view !== "journey" || !voy.secs.length) return;
    const dist = voy.secs.map((s) => Math.abs(voyAnchor(s.getBoundingClientRect()) - voyLine()));
    const a = dist.indexOf(Math.min(...dist));
    // Continuous position between two stops, so scrolling is the trip itself
    const ys = voy.secs.map((s) => voyAnchor(s.getBoundingClientRect()) - voyLine());
    let pos = ys[0] > 0 ? 0 : ys.length - 1;
    for (let n = 0; n < ys.length - 1; n++) if (ys[n] <= 0 && ys[n + 1] > 0) pos = n + clamp((-ys[n] / (ys[n + 1] - ys[n]) - .2) / .6);
    voy.globe.travel(pos);
    if (a === voy.cur) return;
    voy.cur = a;
    setActive(journey[a].id);
  }

  function renderPanel() {
    const group = (view, title, items) => h("nav", { class: "p-group" },
      h("h4", {}, title),
      h("ul", {}, items.map((it) => h("li", {},
        h("button", {
          class: "p-item", type: "button", "data-view": view, "data-id": it.id, "data-scene": it.scene,
          style: `--ia:${it.accent}`,
          onclick: () => {
            const switched = view !== state.view;
            if (view === "projects") jumpTo(it.id);
            else { go(view, it.id); if (switched) enter(90, 0); }
            toggleMenu(false);
          }
        }, it.img ? h("img", { class: it.logo ? "p-img logo" : "p-img", src: it.img, alt: "", loading: "lazy" }) : null, h("span", { class: "p-txt" }, h("span", { class: "p-title" }, it.label), h("span", { class: "p-kind" }, it.kind)))))));
    const home = h("button", { class: "p-home", type: "button",  onclick: () => { toggleMenu(false); goHome(); } },
      h("img", { src: profile.photo, alt: "" }),
      h("span", { class: "p-txt" }, h("span", { class: "p-title" }, t("home")), h("span", { class: "p-kind" }, profile.name)),
      h("span", { class: "p-up", "aria-hidden": "true" }, "↑"));
    $("#panel").replaceChildren(
      home,
      group("projects", t("navProjects"), projects.map((p) => ({ id: p.id, label: label(p), kind: tr(p.kind), scene: p.scene, accent: p.theme.accent, img: p.thumb || p.images[0] }))),
      group("journey", t("navJourney"), journey.map((s) => ({ id: s.id, label: tr(s.title), kind: tr(s.kind), scene: "journey", accent: s.color, img: s.mark, logo: true }))));
    markActive();
  }

  function renderFooter() {
    const l = profile.links;
    const f = $("#footer");
    Object.assign(f.dataset, HERO_THEME);
    const globe = SPACE.globe((w, h) => w > 760 ? [w * .84, h * 1.02, h * .72] : [w * .8, h * 1.05, w * .5], "#8fb0ff", false);
    f.replaceChildren(
      globe.el,
      h("div", { class: "footer-in" },
      h("h2", { class: "rv" }, t("contact")),
      h("p", { class: "f-text rv", style: "--d:80" }, t("contactLead")),
      h("p", { class: "my-mail rv" }, l.email),
      ctaRow("rv"),
      cvLink(),
      h("div", { class: "footer-row" },
        h("span", {}, `${profile.name}, ${new Date().getFullYear()}`),
        h("button", { type: "button", onclick: () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }) }, t("backTop")))));
  }

  // Top bar GitHub button: repo of current world, else profile
  // World with several repos opens a small menu
  let ghKey = null;
  function syncRepo() {
    const mid = innerHeight / 2;
    const el = state.view === "projects" && [...worlds.keys()].find((w) => { const r = w.firstElementChild.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    const p = el ? projects.find((x) => `projects-${x.id}` === el.id) : null;
    const key = `${p ? p.id : "me"}:${state.lang}`;
    if (key === ghKey) return;
    ghKey = key;

    const links = p?.links?.length ? p.links : [{ url: profile.links.github }];
    const multi = links.length > 1;
    const btn = $("#gh-btn"), menu = $("#gh-menu");
    $("#gh").dataset.u = p ? p.scene : "me";
    btn.innerHTML = iconSvg("github");
    if (!reduceMotion) btn.animate([{ opacity: .25, scale: .86 }, { opacity: 1, scale: 1 }], { duration: 800, easing: "cubic-bezier(.25, .6, .3, 1)" });
    btn.setAttribute("aria-label", p ? `GitHub ${tr(p.title)}` : "GitHub");
    btn.href = links[0].url;
    btn.toggleAttribute("aria-haspopup", multi);
    btn.setAttribute("aria-expanded", "false");
    menu.hidden = true;
    menu.replaceChildren(...(multi ? links.map((lk) => h("a", { href: lk.url, target: "_blank", rel: "noopener" }, tr(lk.label))) : []));
  }

  // Open, close the repo menu
  function toggleRepo(open) {
    $("#gh-menu").hidden = !open;
    $("#gh-btn").setAttribute("aria-expanded", String(open));
  }

  function renderAll() {
    renderNav(); renderHero(); renderProjects(); renderJourney(); renderPanel(); renderFooter();
    observeAll();
  }

  /* ---------- Navigation ---------- */
  function setView(view) {
    if (view === state.view) return;
    scrollMemory[state.view] = scrollY;
    state.view = view;
    $("#view-projects").hidden = view !== "projects";
    $("#view-journey").hidden = view !== "journey";
    root.classList.toggle("on-journey", view === "journey");
    $$("#tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === view)));
    placeIndicator();
    state.active = null;
    markActive();
    scrollTo({ top: scrollMemory[view] ?? $(`#view-${view}`).offsetTop, behavior: "instant" });
    kick();
  }

  function go(view, id) {
    const switched = view !== state.view;
    if (switched) setView(view);
    if (view === "journey" && id && voy.secs.length) {
      const sec = voy.secs.find((s) => s.dataset.id === id);
      if (sec) {
        scrollTo({ top: scrollY + voyAnchor(sec.getBoundingClientRect()) - voyLine(), behavior: switched || reduceMotion ? "instant" : "smooth" });
        return;
      }
    }
    if (view === "journey") {
      scrollTo({ top: $("#view-journey").getBoundingClientRect().top + scrollY, behavior: switched || reduceMotion ? "instant" : "smooth" });
      return;
    }
    const target = id ? $(`#${view}-${id}`) : $(`#view-${view}`);
    if (!target) return;
    scrollTo({ top: target.getBoundingClientRect().top + scrollY, behavior: switched || reduceMotion ? "instant" : "smooth" });
  }

  // Short entrance of the page after a click in the bar: dx slides sideways, dy upwards.
  // Only what is on screen is animated (blurring the whole tall page was too heavy and got skipped),
  // and it starts once the new view has been painted, so it always plays in full.
  function enter(dx, dy) {
    if (reduceMotion) return;
    const parts = state.view === "journey"
      ? $$("#view-journey .voyage > .globe, #view-journey .m-intro, #view-journey .v-card")
      : [$("#hero"), ...$$("#view-projects > *"), $("#footer")];
    const running = parts.filter((el) => {
      const r = el && el.getBoundingClientRect();
      return r && r.height && r.bottom > 0 && r.top < innerHeight;
    }).map((el) => el.animate([{ opacity: 0, translate: `${dx}px ${dy}px`, filter: "blur(8px)" }, { opacity: 1, translate: "0 0", filter: "blur(0)" }], { duration: 550, easing: "cubic-bezier(.2, .8, .2, 1)" }));
    running.forEach((a) => a.pause());
    requestAnimationFrame(() => requestAnimationFrame(() => running.forEach((a) => a.play())));
  }

  // A project picked in the index (or a satellite) is reached by scrolling to it
  const glide = (top) => scrollTo({ top, behavior: reduceMotion ? "instant" : "smooth" });

  function goHome() {
    if (state.view !== "projects") setView("projects");
    glide(0);
  }

  function jumpTo(id) {
    if (state.view !== "projects") setView("projects");
    const target = $(`#projects-${id}`);
    if (target) glide(target.getBoundingClientRect().top + scrollY);
  }

  function markActive() {
    $$(".p-item").forEach((b) => b.classList.toggle("on", b.dataset.view === state.view && b.dataset.id === state.active));
  }

  function setActive(id) {
    state.active = id;
    markActive();
    try { history.replaceState(null, "", id ? `#${state.view}/${id}` : location.pathname + location.search); } catch { /* ignore */ }
  }

  function parseHash() {
    const [view, id] = location.hash.slice(1).split("/");
    if (view === "projects" || view === "journey") go(view, id);
  }

  function toggleMenu(open) {
    document.body.classList.toggle("menu-open", open);
    $("#panel").classList.toggle("open", open);
    if (open) $("#panel").scrollTop = 0;
    $("#scrim").classList.toggle("open", open);
    $("#panel").setAttribute("aria-hidden", String(!open));
    $("#menu-btn").setAttribute("aria-expanded", String(open));
  }

  /* ---------- Observers ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      revealIO.unobserve(e.target);
    });
  }, { threshold: .1, rootMargin: "0px 0px -5% 0px" });

  const themeIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const d = e.target.dataset;
      root.style.setProperty("--bg", d.bg);
      root.style.setProperty("--fg", d.fg);
      root.style.setProperty("--accent", d.accent);
      $('meta[name="theme-color"]').content = d.bg;
    });
  }, { rootMargin: "-6% 0px -92% 0px" });

  const trackIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const id = e.target.id === "hero" ? "" : e.target.parentNode.id.split("-").slice(1).join("-");
      if (e.isIntersecting) setActive(id || null);
    });
  }, { rootMargin: "-50% 0px -50% 0px" });

  // Only worlds near the screen are rendered
  const liveIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const world = e.target.parentNode, scene = worlds.get(world);
      if (!scene) return;
      if (e.isIntersecting) {
        live.add(world);
        scene.resize?.();
        scene.on?.();
      } else {
        live.delete(world);
        scene.off?.();
        scene.t0 = null; // replays next time
      }
    });
    kick();
  }, { rootMargin: "30% 0px 30% 0px" });

  function observeAll() {
    live.clear();
    $$(".rv").forEach((el) => revealIO.observe(el));
    $$(".themed, .world > .slot").forEach((el) => themeIO.observe(el));
    $$("#hero, .world > .slot").forEach((el) => trackIO.observe(el));
    worlds.forEach((_, el) => liveIO.observe(el.firstElementChild));
  }

  /* ---------- Frame loop ---------- */
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  function loop(ms) {
    raf = 0;
    const vh = innerHeight;
    live.forEach((el) => {
      const r = el.firstElementChild.getBoundingClientRect();
      const scene = worlds.get(el);
      if (r.bottom <= 1 || r.top >= vh - 1) return; // off screen or hidden under the next card: no drawing
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      if (scene.play) {
        if (scene.t0 == null && ms && r.top < vh * .5 && r.bottom > vh * .5) scene.t0 = ms;
        const sec = reduceMotion ? 1e3 : scene.t0 == null ? 0 : (ms - scene.t0) / 1000;
        const k = scene.play, n = k.findIndex(([at]) => at > sec);
        const q = n < 0 ? k[k.length - 1][1] : n === 0 ? k[0][1] : k[n - 1][1] + (k[n][1] - k[n - 1][1]) * (sec - k[n - 1][0]) / (k[n][0] - k[n - 1][0]);
        scene.update?.(q, reduceMotion ? 0 : ms);
      } else scene.update?.(scene.start + p * (1 - scene.start), reduceMotion ? 0 : ms);
      // Keep scroll hint until user scrolls, only where no overlap
      const hint = $(".ms-hint, .vf-hint", el);
      if (hint) hint.style.opacity = 1 - clamp(p / .05);
    });

    const start = $(`#view-${state.view}`).offsetTop;
    const end = document.documentElement.scrollHeight - vh;
    $("#progress").style.transform = `scaleX(${clamp((scrollY - start) / Math.max(1, end - start))})`;
    voyUpdate();
    syncRepo();
    // Roomy desktop screens only: the bar grows near the top
    $("#nav").style.setProperty("--k", innerWidth > 860 && innerHeight >= 640 ? clamp(1 - scrollY / 160).toFixed(3) : 0);
    $("#nav").classList.toggle("show-brand", scrollY > $("#hero").offsetHeight * .5);
    if (live.size && !reduceMotion) kick();
  }

  /* ---------- Language ---------- */
  function setLang(lang) {
    state.lang = lang;
    store.set("lang", lang);
    document.body.classList.add("instant");
    renderAll();
    $$(".rv").forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("is-in"); });
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("instant")));
    kick();
  }

  /* ---------- Init ---------- */
  function init() {
    const saved = store.get("lang");
    state.lang = saved === "fr" || saved === "en" ? saved : (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
    renderAll();
    // The underline follows the tabs while their size eases
    const tabSize = new ResizeObserver(placeIndicator);
    $$("#tabs button").forEach((b) => tabSize.observe(b));

    $("#lang").addEventListener("click", () => { setLang(state.lang === "fr" ? "en" : "fr"); placeIndicator(); enter(0, 24); });
    $("#menu-btn").addEventListener("click", () => toggleMenu(!$("#panel").classList.contains("open")));
    $("#scrim").addEventListener("click", () => toggleMenu(false));
    $("#brand").addEventListener("click", (e) => { e.preventDefault(); goHome(); });
    $$("#tabs button").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.view === state.view) { scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
      setView(b.dataset.view); enter(b.dataset.view === "journey" ? 90 : -90, 0);
    }));
    addEventListener("keydown", (e) => { if (e.key === "Escape") toggleMenu(false); });
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", () => { placeIndicator(); live.forEach((el) => worlds.get(el).resize?.()); kick(); });
    addEventListener("load", () => { placeIndicator(); kick(); });
    addEventListener("hashchange", parseHash);
    $("#gh-btn").addEventListener("click", (e) => {
      const menu = $("#gh-menu");
      if (!menu.children.length) return;
      e.preventDefault();
      toggleRepo(menu.hidden);
    });
    addEventListener("pointerdown", (e) => { if (!e.target.closest("#gh")) toggleRepo(false); });
    $("#gh-menu").addEventListener("click", () => toggleRepo(false));

    parseHash();
    kick();
  }

  init();
})();
