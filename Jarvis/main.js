const REPO = "https://github.com/MBaptisteM/Jarvis";
const README = "https://raw.githubusercontent.com/MBaptisteM/Jarvis/main/README.md";

const $ = id => document.getElementById(id);
const sidebar = $("sidebar");
const tabs = $("tabs");
const content = $("content");
const menu = $("menu");
const input = $("search");
const box = $("results");

// Videos: file name (in videos/), chapters [seconds, label], and where the player goes
const VIDEO_DIR = "videos/";
const VIDEOS = [
  { id: "why", file: "jarvis_0_why", title: "Why use Jarvis", length: "1:08",
    note: "From an empty folder to a sorted, pushed and backed up TP, with what Jarvis does under the hood.",
    at: { after: "overview" }, docs: [["overview", "Overview"], ["features", "Features"]],
    chapters: [[0, "The problems"], [9.2, "Clone"], [19.6, "Sort"], [28.8, "Navigate"], [39.2, "Format, tidy, push"], [54.6, "Keep a trace"], [64.2, "Get Jarvis"]] },
  { id: "install", file: "jarvis_1_install_update", title: "Install, first launch and update", length: "0:40",
    note: "From the install command to the first sign-in, then update and uninstall.",
    at: { before: "supported-systems" }, docs: [["installation", "Installation"], ["update-command", "jarvis update"], ["authentication-command", "jarvis auth"]],
    chapters: [[0, "Install"], [11.8, "First launch"], [24.5, "Update"], [33.4, "Uninstall"]] },
  { id: "tree", file: "jarvis_3_tree", title: "One tree: list, find and go", length: "0:42",
    note: "How the tree is organized, and how to see it, locate a repository and jump into it.",
    at: { end: "automatic-tree-structure-organization" }, docs: [["list-command", "jarvis list"], ["find-command", "jarvis find"], ["go-command", "jarvis go"]],
    chapters: [[0, "A single tree"], [10.1, "list"], [19.7, "find"], [29.2, "go"]] },
  { id: "current", file: "jarvis_2_current", title: "The current repository", length: "0:35",
    note: "Clone from your forge projects, then pull, push and go without typing a path.",
    at: { end: "sync--locate" }, docs: [["clone-command", "jarvis clone"], ["pull-command", "jarvis pull"], ["fill-command", "jarvis fill"]],
    chapters: [[0, "Clone from the forge"], [12.3, "Use it from anywhere"], [22.4, "Shortcuts and fill"]] },
  { id: "custom", file: "jarvis_5_custom", title: "Customize the organization", length: "0:44",
    note: "The jarvis custom menu: layers, prefixes, Others, Format, Tidy, Save.",
    at: { end: "customizable-organization" }, docs: [["custom-command", "jarvis custom"], ["format-command", "jarvis format"], ["tidy-command", "jarvis tidy"]],
    chapters: [[0, "The menu"], [10.0, "Layers, prefixes, Others"], [19.9, "Format and Tidy"], [31.6, "Reset, Save, Quit"]] },
  { id: "workflow", file: "jarvis_4_clone_repos", title: "Daily workflow: clone, pull, push, format, tidy", length: "0:48",
    note: "The commands you use every day, one after the other.",
    at: { after: "commands" }, docs: [["push-command", "jarvis push"], ["format-command", "jarvis format"], ["tidy-command", "jarvis tidy"]],
    chapters: [[0, "clone"], [10.7, "pull"], [19.2, "push"], [30.0, "format"], [37.1, "tidy"]] },
];

// Heading id -> [video id, seconds, label] links ("Watch" lines and the Demo column)
const WATCH = {
  "authentication": [["install", 11.8, "first sign-in"]],
  "enhanced-clone": [["workflow", 0, "clone"], ["current", 0, "clone current"]],
  "github-integration": [["install", 11.8, "enable backups"]],
  "sync--locate": [["workflow", 10.7, "pull"], ["tree", 19.7, "find"], ["tree", 29.2, "go"]],
  "code-formatting": [["workflow", 30.0, "format"], ["custom", 19.9, "format settings"]],
  "code-style-check": [["workflow", 37.1, "tidy"], ["custom", 19.9, "tidy settings"]],
  "authentication-command": [["install", 11.8, "first sign-in"]],
  "clone-command": [["workflow", 0, "clone"], ["current", 0, "clone current"]],
  "fill-command": [["current", 22.4, "fill"]],
  "pull-command": [["workflow", 10.7, "pull"]],
  "push-command": [["workflow", 19.2, "push"]],
  "format-command": [["workflow", 30.0, "format"]],
  "tidy-command": [["workflow", 37.1, "tidy"]],
  "list-command": [["tree", 10.1, "list"]],
  "find-command": [["tree", 19.7, "find"]],
  "go-command": [["tree", 29.2, "go"], ["current", 12.3, "go current"]],
  "custom-command": [["custom", 0, "the menu"]],
  "update-command": [["install", 24.5, "update"]],
  "uninstall-command": [["install", 33.4, "uninstall"]],
  "shortcuts": [["current", 22.4, "shortcuts"]],
};

