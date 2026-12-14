const KINDS = { all: "All", fde: "FDE work", community: "Community" };
const $ = (id) => document.getElementById(id);
const script = document.currentScript || document.querySelector("script[data-src]");
const isPrivate = script.dataset.private === "true";

let projects = [];
let filter = "all";

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null) n.append(k);
  return n;
};

// Content is always inserted as text nodes, never innerHTML.
function safeUrl(u) {
  try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; }
  catch { return null; }
}
const linkEl = (l) => {
  const href = safeUrl(l.url);
  return href ? el("a", { href, target: "_blank", rel: "noopener noreferrer" }, l.label) : null;
};

function card(p) {
  const links = (p.links || []).map(linkEl);
  return el("article", { class: "card" + (isPrivate ? " private" : "") },
    el("div", { class: "meta" },
      el("span", { class: "badge" }, KINDS[p.kind] || p.kind),
      isPrivate ? el("span", { class: "badge priv" }, "Private") : null,
      p.year ? el("span", {}, p.year) : null),
    el("h3", {}, p.title),
    p.role ? el("p", { class: "role" }, p.role) : null,
    el("p", {}, p.summary),
    el("div", { class: "tags" }, (p.tags || []).map((t) => el("span", {}, t))),
    links.some(Boolean) ? el("div", {}, links) : null);
}

function render() {
  const shown = projects
    .filter((p) => filter === "all" || p.kind === filter)
    .sort((a, b) => (b.year || "").localeCompare(a.year || ""));
  $("grid").replaceChildren(...shown.map(card));
  $("filters").replaceChildren(...Object.entries(KINDS).map(([k, label]) => {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": String(k === filter) }, label);
    b.onclick = () => { filter = k; render(); };
    return b;
  }));
}

async function init() {
  const res = await fetch(script.dataset.src, { cache: "no-cache" });
  if (!res.ok) { $("grid").textContent = "Couldn't load projects."; return; }
  const data = await res.json();
  projects = data.projects;
  const profile = data.profile;
  if (profile) {
    document.title = `${profile.name} · Portfolio`;
    $("name").textContent = profile.name;
    $("headline").textContent = profile.headline;
    $("about").textContent = profile.about;
    $("links").replaceChildren(...profile.links.map(linkEl));
    $("year").textContent = `© ${new Date().getFullYear()} ${profile.name}`;
  } else {
    $("year").textContent = `© ${new Date().getFullYear()}`;
  }
  render();
}
init();
