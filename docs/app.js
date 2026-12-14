const KINDS = { all: "All", fde: "FDE work", community: "Community" };
const $ = (id) => document.getElementById(id);
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

let publicProjects = [];
let privateProjects = [];
let filter = "all";

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else n.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) n.append(k);
  return n;
};

// All content is inserted as text nodes, never innerHTML, so project data can't inject markup.
function safeUrl(u) {
  try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; }
  catch { return null; }
}

function card(p, isPrivate) {
  const links = (p.links || []).map((l) => {
    const href = safeUrl(l.url);
    return href ? el("a", { href, target: "_blank", rel: "noopener noreferrer" }, l.label) : null;
  });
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
  const all = [
    ...privateProjects.map((p) => ({ p, priv: true })),
    ...publicProjects.map((p) => ({ p, priv: false })),
  ].filter(({ p }) => filter === "all" || p.kind === filter)
   .sort((a, b) => (b.p.year || "").localeCompare(a.p.year || ""));
  $("grid").replaceChildren(...all.map(({ p, priv }) => card(p, priv)));

  $("filters").replaceChildren(...Object.entries(KINDS).map(([k, label]) => {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": String(k === filter) }, label);
    b.onclick = () => { filter = k; render(); };
    return b;
  }));
}

async function decrypt(code, blob) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64(blob.salt), iterations: blob.iter, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(blob.iv) }, key, b64(blob.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

async function tryUnlock(code) {
  const msg = $("msg"), btn = document.querySelector("#unlock button");
  msg.className = "msg"; msg.textContent = "Checking…"; btn.disabled = true;
  try {
    const res = await fetch("private.enc.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("none");
    const data = await decrypt(code, await res.json());
    privateProjects = data.projects || [];
    sessionStorage.setItem("pcode", code);
    $("vault").classList.add("open");
    $("unlock").hidden = true; $("relock").hidden = false;
    msg.textContent = `Unlocked ${privateProjects.length} private project${privateProjects.length === 1 ? "" : "s"}.`;
    $("code").value = "";
    render();
    return true;
  } catch {
    msg.className = "msg err";
    msg.textContent = "That code didn't work.";
    return false;
  } finally { btn.disabled = false; }
}

function relock() {
  privateProjects = [];
  sessionStorage.removeItem("pcode");
  $("vault").classList.remove("open");
  $("unlock").hidden = false; $("relock").hidden = true; $("msg").textContent = "";
  render();
}

async function init() {
  const { profile, projects } = await (await fetch("projects.json")).json();
  publicProjects = projects;
  document.title = `${profile.name} · Portfolio`;
  $("name").textContent = profile.name;
  $("headline").textContent = profile.headline;
  $("about").textContent = profile.about;
  $("links").replaceChildren(...profile.links.map((l) => {
    const href = safeUrl(l.url);
    return href ? el("a", { href, target: "_blank", rel: "noopener noreferrer" }, l.label) : null;
  }));
  $("year").textContent = `© ${new Date().getFullYear()} ${profile.name}`;
  render();

  $("unlock").addEventListener("submit", (e) => { e.preventDefault(); tryUnlock($("code").value.trim()); });
  $("relock").onclick = relock;

  // Shareable link: https://you.github.io/repo/#code=YOURCODE  (fragments are never sent to the server)
  const m = location.hash.match(/^#code=(.+)$/);
  if (m) {
    history.replaceState(null, "", location.pathname + location.search);
    await tryUnlock(decodeURIComponent(m[1]));
  } else if (sessionStorage.getItem("pcode")) {
    await tryUnlock(sessionStorage.getItem("pcode"));
  }
}
init();