// Command groups of the Commands page and of the sidebar
const GROUPS = [
  ["Setup", ["auth", "update", "uninstall"]],
  ["Repositories", ["clone", "fill", "pull", "push"]],
  ["Code quality", ["format", "tidy"]],
  ["Navigation", ["list", "find", "go"]],
  ["Organization", ["custom", "erase"]],
  ["Reference", ["help", "counter", "shortcuts"]],
];

// Related pages shown at the bottom of a command (command name or page id)
const SEE = {
  auth: ["clone", "custom", "help"],
  clone: ["fill", "pull", "go", "find"],
  fill: ["clone", "pull"],
  pull: ["push", "clone"],
  push: ["pull", "format", "tidy", "custom"],
  format: ["tidy", "push", "custom"],
  tidy: ["format", "push", "custom"],
  list: ["find", "go"],
  find: ["go", "list"],
  go: ["find", "list"],
  custom: ["format", "tidy", "erase"],
  erase: ["custom", "push"],
  help: ["shortcuts"],
  counter: ["help"],
  update: ["installation", "uninstall"],
  uninstall: ["installation", "update"],
};

const FALLBACK_DESC = { shortcuts: "Short names of the commands." };

const players = {};
const parts = [];
const cmds = [];
const index = [];
let spy = [];
let active = 0;

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

// Open or close mobile nav
function setMenu(open) {
  sidebar.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
}

