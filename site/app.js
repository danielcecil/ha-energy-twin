const KINDS = { all: "All", fde: "FDE", community: "Community" };
const $ = (id) => document.getElementById(id);
const script = document.querySelector("script[data-src]");
const NS = "http://www.w3.org/2000/svg";

let projects = [];
let filter = "all";

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const k of kids.flat(Infinity)) if (k != null) n.append(k);
  return n;
};
// Content is always inserted as text nodes, never innerHTML.
function safeUrl(u) {
  try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; }
  catch { return null; }
}
const linkEl = (l, arrow = "") => {
  const href = safeUrl(l.url);
  return href ? el("a", { href, target: "_blank", rel: "noopener noreferrer" }, arrow + l.label) : null;
};

// Deterministic "stamp" glyph: a mirrored 7x7 pattern seeded by the project title,
// so every project gets its own mark without needing any image.
function glyph(seedText) {
  let h = 2166136261;
  for (const ch of seedText) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 72 72");
  svg.setAttribute("class", "glyph");
  svg.setAttribute("aria-hidden", "true");
  const add = (tag, a) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); svg.append(n); };
  add("rect", { class: "frame", x: .5, y: .5, width: 71, height: 71 });
  const cell = 9, off = 4.5;
  for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) {
    if (rnd() < .52) continue;
    for (const cc of c === 3 ? [3] : [c, 6 - c])
      add("rect", { class: "c", x: off + cc * cell, y: off + r * cell, width: cell, height: cell });
  }
  return svg;
}

function entry(p, i) {
  const links = (p.links || []).map((l) => linkEl(l, "↗ "));
  const dl = el("dl", { class: "spec" },
    p.role ? [el("dt", {}, "Role"), el("dd", {}, p.role)] : null,
    el("dt", {}, "Type · Year"),
    el("dd", {}, el("span", { class: "kind" }, KINDS[p.kind] || p.kind), p.year || ""),
    (p.tags || []).length ? [el("dt", {}, "Stack"), el("dd", {}, p.tags.join(", "))] : null);
  const li = el("li", { class: "entry", style: `animation-delay:${Math.min(i, 8) * 60}ms` },
    el("span", { class: "num" }, String(i + 1).padStart(2, "0")),
    glyph(p.title),
    el("div", { class: "body" },
      el("h3", {}, p.title),
      el("p", { class: "sum" }, p.summary),
      links.some(Boolean) ? el("div", { class: "go" }, links) : null),
    dl);
  return li;
}

function render() {
  const shown = projects
    .filter((p) => filter === "all" || p.kind === filter)
    .sort((a, b) => (b.year || "").localeCompare(a.year || ""));
  $("grid").replaceChildren(...shown.map(entry));
  $("count").textContent = `(${String(shown.length).padStart(2, "0")})`;
  $("filters").replaceChildren(...Object.entries(KINDS).map(([k, label]) => {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": String(k === filter) }, label);
    b.onclick = () => { filter = k; render(); };
    return b;
  }));
}

function fillProfile(pr) {
  document.title = `${pr.name} · Portfolio`;
  // Last word of the name in the accent italic.
  const parts = pr.name.split(" "), last = parts.pop();
  $("name").replaceChildren(parts.length ? parts.join(" ") + " " : "", el("em", {}, last));
  $("about").textContent = pr.about;
  if (pr.now) $("now").replaceChildren(
    el("dt", {}, "Now"), ...pr.now.map((t) => el("dd", {}, t)),
    el("dt", {}, "Elsewhere"),
    el("dd", {}, pr.links.map((l, i) => [i ? " · " : "", linkEl(l)])));
  $("who").textContent = pr.name;
  if ($("foot") && !document.body.classList.contains("private")) $("foot").textContent = `© ${new Date().getFullYear()} ${pr.name}` + (pr.location ? ` · ${pr.location}` : "");
}

async function init() {
  $("year").textContent = new Date().getFullYear();
  const res = await fetch(script.dataset.src, { cache: "no-cache" });
  if (!res.ok) { $("grid").textContent = "Couldn't load projects."; return; }
  const data = await res.json();
  projects = data.projects;
  if (data.profile) fillProfile(data.profile);
  render();
}
init();
