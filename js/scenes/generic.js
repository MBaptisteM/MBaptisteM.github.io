// Fallback scene for a project that has no style of its own yet.
// Every scene is a function (ctx) => { el, update?(p, ms), resize?(), on?(), off?() } with an optional .tile(ctx) and .length (in screen heights).
(() => {
  "use strict";

  const generic = (c) => {
    const { h, p, tr } = c;
    const acts = c.actions();
    const el = h("div", { class: "gn" },
      h("div", { class: "gn-in" },
        h("div", {},
          h("p", { class: "mono" }, tr(p.kind)),
          h("h3", {}, tr(p.title)),
          h("p", { class: "tagline" }, tr(p.tagline)),
          h("p", { class: "desc" }, tr(p.description)),
          h("ul", { class: "tags" }, p.tags.map((x) => h("li", {}, tr(x)))),
          h("div", { class: "acts" }, acts)),
        h("img", { src: p.images[0], alt: tr(p.title) })));
    return { el };
  };
  generic.span = 100;
  generic.tile = (c) => c.h("div", { class: "mini", style: `background:linear-gradient(135deg,${c.p.theme.accent},${c.p.theme.bg})` });

  window.SCENES.generic = generic;
})();