// Drop README header + TOC, fix heading levels
function clean(markdown) {
  const start = markdown.search(/^# Overview/m);
  return markdown
    .slice(Math.max(start, 0))
    .replace(/^---\s*$/gm, "")
    // Folding tags are for GitHub only, the site shows everything
    .replace(/^[ \t]*<(details|summary)\b.*$|^[ \t]*<\/details>[ \t]*$/gm, "")
    .replace(/^# (.+ Command)\s*$/gm, "## $1")
    .replace(/^## License\s*$/gm, "# License");
}

// Same anchors as GitHub, so README links keep working
function addIds() {
  const seen = {};
  content.querySelectorAll("h1, h2, h3").forEach(h => {
    const slug = h.textContent.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");
    h.id = seen[slug] ? `${slug}-${seen[slug]}` : slug;
    seen[slug] = (seen[slug] || 0) + 1;
  });
}

// Point relative README links and images to GitHub
function fixUrls() {
  content.querySelectorAll("a[href], img[src]").forEach(node => {
    const attr = node.tagName === "A" ? "href" : "src";
    const url = node.getAttribute(attr);
    if (url.startsWith("#")) return;
    const base = `${REPO}/${attr === "href" ? "blob" : "raw"}/main/`;
    node.setAttribute(attr, new URL(url, base).href);
  });
}

// Nodes after a heading, up to the next heading
function nodesAfter(heading, anyHeading) {
  const level = Number(heading.tagName[1]);
  const out = [];
  for (let n = heading.nextElementSibling; n; n = n.nextElementSibling) {
    const isHeading = /^H[1-6]$/.test(n.tagName);
    if (isHeading && (anyHeading || Number(n.tagName[1]) <= level)) break;
    out.push(n);
  }
  return out;
}

// Same heading with another level
function retag(heading, tag) {
  const node = el(tag, { id: heading.id });
  node.append(...heading.childNodes);
  heading.replaceWith(node);
  return node;
}

function part(id, title, nodes) {
  const section = el("section", { className: "part", id: `part-${id}` });
  section.append(...nodes);
  const p = { id, title, section };
  parts.push(p);
  return p;
}

// One section per README part; Commands is rebuilt in groups
function splitParts() {
  const raw = [];
  [...content.children].forEach(n => {
    if (n.tagName === "H1") raw.push({ h1: n, nodes: [] });
    else raw.at(-1)?.nodes.push(n);
  });
  content.replaceChildren();
  raw.forEach(r => {
    if (r.h1.id === "commands") return commandsPart(r);
    part(r.h1.id, r.h1.textContent, [r.h1, ...r.nodes]);
  });
  const installation = parts.find(p => p.id === "installation");
  installation?.section.querySelectorAll("h3").forEach(h => retag(h, "h2"));
}

function readShortcuts(chunks) {
  const out = {};
  chunks.forEach(c => c.nodes.forEach(n => {
    if (n.tagName !== "TABLE") return;
    n.querySelectorAll("tbody tr").forEach(tr => {
      const cells = tr.querySelectorAll("td");
      if (cells.length === 2) out[cells[0].textContent.trim()] = cells[1].textContent.trim();
    });
  }));
  return out;
}

function commandsPart(r) {
  const chunks = [];
  const intro = [];
  r.nodes.forEach(n => {
    if (n.tagName === "H2") chunks.push({ h2: n, nodes: [] });
    else (chunks.length ? chunks.at(-1).nodes : intro).push(n);
  });
  const shortcuts = readShortcuts(chunks);
  chunks.forEach(c => cmds.push(commandArticle(c, shortcuts)));
  const nodes = [r.h1, ...intro];
  GROUPS.concat([["Other", []]]).forEach(([label, names]) => {
    const list = cmds.filter(c => c.group === label).sort((a, b) => names.indexOf(a.name) - names.indexOf(b.name));
    if (!list.length) return;
    const id = `commands-${label.toLowerCase().replace(/ /g, "-")}`;
    nodes.push(el("h2", { id, textContent: label }), commandTable(list), ...list.map(c => c.article));
    cmds.filter(c => c.group === label).forEach(c => (c.groupId = id));
  });
  part("commands", "Commands", nodes);
}

// One command: title, Description / Usage / Aliases table, then the README text
function commandArticle({ h2, nodes }, shortcuts) {
  const usage = nodes.find(n => n.tagName === "PRE" && /^jarvis\s/.test(n.textContent));
  const found = usage?.textContent.match(/^jarvis\s+(\S+)/);
  const name = found ? found[1] : h2.id;
  const title = found ? `jarvis ${name}` : h2.textContent.replace(/ Command$/, "");
  const first = nodes[0]?.tagName === "P" ? nodes.shift() : null;
  const short = shortcuts[name];
  const desc = first ? first.textContent.replace(/\s+/g, " ") : FALLBACK_DESC[name] || "";
  const article = el("article", { className: "cmd" }, el("h3", { id: h2.id, textContent: title }));
  if (first) article.append(metaTable(first, usage, short));
  article.append(...nodes);
  [...article.querySelectorAll("h3")].slice(1).forEach(h => retag(h, "h4"));
  const group = GROUPS.find(g => g[1].includes(name))?.[0] || "Other";
  return { id: h2.id, title, name, short, desc, group, article, keys: [name, short].filter(Boolean).map(k => k.toLowerCase()) };
}

function metaTable(desc, usage, short) {
  const table = el("table", { className: "meta" });
  const row = (label, ...cells) => {
    const tr = table.insertRow();
    tr.append(el("th", { textContent: label }), el("td"));
    tr.lastChild.append(...cells);
  };
  row("Description", ...desc.childNodes);
  if (usage) row("Usage", el("code", { textContent: usage.textContent.trim().split("\n")[0] }));
  if (short) row("Aliases", el("code", { textContent: `j ${short}` }), " or ", el("code", { textContent: `jarvis ${short}` }));
  return el("div", { className: "table-wrap meta-wrap" }, table);
}

// Table of the commands of one group
function commandTable(list) {
  const table = el("table", { className: "cmds" });
  table.innerHTML = "<thead><tr><th>Command</th><th>Shortcut</th><th>Description</th><th>Demo</th></tr></thead>";
  const body = el("tbody");
  table.append(body);
  list.forEach(c => {
    const tr = body.insertRow();
    tr.insertCell().append(el("a", { href: `#${c.id}` }, el("code", { textContent: c.title })));
    tr.insertCell().textContent = c.short || "-";
    tr.insertCell().textContent = c.desc;
    const demo = tr.insertCell();
    const first = WATCH[c.id]?.[0];
    if (first) demo.append(watchLink(...first));
    else demo.textContent = "-";
  });
  return el("div", { className: "table-wrap" }, table);
}

// Links to the related commands
function addSeeAlso() {
  cmds.forEach(c => {
    const names = SEE[c.name];
    if (!names) return;
    const list = el("ul", { className: "see-also" });
    names.forEach(n => {
      const target = cmds.find(x => x.name === n);
      const href = target ? `#${target.id}` : `#${n}`;
      if (!target && !$(n)) return;
      list.append(el("li", {}, el("a", { href }, target ? el("code", { textContent: target.title }) : n.charAt(0).toUpperCase() + n.slice(1))));
    });
    c.article.append(el("h4", { id: `${c.id}-see-also`, textContent: "See also" }), list);
  });
}

// Anchor link on each sub heading
function addHeaderLinks() {
  content.querySelectorAll("h2, h3, h4").forEach(h => {
    const a = el("a", { className: "header", href: `#${h.id}` });
    a.append(...h.childNodes);
    h.append(a);
  });
}

// Tabs: one per part
function buildTabs() {
  parts.forEach(p => {
    p.tab = el("a", { href: `#${p.id}`, textContent: p.title });
    tabs.append(p.tab);
  });
}

// Sidebar: every part with its sections, all on one page
function buildSidebar() {
  const ul = el("ul");
  const item = (h, cls, label) => {
    const a = el("a", { href: `#${h.id}` });
    if (label) a.append(label);
    else a.textContent = h.textContent.replace(/ Command$/, "");
    ul.append(el("li", { className: cls || "" }, a));
    spy.push({ a, h });
    return a;
  };
  parts.forEach(p => {
    const h1 = p.section.querySelector("h1");
    const a = item(h1, "", null);
    a.className = "part-link";
    p.link = a;
    if (p.id === "commands") {
      p.section.querySelectorAll("h2").forEach(h2 => {
        item(h2, "group", null);
        cmds.filter(c => c.groupId === h2.id).forEach(c => item($(c.id), "cmd", el("code", { textContent: c.title })));
      });
    } else {
      p.section.querySelectorAll(":scope > h2").forEach(h => item(h, "", null));
    }
  });
  sidebar.append(ul);
}

// Highlight what is being read: tab, sidebar entry
function highlight() {
  let part = parts[0];
  parts.forEach(p => p.section.getBoundingClientRect().top < 140 && (part = p));
  parts.forEach(p => p.tab.classList.toggle("active", p === part));
  let at = -1;
  spy.forEach((s, i) => s.h.getBoundingClientRect().top < 140 && (at = i));
  spy.forEach((s, i) => s.a.classList.toggle("active", i === at));
  const a = spy[at]?.a;
  if (a) {
    const box = sidebar.getBoundingClientRect(), r = a.getBoundingClientRect();
    if (r.top < box.top + 8 || r.bottom > box.bottom - 8) sidebar.scrollTop += r.top - box.top - box.height / 3;
  }
  const activeTab = part.tab;
  if (activeTab) {
    const t = tabs.getBoundingClientRect(), r = activeTab.getBoundingClientRect();
    if (r.left < t.left || r.right > t.right) tabs.scrollLeft += r.left - t.left - 20;
  }
}

// Scroll to the section given by the URL hash
function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id ? $(id) || $(`part-${id}`) : null;
  if (target) target.scrollIntoView();
  highlight();
}

// Play a video from a given second
function playAt(video, t) {
  const go = () => {
    video.currentTime = t;
    video.play().catch(() => {});
  };
  if (video.readyState >= 1) go();
  else {
    video.addEventListener("loadedmetadata", go, { once: true });
    video.load();
  }
}

// Link that opens a video chapter
function watchLink(id, t, label) {
  const v = VIDEOS.find(x => x.id === id);
  const a = el("a", { href: `#video-${id}`, title: `${v.title}: ${label}`, textContent: `\u25B6 ${mmss(t)}` });
  a.dataset.video = id;
  a.dataset.t = t;
  return a;
}

// Player with chapter buttons
function buildPlayer(v) {
  const video = el("video", { controls: true, preload: "metadata", poster: `${VIDEO_DIR}${v.file}.jpg`, src: `${VIDEO_DIR}${v.file}.mp4` });
  video.setAttribute("playsinline", "");
  const list = el("div", { className: "chapters" });
  const buttons = v.chapters.map(([t, label]) => {
    const b = el("button", { type: "button" }, el("b", { textContent: mmss(t) }), label);
    b.addEventListener("click", () => playAt(video, t));
    list.append(b);
    return b;
  });
  video.addEventListener("timeupdate", () => {
    let now = -1;
    if (video.currentTime > 0) v.chapters.forEach(([t], i) => video.currentTime >= t - 0.2 && (now = i));
    buttons.forEach((b, i) => b.classList.toggle("active", i === now));
  });
  const head = el("div", { className: "video-title" }, el("strong", { textContent: v.title }), el("span", { textContent: `video \u00B7 ${v.length}` }));
  players[v.id] = video;
  return el("figure", { className: "video", id: `video-${v.id}` }, head, video, list, el("figcaption", { textContent: v.note }));
}

// Put each player and each "Watch" line where it makes sense
function addVideos() {
  VIDEOS.forEach(v => {
    const fig = buildPlayer(v);
    const { after, before, end } = v.at;
    if (before && $(before)) $(before).before(fig);
    else if (after && $(after)) {
      let at = $(after);
      const next = at.nextElementSibling;
      if (next && next.tagName === "P") at = next;
      at.after(fig);
    } else if (end && $(end)) {
      const nodes = nodesAfter($(end));
      (nodes.length ? nodes[nodes.length - 1] : $(end)).after(fig);
    }
  });
  Object.entries(WATCH).forEach(([id, items]) => {
    const h = $(id);
    if (!h) return;
    const line = el("p", { className: "watch" }, "Watch:");
    items.forEach(item => line.append(watchLink(...item), ` ${item[2]}`));
    const anchor = nodesAfter(h).find(n => n.tagName === "P" || n.classList.contains("meta-wrap"));
    (anchor || h).after(line);
  });
}

// Search index: one entry per heading
function buildSearch() {
  parts.forEach(p => {
    let ctx = p.title;
    p.section.querySelectorAll("h1, h2, h3, h4").forEach(h => {
      const isCmd = h.parentElement.classList.contains("cmd") && h.tagName === "H3";
      if (h.tagName === "H2") ctx = `${p.title} \u203A ${h.textContent}`;
      if (h.tagName === "H1") ctx = p.title;
      const cmd = isCmd && cmds.find(c => c.id === h.id);
      const label = h.textContent.replace(/ Command$/, "");
      const path = h.tagName === "H1" ? "Jarvis" : h.tagName === "H4" ? `${ctx} \u203A ${h.closest(".cmd")?.querySelector("h3")?.textContent || ""}` : ctx;
      const text = nodesAfter(h, h.tagName !== "H2" || false)
        .filter(n => !["video", "watch"].some(c => n.classList.contains(c)))
        .map(n => n.textContent)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      index.push({ id: h.id, path, label, title: label.toLowerCase(), keys: cmd ? cmd.keys : [], text, level: h.tagName });
    });
  });
  VIDEOS.forEach(v => {
    const fig = $(`video-${v.id}`);
    const p = fig && parts.find(x => x.section.contains(fig));
    if (!p) return;
    index.push({ id: fig.id, path: p.title, label: `Video: ${v.title}`, title: `${v.title} video`.toLowerCase(), keys: [], text: `${v.note} ${v.chapters.map(c => c[1]).join(" ")}`, level: "H4" });
  });
}

// Rank entries: all words must match
function search(query) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const words = tokens.map(t => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(t)}`, "iu"));
  const found = [];
  index.forEach((entry, order) => {
    let score = entry.level === "H4" ? -1 : 0;
    for (let i = 0; i < tokens.length; i++) {
      const inKeys = entry.keys.includes(tokens[i]);
      const inTitle = words[i].test(entry.title);
      const inText = words[i].test(entry.text);
      if (!inKeys && !inTitle && !inText) return;
      score += (inKeys ? 40 : 0) + (inTitle ? 10 : 0) + (inText ? 1 : 0);
    }
    found.push({ entry, score, order });
  });
  found.sort((a, b) => b.score - a.score || a.order - b.order);
  return found.slice(0, 10).map(f => f.entry);
}

// Text around the first match, matches in <mark>
function snippet(entry, query) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${tokens.map(escapeRegex).join("|")})`, "giu");
  const byKey = tokens.some(t => entry.keys.includes(t));
  const at = byKey ? 0 : Math.max(entry.text.search(pattern), 0);
  const start = Math.max(0, at - 50);
  const out = el("div", { className: "hit-text" });
  if (start > 0) out.append("\u2026");
  entry.text.slice(start, start + 150).split(pattern).forEach((piece, i) => {
    out.append(i % 2 ? el("mark", { textContent: piece }) : piece);
  });
  if (start + 150 < entry.text.length) out.append("\u2026");
  return out;
}

