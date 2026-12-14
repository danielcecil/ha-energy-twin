const KINDS = { all: "All", fde: "FDE", community: "Community" };
const $ = (id) => document.getElementById(id);
const script = document.querySelector("script[data-src]");

let projects = [];
let filter = "all";

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k);
  return n;
};
// Content is always inserted as text nodes, never innerHTML.
function safeUrl(u) {
  try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; }
  catch { return null; }
}
const linkEl = (l, prefix = "") => {
  const href = safeUrl(l.url);
  return href ? el("a", { href, target: "_blank", rel: "noopener noreferrer" }, prefix + l.label) : null;
};

/* Split the name into letters so each one can morph on its own (see .name .ch in CSS). */
function splitName(node, text) {
  node.setAttribute("aria-label", text);
  let i = 0;
  // Letters are grouped per word so a line can only break between words.
  node.replaceChildren(...text.split(/\s+/).map((w) => el("span", { class: "word", "aria-hidden": "true" },
    [...w].map((c) => el("span", { class: "ch", style: `--i:${i++}` }, c)))));
}

function card(p, i) {
  const hasCSR = p.challenge || p.solution || p.result;
  const links = (p.links || []).map((l) => linkEl(l, "↗ ")).filter(Boolean);
  return el("article", { class: "card reveal", tabindex: "-1" },
    el("span", { class: "ghost", "aria-hidden": "true" }, p.title),
    el("div", { class: "card-top" },
      el("span", { class: "mono cat" }, `${KINDS[p.kind] || p.kind}${p.year ? " / " + p.year : ""}`),
      p.status ? el("span", { class: "status" }, p.status) : null),
    el("h3", { class: "title" }, p.title),
    p.subtitle ? el("p", { class: "subtitle" }, p.subtitle) : null,
    hasCSR
      ? el("div", { class: "csr" }, [["Challenge", p.challenge], ["Solution", p.solution], ["Result", p.result]]
          .filter(([, t]) => t)
          .map(([label, t], n) => el("div", {},
            el("span", { class: "mono lbl" }, el("b", {}, `0${n + 1}`), label),
            el("p", {}, t))))
      : el("p", { class: "solo-sum" }, p.summary || ""),
    el("div", { class: "card-foot" },
      el("div", { class: "tags" }, (p.tags || []).map((t) => el("span", {}, t))),
      links.length ? el("div", { class: "go" }, links) : null));
}

function render() {
  const shown = projects
    .filter((p) => filter === "all" || p.kind === filter)
    .sort((a, b) => (b.year || "").localeCompare(a.year || ""));
  $("grid").replaceChildren(...shown.map(card));
  // Swap in a fresh counter so the count-up animation replays on every filter change.
  const c = el("span", { class: "count", id: "count", style: `--to:${shown.length}` });
  $("count").replaceWith(c);
  $("filters").replaceChildren(...Object.entries(KINDS).map(([k, label]) => {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": String(k === filter) }, label);
    b.onclick = () => { filter = k; render(); };
    return b;
  }));
}

function fillProfile(pr) {
  document.title = `${pr.name} · Work`;
  splitName($("name"), pr.name);
  $("kicker-text").textContent = pr.kicker || "";
  $("headline").textContent = pr.headline || "";
  $("about").textContent = pr.about || "";
  for (const id of ["me", "foot-name"]) if ($(id)) $(id).textContent = pr.name;
  if ($("foot-links")) $("foot-links").replaceChildren(...pr.links.map((l, i) => [i ? "  ·  " : "", linkEl(l)]).flat());
  if ($("foot-year")) $("foot-year").textContent = `© ${new Date().getFullYear()}${pr.location ? " · " + pr.location : ""}`;
}

function fillTicker(list) {
  const tags = [...new Set(list.flatMap((p) => p.tags || []))];
  if (!$("ticker") || !tags.length) return;
  // Repeat enough to overfill, then duplicate the run so translateX(-50%) loops seamlessly.
  const run = Array.from({ length: Math.max(2, Math.ceil(12 / tags.length)) }, () => tags).flat();
  $("ticker").replaceChildren(...[...run, ...run].map((t) => el("span", { class: "mono" }, t)));
}

/* Cursor-tracked border glow: feed the pointer position to CSS as --mx / --my. */
document.addEventListener("pointermove", (e) => {
  const c = e.target.closest?.(".card");
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty("--mx", `${e.clientX - r.left}px`);
  c.style.setProperty("--my", `${e.clientY - r.top}px`);
}, { passive: true });

async function init() {
  const res = await fetch(script.dataset.src, { cache: "no-cache" });
  if (!res.ok) { $("grid").textContent = "Couldn't load projects."; return; }
  const data = await res.json();
  projects = data.projects || [];
  if (data.profile) fillProfile(data.profile);
  else if ($("name")) splitName($("name"), $("name").textContent);
  fillTicker(projects);
  render();
}
init();
