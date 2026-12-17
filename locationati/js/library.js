/* Location library: the real LOCATIONATY location list (js/library-data.js),
   browsable by type, availability and price, with a request form that
   creates a lead in Ops. Route: #/library */

window.LIB = (() => {
"use strict";
let A, refocus = false;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GI = {
  homes: ic('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  apartments: ic('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>'),
  chalets: ic('<path d="M2 20h20"/><path d="M4 20V11l8-6 8 6v9"/><path d="M9 20v-5h6v5"/><path d="M17 5v3"/>'),
  outdoors: ic('<path d="M3 19c3-4 5-6 9-6s6 2 9 6"/><circle cx="17" cy="6" r="2.5"/><path d="M7 13l2-4 2 4"/>'),
  food: ic('<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 0-3 3-3 6s1 3 3 3v9"/>'),
  work: ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'),
  public: ic('<path d="M3 21h18M5 21V10M19 21V10M9 21v-7M15 21v-7"/><path d="M2 10l10-6 10 6z"/>'),
  sport: ic('<circle cx="12" cy="12" r="9"/><path d="M12 3a15 15 0 0 0 0 18M3 12h18"/>')
};
const AV = { both: "Weekdays & weekends", weekdays: "Weekdays", weekends: "Weekends" };
const sar = (n) => "SAR " + Number(n).toLocaleString("en-US");
const priceText = (l) => l.lo == null ? "Price on request" : l.lo === l.hi ? `${sar(l.lo)}` : `${sar(l.lo)}–${Number(l.hi).toLocaleString("en-US")}`;

function card(l) {
  return `<button type="button" class="lib-card" data-rn="${esc(l.rn)}" style="--g:var(--lib-${l.group})">
    <span class="lib-ic">${GI[l.group]}</span>
    <span class="lib-rn mono">RN ${esc(l.rn)}</span>
    <b class="lib-name">${esc(l.name)}</b>
    <span class="lib-type">${esc(l.type)}</span>
    <span class="lib-foot"><span class="lib-price ${l.lo == null ? "muted" : ""}">${priceText(l)}${l.lo != null ? `<small> / day</small>` : ""}</span>${l.avail ? `<span class="lib-av">${AV[l.avail]}</span>` : ""}</span>
  </button>`;
}

function page(m, q) {
  A.setTitle(A.t("Full location list"));
  const s = { g: q.get("g") || "", q: q.get("q") || "", av: q.get("av") || "", priced: q.get("priced") === "1", sort: q.get("sort") || "rn" };
  const counts = Object.fromEntries(Object.keys(LIBRARY_GROUPS).map((k) => [k, LIBRARY.filter((l) => l.group === k).length]));
  let list = LIBRARY.slice();
  if (s.g) list = list.filter((l) => l.group === s.g);
  if (s.av) list = list.filter((l) => l.avail === "both" || l.avail === s.av);
  if (s.priced) list = list.filter((l) => l.lo != null);
  const rnQ = s.q.trim().match(/^rn\s*#?\s*(\d+)$/i); // "RN 12" as printed on the card means that one location
  if (rnQ) list = list.filter((l) => l.rn === rnQ[1]);
  else if (s.q) { const w = s.q.toLowerCase().split(/\s+/).filter(Boolean); list = list.filter((l) => { const h = `${l.rn} ${l.name} ${l.type} ${LIBRARY_GROUPS[l.group]}`.toLowerCase(); return w.every((x) => h.includes(x)); }); }
  if (s.sort === "price") list.sort((a, b) => (a.lo ?? 1e9) - (b.lo ?? 1e9));
  else if (s.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  const priced = LIBRARY.filter((l) => l.lo != null);
  const types = new Set(LIBRARY.map((l) => l.type)).size;

  A.view.innerHTML = `<div class="wrap lib" style="padding-bottom:96px">
    <div class="page-head lib-head">
      <span class="label">${A.t("Full location list")}</span>
      <h1 style="margin-top:6px">${LIBRARY.length} locations, already on file</h1>
      <p>Every location here has been scouted by the LOCATIONATY team and has a reference number (RN). Ask for any RN and we send photos, availability and a quote, usually the same day.</p>
      <div class="lib-stats">
        <div><b data-count="${LIBRARY.length}">${LIBRARY.length}</b><span>locations</span></div>
        <div><b data-count="${types}">${types}</b><span>location types</span></div>
        <div><b>${sar(Math.min(...priced.map((l) => l.lo)))}</b><span>lowest day rate</span></div>
      </div>
    </div>
    <nav class="lib-groups" aria-label="Location types">
      <a href="${link({ ...s, g: "" })}" class="${!s.g ? "on" : ""}"${!s.g ? ' aria-current="page"' : ""}>All <span class="mono">${LIBRARY.length}</span></a>
      ${Object.entries(LIBRARY_GROUPS).map(([k, lb]) => `<a href="${link({ ...s, g: k })}" class="${s.g === k ? "on" : ""}"${s.g === k ? ' aria-current="page"' : ""} style="--g:var(--lib-${k})">${GI[k]}${esc(lb)} <span class="mono">${counts[k]}</span></a>`).join("")}
    </nav>
    <form class="lib-tools" id="libForm">
      <input type="search" name="q" value="${esc(s.q)}" placeholder="Search name, type or RN…" aria-label="Search the library">
      <select name="av" aria-label="Availability"><option value="">Any day</option><option value="weekdays" ${s.av === "weekdays" ? "selected" : ""}>Weekdays</option><option value="weekends" ${s.av === "weekends" ? "selected" : ""}>Weekends</option></select>
      <select name="sort" aria-label="Sort"><option value="rn">Sort: RN</option><option value="price" ${s.sort === "price" ? "selected" : ""}>Sort: price</option><option value="name" ${s.sort === "name" ? "selected" : ""}>Sort: name</option></select>
      <label class="check small"><input type="checkbox" name="priced" value="1" ${s.priced ? "checked" : ""}> With a day rate</label>
    </form>
    <p class="muted small" style="margin:6px 0 16px">${list.length} of ${LIBRARY.length} shown</p>
    <div class="lib-grid">${list.map(card).join("") || `<p class="muted">No locations match. Try fewer filters.</p>`}</div>
  </div>`;

  const f = A.$("#libForm");
  let tm;
  const apply = () => { if (!f.isConnected) return; const d = new FormData(f); refocus = document.activeElement === f.q; A.goQuiet(link({ ...s, q: d.get("q").trim(), av: d.get("av"), sort: d.get("sort"), priced: d.get("priced") === "1" })); };
  if (refocus) { refocus = false; f.q.focus(); f.q.setSelectionRange(f.q.value.length, f.q.value.length); }
  f.addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  f.addEventListener("change", (e) => { if (e.target !== f.q) apply(); }); // the search box updates as you type; its "change" fires on blur, mid-redraw
  f.q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(apply, 250); });
  A.$$(".lib-card").forEach((b) => b.addEventListener("click", () => request(LIBRARY.find((l) => l.rn === b.dataset.rn))));
}
const link = (s) => { const p = new URLSearchParams(); if (s.g) p.set("g", s.g); if (s.q) p.set("q", s.q); if (s.av) p.set("av", s.av); if (s.priced) p.set("priced", "1"); if (s.sort && s.sort !== "rn") p.set("sort", s.sort); const qs = p.toString(); return "#/library" + (qs ? "?" + qs : ""); };

/* Request a location by RN: becomes a lead in Ops → Leads. */
function request(l) {
  const md = document.createElement("div");
  md.className = "modal"; md.id = "libModal";
  md.innerHTML = `<div class="modal-card lib-modal" role="dialog" aria-modal="true" aria-labelledby="libT" style="--g:var(--lib-${l.group})">
    <header><span class="lib-ic">${GI[l.group]}</span><div><span class="lib-rn mono">RN ${esc(l.rn)} · ${esc(l.type)}</span><h2 id="libT">${esc(l.name)}</h2></div><button type="button" class="lib-x" aria-label="Close">×</button></header>
    <div class="lib-facts"><div><span>Day rate</span><b>${priceText(l)}</b></div><div><span>Available</span><b>${l.avail ? AV[l.avail] : "Ask us"}</b></div><div><span>Photos</span><b>On request</b></div></div>
    <form class="form" id="libReq" novalidate style="max-width:none;gap:12px">
      <div class="row2"><div class="field"><label for="lrN">Your name</label><input id="lrN" name="name" autocomplete="name" required><span class="err">Your name, please.</span></div>
      <div class="field"><label for="lrC">Company</label><input id="lrC" name="company" autocomplete="organization"></div></div>
      <div class="row2"><div class="field"><label for="lrP">Phone or email</label><input id="lrP" name="contact" required><span class="err">How can we reach you?</span></div>
      <div class="field"><label for="lrD">Shoot date</label><input id="lrD" name="date" type="date"></div></div>
      <div class="field"><label for="lrM">What are you shooting? <span class="opt">(optional)</span></label><textarea id="lrM" name="notes" rows="2" placeholder="e.g. TV ad, 20 crew, one day, need parking"></textarea></div>
      <button class="btn btn-ink" type="submit">Request photos & quote</button>
    </form>
  </div>`;
  document.body.appendChild(md);
  const opener = document.activeElement;
  const close = () => { md.remove(); document.removeEventListener("keydown", onKey); if (opener && opener.isConnected) opener.focus(); };
  const onKey = (e) => {
    if (e.key === "Escape") close();
    if (e.key !== "Tab") return; // keep keyboard focus inside the dialog
    const f = [...md.querySelectorAll("button, input, textarea, select, a[href]")].filter((x) => !x.disabled && x.offsetParent);
    if (!f.length) return;
    if (!md.contains(document.activeElement)) { e.preventDefault(); f[0].focus(); }
    else if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };
  document.addEventListener("keydown", onKey);
  md.addEventListener("click", (e) => { if (e.target === md || e.target.closest(".lib-x")) close(); });
  const f = md.querySelector("#libReq");
  f.name.focus();
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    const okN = !!d.name.trim(), okC = !!d.contact.trim();
    f.name.closest(".field").classList.toggle("invalid", !okN); f.contact.closest(".field").classList.toggle("invalid", !okC);
    if (!okN || !okC) return;
    const isEmail = /@/.test(d.contact);
    const ref = `LIB-${String(Date.now()).slice(-6)}`;
    const leads = A.getLeads();
    leads.unshift({ ref, created: new Date().toISOString().slice(0, 16), stage: "New", type: "Location", name: d.name.trim(), company: d.company.trim() || "Independent", email: isEmail ? d.contact.trim() : "", phone: isEmail ? "" : d.contact.trim(), production: d.notes.trim() || "—", dates: d.date || "Flexible", crew: 0, locations: [], notes: `Library request: RN ${l.rn} — ${l.name} (${l.type}). ${d.notes.trim()}`, owner: null, next: `Send photos + quote for RN ${l.rn}`, due: A.TODAY, fresh: true });
    A.saveLeads(leads);
    md.querySelector(".modal-card").innerHTML = `<div class="lib-done"><span class="lib-ic">${GI[l.group]}</span><h2>Request sent</h2><p class="muted">We'll send photos and a quote for <b>RN ${esc(l.rn)}</b> to ${esc(d.contact.trim())}. Reference <span class="mono">${ref}</span>.</p><button type="button" class="btn lib-x">Done</button></div>`;
  });
}

/* Home page teaser. */
function homeSection() {
  const top = Object.keys(LIBRARY_GROUPS);
  return `<section class="section-tight wrap rule-top">
    <div class="section-head"><div><h2>${A.t("The full location list")}</h2><p>${LIBRARY.length} scouted locations on file, from villas and farms to hospitals and malls. Ask for any RN.</p></div><a class="link arrow" href="#/library">Browse all ${LIBRARY.length}</a></div>
    <div class="lib-groups lib-home">${top.map((k) => `<a href="#/library?g=${k}" style="--g:var(--lib-${k})">${GI[k]}${esc(LIBRARY_GROUPS[k])} <span class="mono">${LIBRARY.filter((l) => l.group === k).length}</span></a>`).join("")}</div>
  </section>`;
}

function init(api) {
  A = api;
  A.routes.unshift([/^\/library$/, page]);
}
return { init, homeSection };
})();