function closeSearch() {
  input.value = "";
  box.hidden = true;
}

// Fill the result list
function render() {
  const query = input.value.trim();
  box.replaceChildren();
  box.hidden = !query;
  if (!query) return;
  active = 0;
  const results = search(query);
  if (!results.length) {
    box.append(el("p", { className: "none", textContent: `No results for "${query}".` }));
    return;
  }
  results.forEach((entry, i) => {
    const a = el("a", { href: `#${entry.id}`, className: i ? "hit" : "hit active" });
    a.append(el("div", { className: "hit-head" }, el("span", { className: "badge", textContent: entry.path }), el("strong", { textContent: entry.label })), snippet(entry, query));
    box.append(a);
  });
}

// Move the selected result with the arrow keys
function moveActive(delta) {
  const hits = box.querySelectorAll(".hit");
  if (!hits.length) return;
  hits[active].classList.remove("active");
  active = (active + delta + hits.length) % hits.length;
  hits[active].classList.add("active");
  hits[active].scrollIntoView({ block: "nearest" });
}

// Add copy button to code block
function addCopyButton(pre) {
  const button = el("button", { className: "copy", type: "button", textContent: "Copy" });
  const text = pre.textContent.trimEnd();
  const wrap = el("div", { className: "code-block" });
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = "Copy"), 1500);
  });
  pre.replaceWith(wrap);
  wrap.append(pre, button);
}

// Allow wide tables to scroll
function wrapTable(table) {
  const wrap = el("div", { className: "table-wrap" });
  table.replaceWith(wrap);
  wrap.append(table);
}

// Fetch README and build the page
async function load() {
  try {
    const response = await fetch(README, { cache: "no-cache" });
    if (!response.ok) throw new Error(response.status);
    const text = await response.text();
    // Version shown next to the title (from the README)
    const version = text.match(/Current version:\s*\*\*([\w.]+)\*\*/);
    if (version) document.querySelector(".brand span").textContent = `Jarvis documentation ${version[1]}`;
    content.innerHTML = marked.parse(clean(text));
  } catch (error) {
    content.innerHTML = `<p>Could not load the documentation. <a href="${REPO}#readme">Read it on GitHub</a>.</p>`;
    return;
  }
  addIds();
  fixUrls();
  splitParts();
  parts.forEach(p => content.append(p.section));
  addSeeAlso();
  addVideos();
  parts.forEach(p => content.append(p.section));
  content.querySelectorAll("pre").forEach(addCopyButton);
  content.querySelectorAll("table").forEach(t => t.closest(".table-wrap") || wrapTable(t));
  addHeaderLinks();
  buildTabs();
  buildSidebar();
  buildSearch();
  route();
}

content.addEventListener("click", e => {
  const a = e.target.closest("a[data-video]");
  if (!a) return;
  e.preventDefault();
  $(`video-${a.dataset.video}`).scrollIntoView();
  playAt(players[a.dataset.video], Number(a.dataset.t));
});
menu.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
sidebar.addEventListener("click", e => e.target.closest("a") && setMenu(false));
window.addEventListener("scroll", highlight, { passive: true });
window.addEventListener("hashchange", route);

input.addEventListener("input", render);
input.addEventListener("focus", () => input.value.trim() && render());
input.addEventListener("keydown", e => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    moveActive(e.key === "ArrowDown" ? 1 : -1);
  } else if (e.key === "Enter") {
    e.preventDefault();
    box.querySelectorAll(".hit")[active]?.click();
  } else if (e.key === "Escape") {
    closeSearch();
    input.blur();
  }
});
box.addEventListener("click", closeSearch);
document.addEventListener("click", e => e.target.closest(".search") || (box.hidden = true));
document.addEventListener("keydown", e => {
  if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    e.preventDefault();
    input.focus();
    input.select();
  }
});

load();
