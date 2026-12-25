/* LOCATIONATY marketplace: supplier portal (#/portal), public marketplace
   (#/market, #/item/…, #/supplier/…) and the Ops → Marketplace tab.
   Loaded before app.js; app.js calls MARKET.init() with its helpers. */

window.MARKET = (() => {
"use strict";
let A; // helpers handed over by app.js
const esc = (s) => A.esc(s);
const K = { vendors: "loc_mk_vendors_v1", items: "loc_mk_items_v1", settings: "loc_mk_settings_v1", reqs: "loc_mk_requests_v1", session: "loc_mk_session" };
const clone = (o) => JSON.parse(JSON.stringify(o));
const CAT_KEYS = Object.keys(MARKET_CATS);
/* Added by other modules (calendar, jobs, reliability…):
   portalTabs: { key, label, icon, count(v), render(main, v, q, sub) } — extra Supplier studio pages
   itemHooks: { html(item), wire(item, form) } — extra blocks in a listing's booking panel
   rank(vendorId): ordering weight; suppliers with a lower score are listed lower */
const hooks = { portalTabs: [], itemHooks: [], rank: () => 0, bookable: () => true };

/* ---------- Storage ---------- */
/* LIVE = Supabase backend (js/live.js + js/config.js). Otherwise demo data in browser storage. */
const isLive = () => !!(window.LIVE && LIVE.enabled);
const getVendors = () => isLive() ? LIVE.get("vendors") : A.store.get(K.vendors, null) || clone(SEED_VENDORS);
const saveVendors = (v) => isLive() ? LIVE.save("vendors", v) : A.store.set(K.vendors, v);
const getItems = () => isLive() ? LIVE.get("items") : A.store.get(K.items, null) || clone(SEED_ITEMS);
const saveItems = (v) => { if (isLive()) return LIVE.save("items", v); if (!A.store.set(K.items, v)) A.toast("This browser's demo storage is full — remove some photos"); };
const liveSettings = () => {
  const d = clone(MARKET_DEFAULT_SETTINGS), s = LIVE.settings();
  if (s) return { ...d, ...s, markup: { ...d.markup, ...s.markup }, review: { ...d.review, ...s.review } };
  // Not an admin: prices from the database already include the fee, so don't add it again.
  const f = LIVE.flags() || {};
  return { ...d, markupOn: false, round: 1, review: { ...d.review, ...(f.review || {}) }, showSupplierClientPrice: !!f.showSupplierClientPrice };
};
const getSettings = () => { if (isLive()) return liveSettings(); const s = A.store.get(K.settings, null); const d = clone(MARKET_DEFAULT_SETTINGS); return s ? { ...d, ...s, markup: { ...d.markup, ...s.markup }, review: { ...d.review, ...s.review } } : d; };
const saveSettings = (s) => isLive() ? LIVE.saveSettings(s) : A.store.set(K.settings, s);
const SEED_REQS = demoDates([
  { ref: "MKT-2611-1042", item: "ITM-1001", vendor: "V-101", created: "2026-11-02T11:20", from: "2026-11-12", to: "2026-11-13", qty: 1, name: "Reem K.", company: "Sadu Productions", notes: "Pharma spot. Need a second body as backup if you have one.", status: "New" },
  { ref: "MKT-2611-1077", item: "ITM-1009", vendor: "V-101", created: "2026-11-01T09:02", from: "2026-11-20", to: "2026-11-20", qty: 1, name: "Faisal A.", company: "Wadi Films", notes: "Desert road aerials, sunrise.", status: "Accepted" },
  { ref: "MKT-2611-1101", item: "ITM-2001", vendor: "V-102", created: "2026-11-02T16:45", from: "2026-11-12", to: "2026-11-13", qty: 45, name: "Reem K.", company: "Sadu Productions", notes: "45 crew, lunch at 13:00 both days.", status: "New" },
  { ref: "MKT-2611-1120", item: "ITM-3002", vendor: "V-103", created: "2026-11-03T08:30", from: "2026-11-20", to: "2026-11-24", qty: 1, name: "Faisal A.", company: "Wadi Films", notes: "Lead role audition for a period series (1987).", status: "New" },
  { ref: "MKT-2611-1133", item: "ITM-3010", vendor: "V-103", created: "2026-11-03T10:10", from: "2026-11-15", to: "2026-11-15", qty: 25, name: "Omar H.", company: "Independent", notes: "Music video, café crowd, evening.", status: "New" },
  { ref: "MKT-2611-1150", item: "ITM-4001", vendor: "V-104", created: "2026-11-02T13:00", from: "2026-11-12", to: "2026-11-13", qty: 1, name: "Reem K.", company: "Sadu Productions", notes: "", status: "New" }
]);
const getReqs = () => isLive() ? LIVE.get("reqs") : A.store.get(K.reqs, null) || clone(SEED_REQS);
const saveReqs = (v) => isLive() ? LIVE.save("reqs", v) : A.store.set(K.reqs, v);
/* The person to greet: a team member's own name, or the contact unless it is just the company name again. */
const personName = (v) => { const n = String((v.member ? v.name : v.contact) || "").trim(); return n && n.toLowerCase() !== String(v.company || "").trim().toLowerCase() ? n.split(" ")[0] : ""; };
const vendorOf = (id) => getVendors().find((v) => v.id === id);
const itemOf = (id) => getItems().find((i) => i.id === id);
const me = () => { if (isLive()) return LIVE.me(); const id = A.store.get(K.session, null); return id ? vendorOf(id) : null; };
const signIn = (id) => isLive() ? LIVE.actAs(id) : A.store.set(K.session, id);
const signOut = () => { try { localStorage.removeItem(K.session); } catch {} };
const isPublic = (i) => i.status === "live" && (vendorOf(i.vendor)?.status || "Active") === "Active" && hooks.bookable(i.vendor);
let idSeq = 0;
/* Live: the browser only sees some rows (active suppliers, its own), so the next number in the list could
   belong to a hidden one. Use the time plus random digits instead (digits only: routes match V-123…). */
const rnd = (n) => { const a = new Uint32Array(1); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : (a[0] = Math.floor(Math.random() * 4294967295)); return String(a[0] % 10 ** n).padStart(n, "0"); };
const nextId = (prefix, list, start) => isLive() ? `${prefix}-${Date.now()}${String(idSeq++ % 100).padStart(2, "0")}${rnd(4)}` : `${prefix}-${Math.max(start, ...list.map((x) => +String(x.id).split("-")[1] || 0)) + 1}`;
const mkRef = () => { const d = new Date(); return `MKT-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`; };

/* ---------- Pricing: supplier rate + LOCATIONATY service fee ---------- */
/* Live, signed in as a supplier: their own listings hold their own rate, so the fee comes from supplier_fee(). */
const ownFee = (item) => { const f = isLive() && !LIVE.isAdmin() && LIVE.fee(); return f && f.vendor === item.vendor ? f : null; };
function feePct(item) {
  const own = ownFee(item); if (own) return +own.pct || 0;
  const s = getSettings(); if (!s.markupOn) return 0;
  const v = vendorOf(item.vendor);
  return v && v.markup !== null && v.markup !== "" && v.markup !== undefined ? +v.markup : +(s.markup[item.cat] || 0);
}
function clientPrice(item) {
  const p = +item.price; if (!p) return null;
  const m = feePct(item); if (!m) return p;
  const r = +(ownFee(item) || getSettings()).round || 1;
  return Math.max(r, Math.round((p * (1 + m / 100)) / r) * r);
}
/* What the supplier gets, the service fee and what the client pays. Empty when Settings keeps the client price private. */
const showsSplit = () => !!getSettings().showSupplierClientPrice && (!isLive() || LIVE.isAdmin() || !!LIVE.fee());
function splitHTML(item, amount) {
  const rate = +amount; if (!(rate > 0) || !showsSplit()) return "";
  const client = clientPriceFor(item, rate), fee = client - rate, pct = feePct(item);
  return `<span class="mk-split"><span>You get <b>${A.fmtSAR(rate)}</b></span><span>${Math.abs(fee - rate * pct / 100) < 0.01 && pct ? `Service fee (${pct}%)` : "Service fee"} <b>${A.fmtSAR(fee)}</b></span><span>Client price <b>${A.fmtSAR(client)}</b></span></span>`;
}
const per = (u) => u ? `<span class="muted">/ ${esc(u)}</span>` : "";
const priceHTML = (item, mode) => {
  const p = mode === "supplier" ? +item.price : clientPrice(item);
  return p ? `${A.fmtSAR(p)} ${per(item.unit)}` : `<span class="muted">Price on request</span>`;
};
const isMinor = (cat, subtype, age) => !!(MARKET_CATS[cat].minors?.includes(subtype) || (MARKET_CATS[cat].person && age !== "" && age != null && +age < 18));

/* ---------- Icons + photo placeholders ---------- */
const P = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  camera: P('<rect x="5" y="14" width="28" height="20" rx="2"/><path d="M33 20l10-5v18l-10-5"/><circle cx="14" cy="24" r="4"/>'),
  lens: P('<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="3"/>'),
  light: P('<rect x="10" y="6" width="28" height="18" rx="1"/><path d="M14 10h20M14 14h20M14 18h20M24 24v8M14 42l10-10 10 10"/>'),
  tripod: P('<rect x="16" y="6" width="16" height="10" rx="1"/><path d="M24 16v6M24 22L12 42M24 22l12 20M24 22v20"/>'),
  mic: P('<rect x="18" y="6" width="12" height="20" rx="6"/><path d="M12 22a12 12 0 0 0 24 0M24 34v8M17 42h14"/>'),
  monitor: P('<rect x="6" y="10" width="36" height="22" rx="1"/><path d="M18 40h12M24 32v8"/>'),
  drone: P('<rect x="18" y="20" width="12" height="8" rx="2"/><path d="M18 22l-8-6M30 22l8-6M18 26l-8 6M30 26l8 6"/><path d="M4 16h12M32 16h12M4 32h12M32 32h12"/>'),
  battery: P('<rect x="8" y="14" width="28" height="20" rx="2"/><path d="M36 20h4v8h-4M22 18l-4 7h8l-4 7"/>'),
  food: P('<path d="M4 34V16h24v18M28 22h8l6 6v6H28"/><circle cx="12" cy="36" r="3"/><circle cx="34" cy="36" r="3"/><path d="M10 22h12M10 27h8"/>'),
  coffee: P('<path d="M10 18h22v12a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z"/><path d="M32 22h3a4 4 0 0 1 0 8h-3M16 6v6M22 6v6M28 6v6"/>'),
  tent: P('<path d="M4 40L24 8l20 32zM24 8v32M18 40l6-12 6 12"/>'),
  table: P('<path d="M6 18h36M12 18v20M36 18v20M6 18l4-6h28l4 6"/>'),
  power: P('<rect x="6" y="12" width="36" height="24" rx="2"/><path d="M26 16l-6 9h8l-6 9"/>'),
  door: P('<rect x="12" y="6" width="24" height="36" rx="1"/><circle cx="30" cy="25" r="1.5"/>'),
  fan: P('<circle cx="24" cy="24" r="3"/><path d="M24 21c0-8 4-13 9-11s0 10-9 11M27 24c8 0 13 4 11 9s-10 0-11-9M24 27c0 8-4 13-9 11s0-10 9-11M21 24c-8 0-13-4-11-9s10 0 11 9"/>'),
  radio: P('<rect x="14" y="12" width="20" height="30" rx="2"/><path d="M20 12V4M19 20h10M19 25h10M19 30h10"/>'),
  build: P('<path d="M6 42h36M10 42V22l14-12 14 12v20M20 42V30h8v12"/>'),
  shield: P('<path d="M24 4l16 6v12c0 10-7 17-16 22C15 39 8 32 8 22V10z"/><path d="M17 24l5 5 9-10"/>'),
  sparkle: P('<path d="M24 6v10M24 32v10M6 24h10M32 24h10M12 12l6 6M30 30l6 6M36 12l-6 6M18 30l-6 6"/>'),
  caravan: P('<path d="M4 34V12h32a6 6 0 0 1 6 6v16zM42 30h4"/><rect x="10" y="17" width="10" height="7"/><rect x="26" y="17" width="6" height="17"/><circle cx="16" cy="36" r="3"/>'),
  van: P('<path d="M4 34V12h26l10 10v12z"/><path d="M30 12v10h10M8 17h18"/><circle cx="12" cy="36" r="3"/><circle cx="34" cy="36" r="3"/>'),
  car: P('<path d="M4 32v-6l5-10h30l5 10v6z"/><path d="M9 26h30"/><circle cx="13" cy="34" r="3"/><circle cx="35" cy="34" r="3"/>'),
  jeep: P('<path d="M4 32V18l4-8h22l4 8h10v14z"/><path d="M8 18h26"/><circle cx="12" cy="34" r="4"/><circle cx="36" cy="34" r="4"/>'),
  truck: P('<rect x="4" y="10" width="26" height="22"/><path d="M30 18h8l6 7v7H30"/><circle cx="12" cy="35" r="3"/><circle cx="36" cy="35" r="3"/>'),
  bus: P('<rect x="6" y="6" width="36" height="30" rx="3"/><path d="M6 22h36M14 36v5M34 36v5"/><circle cx="14" cy="29" r="2"/><circle cx="34" cy="29" r="2"/>'),
  bike: P('<circle cx="10" cy="32" r="7"/><circle cx="38" cy="32" r="7"/><path d="M10 32l9-14h10l9 14M19 18h-4M29 18l-6 14"/>'),
  person: P('<circle cx="24" cy="15" r="8"/><path d="M8 44c1.5-10 8-15 16-15s14.5 5 16 15"/>'),
  child: P('<circle cx="24" cy="19" r="6"/><path d="M13 44c1-7 5.5-11 11-11s10 4 11 11"/>'),
  group: P('<circle cx="16" cy="16" r="6"/><circle cx="32" cy="16" r="6"/><path d="M4 42c1-8 6-12 12-12s11 4 12 12M24 34c2-3 5-4 8-4 6 0 11 4 12 12"/>'),
  box: P('<path d="M6 14l18-8 18 8v20l-18 8-18-8z"/><path d="M6 14l18 8 18-8M24 22v20"/>')
};
const SUB_ICON = {
  "Full camera package": "camera", "Camera body": "camera", "Lens / lens set": "lens", "Lighting": "light", "Grip & support": "tripod", "Audio": "mic", "Monitoring": "monitor", "Drone": "drone", "Power & batteries": "battery",
  "Catering truck": "food", "Craft service / coffee": "coffee", "Tents & shade": "tent", "Tables & chairs": "table", "Generator": "power", "Portable toilets": "door", "Air cooling": "fan", "Walkie-talkies": "radio", "Set construction": "build", "Security": "shield", "Cleaning & waste": "sparkle",
  "Women": "person", "Men": "person", "Seniors (60+)": "person", "Girls (8–17)": "child", "Boys (8–17)": "child", "Kids (0–7)": "child", "Extras / crowd group": "group",
  "Vanity caravan": "caravan", "Makeup / wardrobe caravan": "caravan", "Toilet trailer": "caravan", "Crew van / minibus": "van", "Picture car (on camera)": "car", "4×4 / desert vehicle": "jeep", "Grip & lighting truck": "truck", "Camera / tracking car": "car", "Bus": "bus", "Motorbike": "bike"
};
const CAT_ICON = { cameras: "camera", production: "tent", casting: "person", crew: "camera", vehicles: "caravan" };
function thumb(item, opts = {}) {
  const ph = item.photos && item.photos[0];
  if (ph) return `<img src="${esc(A.IMG(ph, opts.small ? 200 : 600))}" alt="${esc(item.title)}" loading="lazy" decoding="async">`;
  const cat = MARKET_CATS[item.cat] || MARKET_CATS.cameras;
  if (item.f?.body && window.MANNEQUIN) return `<div class="mk-fig"><span class="mq-load">Loading 3D…</span><img data-fig="${esc(JSON.stringify(item.f.body))}" alt="${esc(item.title)}: physical profile"></div>`;
  return `<div class="mk-ph" style="--acc:${cat.accent}">${ICONS[SUB_ICON[item.subtype] || CAT_ICON[item.cat] || "box"]}${opts.small ? "" : `<span>${esc(cat.person ? "Photo on request" : item.subtype || cat.label)}</span>`}</div>`;
}

/* ---------- Public cards ---------- */
function mkCard(item, mode) {
  const cat = MARKET_CATS[item.cat]; const v = vendorOf(item.vendor);
  const facts = cat.facts(item.f || {}).filter(Boolean).slice(0, 3);
  const minor = isMinor(item.cat, item.subtype, item.f?.age);
  const tag = item.cat === "casting" && minor ? `<span class="badge flat">Guardian consent</span>` : v?.individual ? `<span class="badge flat">Self-listed</span>` : item.f?.onCamera ? `<span class="badge flat">On camera</span>` : item.f?.operator ? `<span class="badge flat">Operator available</span>` : "";
  const href = mode === "preview" ? "" : ` href="#/item/${item.id}"`;
  return `<a class="mk-card"${href}>
    <div class="mk-media ${cat.person ? "tall" : ""}">${thumb(item)}<div class="card-badges">${tag}</div></div>
    <div class="card-body">
      <h3>${esc(item.title || "Untitled")}</h3>
      <div class="area">${esc(item.subtype || cat.label)} · ${esc(v?.company || "")}</div>
      ${facts.length ? `<div class="mk-facts">${facts.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      <div class="mk-price">${priceHTML(item, mode === "supplier" ? "supplier" : "client")}</div>
    </div>
  </a>`;
}

/* ---------- Public: home section ---------- */
function homeSection() {
  const items = getItems().filter(isPublic);
  return `<section class="section-tight wrap rule-top">
    <div class="section-head"><div><h2>Everything else for the shoot</h2><p>Gear, unit base, talent and vehicles from suppliers we work with. One request, one team.</p></div><a class="link arrow" href="#/market">Open the marketplace</a></div>
    <div class="mk-tiles">${CAT_KEYS.map((k) => { const c = MARKET_CATS[k]; const n = items.filter((i) => i.cat === k).length; return `<a class="mk-tile" href="#/market/${k}" style="--acc:${c.accent}"><span class="mk-tile-ic">${ICONS[CAT_ICON[k]]}</span><b>${c.label}</b><span class="muted small">${esc(c.blurb)}</span><span class="mono muted">${n} ${n === 1 ? c.noun : c.nounPl}</span></a>`; }).join("")}</div>
  </section>`;
}

/* ---------- Public: marketplace ---------- */
const HEIGHTS = [["0-149", "Under 150 cm"], ["150-164", "150–164 cm"], ["165-179", "165–179 cm"], ["180-250", "180 cm +"]];
const AGE_BANDS = [["", "Any age"], ["0-7", "0–7"], ["8-12", "8–12"], ["13-17", "13–17"], ["18-30", "18–30"], ["31-45", "31–45"], ["46-60", "46–60"], ["60-120", "60+"]];
function market(m, q) {
  const catKey = m[1] && MARKET_CATS[m[1]] ? m[1] : "";
  const cat = catKey && MARKET_CATS[catKey];
  A.setTitle(cat ? cat.label : "Marketplace");
  const s = { q: q.get("q") || "", sub: q.get("sub") || "", sort: q.get("sort") || "popular", age: q.get("age") || "", look: q.get("look") || "", ht: q.get("ht") || "", build: q.get("build") || "", on: /^\d{4}-\d{2}-\d{2}$/.test(q.get("on") || "") ? q.get("on") : "" };
  const all = getItems().filter(isPublic);
  const tabs = `<nav class="mk-tabs" aria-label="Marketplace categories"><a href="#/market" class="${!catKey ? "on" : ""}">All</a>${CAT_KEYS.map((k) => `<a href="#/market/${k}" class="${catKey === k ? "on" : ""}">${MARKET_CATS[k].label} <span class="mono muted">${all.filter((i) => i.cat === k).length}</span></a>`).join("")}</nav>`;
  const head = `<div class="page-head"><span class="label">Production marketplace</span><h1 style="margin-top:6px">${cat ? esc(cat.label) : "Gear, services, talent and vehicles"}</h1><p>${cat ? esc(cat.blurb) : "Book everything around the location from suppliers LOCATIONATY works with. Prices are per day unless shown otherwise; our team confirms availability with the supplier."}</p>${tabs}</div>`;

  if (!catKey) {
    A.view.innerHTML = `<div class="wrap" style="padding-bottom:96px">${head}
      ${CAT_KEYS.map((k) => { const c = MARKET_CATS[k]; const list = all.filter((i) => i.cat === k).sort((a, b) => hooks.rank(b.vendor) - hooks.rank(a.vendor) || (b.views || 0) - (a.views || 0)).slice(0, 4); return `<section class="section-tight"><div class="section-head"><div><h2>${c.label}</h2><p>${esc(c.blurb)}</p></div><a class="link arrow" href="#/market/${k}">See all ${all.filter((i) => i.cat === k).length}</a></div><div class="mk-grid">${list.map((i) => mkCard(i)).join("") || `<p class="muted">Nothing listed yet.</p>`}</div></section>`; }).join("")}
      ${supplierCTA()}</div>`;
    return;
  }

  let list = all.filter((i) => i.cat === catKey);
  if (s.sub) list = list.filter((i) => i.subtype === s.sub);
  if (s.q) { const w = s.q.toLowerCase().split(/\s+/).filter(Boolean); list = list.filter((i) => { const hay = [i.title, i.subtype, i.desc, vendorOf(i.vendor)?.company, ...Object.values(i.f || {}).flat()].join(" ").toLowerCase(); return w.every((x) => hay.includes(x)); }); }
  if (s.age) { const [lo, hi] = s.age.split("-").map(Number); list = list.filter((i) => +i.f?.age >= lo && +i.f?.age <= hi); }
  if (s.look) list = list.filter((i) => (i.f?.look || []).includes(s.look));
  if (s.ht) { const [lo, hi] = s.ht.split("-").map(Number); list = list.filter((i) => { const h = +(i.f?.body?.height || i.f?.height); return h >= lo && h <= hi; }); }
  if (s.build) list = list.filter((i) => i.f?.body?.build === s.build);
  if (s.on && window.CALENDAR) list = list.filter((i) => { const st = CALENDAR.stateOn({ item_id: i.id }, s.on); return st === "free" || st === "tentative" || (st === "booked" && (+i.qty || 1) > 1); });
  if (s.sort === "low") list.sort((a, b) => (clientPrice(a) || 1e9) - (clientPrice(b) || 1e9));
  else if (s.sort === "high") list.sort((a, b) => (clientPrice(b) || 0) - (clientPrice(a) || 0));
  else if (s.sort === "new") list.sort((a, b) => String(b.created).localeCompare(String(a.created)));
  else list.sort((a, b) => hooks.rank(b.vendor) - hooks.rank(a.vendor) || (b.views || 0) - (a.views || 0));
  const subs = cat.subtypes.filter((x) => all.some((i) => i.cat === catKey && i.subtype === x));
  const lookOpts = MARKET_CATS.casting.fields.find((f) => f.k === "look").options;

  A.view.innerHTML = `<div class="wrap" style="padding-bottom:96px">${head}
    <form class="mk-filter" id="mkf" role="search">
      <input name="q" value="${esc(s.q)}" placeholder="${cat.person ? "Search: Najdi dialect, horse riding, 25…" : catKey === "cameras" ? "Search: Alexa, anamorphic, drone…" : catKey === "vehicles" ? "Search: caravan, 4×4, 1980s…" : "Search: catering, tent, generator…"}" aria-label="Search ${esc(cat.label)}">
      ${cat.person ? `<select name="age" aria-label="Age">${AGE_BANDS.map(([v, l]) => `<option value="${v}" ${s.age === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select name="look" aria-label="Look"><option value="">Any look</option>${lookOpts.map((o) => `<option ${s.look === o ? "selected" : ""}>${o}</option>`).join("")}</select>` : ""}
      ${catKey === "casting" ? `<select name="ht" aria-label="Height"><option value="">Any height</option>${HEIGHTS.map(([v, l]) => `<option value="${v}" ${s.ht === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select name="build" aria-label="Build"><option value="">Any build</option>${["Slim", "Average", "Athletic", "Heavy-set"].map((o) => `<option ${s.build === o ? "selected" : ""}>${o}</option>`).join("")}</select>` : ""}
      <label class="mk-on">Free on <input type="date" name="on" min="${A.TODAY}" value="${esc(s.on)}"></label>
      <select name="sort" aria-label="Sort"><option value="popular">Most viewed</option><option value="low" ${s.sort === "low" ? "selected" : ""}>Price: low to high</option><option value="high" ${s.sort === "high" ? "selected" : ""}>Price: high to low</option><option value="new" ${s.sort === "new" ? "selected" : ""}>Newest</option></select>
      <button class="btn btn-sm btn-ink" type="submit">Search</button>
    </form>
    <div class="interpret" style="margin:4px 0 22px">${["", ...subs].map((x) => `<button type="button" class="chip ${s.sub === x ? "on" : ""}" data-sub="${esc(x)}">${x ? esc(x) : "All types"}</button>`).join("")}</div>
    <div class="results-meta" style="padding-top:0"><span>${list.length} ${list.length === 1 ? cat.noun : cat.nounPl}</span>${cat.person ? `<span class="small">Talent is booked through their agency. Children are listed by first name only and always attend with a guardian.</span>` : ""}</div>
    ${list.length ? `<div class="mk-grid">${list.map((i) => mkCard(i)).join("")}</div>` : `<div class="empty"><h2>Nothing matches yet.</h2><p class="muted">Clear the filters, or send us the brief — we source from suppliers who aren't listed yet.</p><a class="btn" href="#/market/${catKey}">Clear filters</a> <a class="btn btn-ink" href="#/brief">Send your brief</a></div>`}
    ${supplierCTA(catKey)}</div>`;
  const go = (patch) => { const p = new URLSearchParams({ ...s, ...patch }); [...p.keys()].forEach((k) => { if (!p.get(k) || (k === "sort" && p.get(k) === "popular")) p.delete(k); }); A.goQuiet(`#/market/${catKey}${p.toString() ? "?" + p : ""}`); };
  const f = A.$("#mkf");
  f.addEventListener("submit", (e) => { e.preventDefault(); const d = new FormData(f); go(Object.fromEntries(d.entries())); });
  f.addEventListener("change", (e) => { if (e.target.tagName === "SELECT" || e.target.name === "on") f.requestSubmit(); });
  A.$$("[data-sub]").forEach((b) => b.addEventListener("click", () => go({ sub: b.dataset.sub })));
}
function supplierCTA(catKey) {
  const c = catKey && MARKET_CATS[catKey];
  return `<section class="band" style="margin-top:72px"><div class="wrap section-tight split" style="grid-template-columns:1.4fr 1fr">
    <div><span class="label" style="color:#a9b3ba">For suppliers</span><h2 style="font-family:var(--serif);font-size:30px;line-height:1.2;color:#fff;margin-top:10px">${c ? `Rent out your ${esc(c.nounPl)} to productions in Riyadh.` : "Rent your gear, services, talent or vehicles to productions in Riyadh."}</h2>
    <p class="muted" style="margin:12px 0 0">Free to list. Add items one by one, or give us your website and we import your catalogue.</p></div>
    <div class="hero-actions" style="justify-content:flex-end"><a class="btn btn-light" href="#/portal/signup">Become a supplier</a><a class="link" style="color:#fff;align-self:center" href="#/suppliers">How it works</a></div>
  </div></section>`;
}

/* ---------- Public: item page ---------- */
function itemPage(m) {
  const items = getItems(); const item = items.find((i) => i.id === m[1]);
  if (!item || !isPublic(item)) { A.setTitle("Not available"); A.view.innerHTML = `<div class="wrap empty"><h2>This listing isn't available.</h2><p class="muted">The supplier may have paused it.</p><a class="btn" href="#/explore">Explore locations</a></div>`; return; }
  item.views = (item.views || 0) + 1;
  if (isLive()) LIVE.bumpViews(item.id); else saveItems(items);
  const cat = MARKET_CATS[item.cat]; const v = vendorOf(item.vendor); const f = item.f || {};
  const minor = isMinor(item.cat, item.subtype, f.age);
  A.setTitle(item.title);
  const specs = cat.fields.filter((x) => !["includes", "features", "consent", "guardian", "guardianOk", "reel", "body"].includes(x.k)).map((x) => {
    let val = f[x.k];
    if (x.type === "toggle") val = val ? "Yes" : "";
    else if (Array.isArray(val)) val = val.join(", ");
    else if (["week", "deposit", "deliveryFee", "overtime"].includes(x.k)) val = val ? A.fmtSAR(clientPriceFor(item, val)) : "";
    return val === "" || val == null ? "" : `<div><dt>${esc(x.label.replace(/\s*\(SAR\)/, ""))}</dt><dd>${esc(val)}</dd></div>`;
  }).join("");
  const list = (f.includes || f.features || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const photos = item.photos || [];
  const similar = getItems().filter((i) => isPublic(i) && i.id !== item.id && i.cat === item.cat && (i.subtype === item.subtype || i.vendor === item.vendor)).slice(0, 4);
  const qtyMax = cat.person ? (f.headcount || 1) : (item.qty || 1);
  view(`<div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><span>${cat.label}</span><span>/</span><span>${esc(item.subtype)}</span></nav>
    <div class="detail" style="padding-top:8px">
      <div style="min-width:0">
        <div class="mk-hero ${cat.person ? "tall" : ""}">${thumb(item)}</div>
        ${photos.length > 1 ? `<div class="mk-strip">${photos.map((p, i) => `<button type="button" data-ph="${i}" aria-label="Photo ${i + 1}"><img src="${esc(A.IMG(p, 200))}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>` : ""}
        <h1 style="font-family:var(--serif);font-size:38px;line-height:1.15;margin-top:24px">${esc(item.title)}</h1>
        <div class="detail-sub"><span class="tag">${esc(item.subtype)}</span><span>by <a href="#/supplier/${v.id}">${esc(v.company)}</a>${v.verified ? ` <span class="badge flat b-VERIFIED">${v.individual ? "Verified" : "Verified supplier"}</span>` : ""}</span><span class="mono">${item.id}</span></div>
        ${item.desc ? `<p style="font-size:17px;max-width:68ch">${esc(item.desc)}</p>` : ""}
        ${f.body && window.TALENT ? TALENT.profileBlock(f.body) : ""}
        ${specs ? `<section class="block"><h2 class="label" style="margin-bottom:12px">Details</h2><dl class="mk-dl">${specs}</dl></section>` : ""}
        ${list.length ? `<section class="block"><h2 class="label" style="margin-bottom:12px">${f.includes ? "What's included" : "Features"}</h2><ul class="mk-list">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>` : ""}
        ${window.STOREFRONT ? STOREFRONT.setHTML(item) : ""}
        ${minor ? `<section class="block banner teal">Child talent: booked through ${esc(v.company)} with the guardian's signed consent. A guardian is on set at all times, and working hours follow the agency's child-welfare rules.</section>` : ""}
        <section class="block"><h2 class="label" style="margin-bottom:12px">Supplier</h2><a class="mk-sup" href="#/supplier/${v.id}"><span class="mk-tile-ic" style="--acc:${cat.accent}">${ICONS[CAT_ICON[item.cat]]}</span><span><b>${esc(v.company)}</b><br><span class="muted small">${esc(v.city || "Riyadh")} · ${getItems().filter((i) => i.vendor === v.id && isPublic(i)).length} listings</span></span></a></section>
      </div>
      <aside><div class="panel" id="reqPanel">
        <div style="font-size:24px;font-weight:500">${priceHTML(item)}</div>
        ${f.week ? `<div class="muted small">${A.fmtSAR(clientPriceFor(item, f.week))} / week</div>` : ""}
        <p class="muted small" style="margin:8px 0 18px">${cat.person ? `Rate set by ${v.individual ? "them" : "the agency"}. Usage rights for ads are quoted separately.` : `${qtyMax > 1 ? `${qtyMax} available. ` : ""}LOCATIONATY confirms availability with the supplier, usually within 2 working hours.`}</p>
        ${hooks.itemHooks.map((h) => h.html(item)).join("")}
        <form class="form" id="reqForm" novalidate style="gap:14px">
          <div class="row2"><div class="field"><label for="rf">From</label><input type="date" id="rf" name="from" min="${A.TODAY}" required><span class="err">Pick a date.</span></div><div class="field"><label for="rt">To</label><input type="date" id="rt" name="to" min="${A.TODAY}"></div></div>
          ${qtyMax > 1 || item.unit === "person" ? `<div class="field"><label for="rq">${item.unit === "person" ? "People" : "Quantity"}</label><input type="number" id="rq" name="qty" min="1" ${qtyMax > 1 && item.unit !== "person" ? `max="${qtyMax}"` : ""} value="1"></div>` : ""}
          <div class="field"><label for="rn">Your name</label><input id="rn" name="name" autocomplete="name" required><span class="err">Your name, please.</span></div>
          <div class="field"><label for="rc">Production company <span class="opt">(optional)</span></label><input id="rc" name="company" autocomplete="organization"></div>
          <div class="field"><label for="rp">Phone / WhatsApp or email</label><input id="rp" name="contact" required placeholder="+966"><span class="err">So we can confirm.</span></div>
          <div class="field"><label for="rx">Notes <span class="opt">(optional)</span></label><textarea id="rx" name="notes" style="min-height:70px" placeholder="${cat.person ? "Role, shoot type, usage (TV, social, outdoor)…" : "Call time, location, anything special…"}"></textarea></div>
          <button class="btn btn-ink btn-block" type="submit">${cat.person ? "Request this talent" : "Request booking"}</button>
          <p class="muted small" style="margin:0">No payment now. You'll get a reference number straight away.</p>
        </form>
      </div></aside>
    </div>
    ${similar.length ? `<section class="section-tight rule-top"><div class="section-head"><h2>Similar</h2></div><div class="mk-grid">${similar.map((i) => mkCard(i)).join("")}</div></section>` : ""}
  </div>`);
  A.$$("[data-ph]").forEach((b) => b.addEventListener("click", () => { A.$(".mk-hero img").src = A.IMG(photos[+b.dataset.ph]); }));
  const form = A.$("#reqForm"), panel = A.$("#reqPanel");
  hooks.itemHooks.forEach((h) => h.wire && h.wire(item, form));
  if (window.STOREFRONT) STOREFRONT.wireSet(item);
  // One key per form: pressing twice, or retrying after a network error, never makes a second request.
  const reqKey = crypto.randomUUID ? crypto.randomUUID() : `rq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const mark = (el, bad) => (el?.closest(".field") || el?.closest(".check"))?.classList.toggle("invalid", bad);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.isConnected || form.dataset.sending === "1") return;   // page already changed, or already sending
    let bad = null;
    A.$$("[required]", form).forEach((i) => { const b = i.type === "checkbox" ? !i.checked : !i.value.trim(); mark(i, b); if (b && !bad) bad = i; });
    if (bad) { bad.focus(); return; }
    const set = window.STOREFRONT ? STOREFRONT.picked() : [];
    const d = Object.fromEntries(new FormData(form).entries());
    const contact = d.contact.trim(); const isEmail = /@/.test(contact);
    // Same checks as public.validate_request() (supabase/bookings.sql).
    const qty = Math.floor(+d.qty || 1), to = d.to || d.from;
    const checks = [[form.from, d.from < A.TODAY, "The start date has passed."], [form.to, to < d.from, "The end date is before the start date."],
      [form.qty, qty < 1 || (item.unit !== "person" && qty > (item.qty || 1)), `Check the quantity${item.unit !== "person" ? ` (${item.qty || 1} available)` : ""}.`],
      [form.contact, contact.length < 5, "Add a phone number or email so we can confirm."]];
    const wrong = checks.find(([el, b]) => el && b);
    checks.forEach(([el, b]) => el && mark(el, b));
    if (wrong) { A.toast(wrong[2], 4000); wrong[0].focus(); return; }
    const btn = form.querySelector('[type="submit"]'); form.dataset.sending = "1"; btn.disabled = true;
    const fields = { from: d.from, to, qty, name: d.name.trim(), company: d.company.trim() || "Independent", contact, notes: d.notes.trim() };
    let ref;
    if (isLive()) {
      const r = await LIVE.submitRequest(item.id, fields, reqKey);
      if (r.error) { form.dataset.sending = ""; btn.disabled = false; A.toast(r.error, 5000); return; }
      ref = r.ref;
    } else {
      const R = getReqs(); const same = R.find((x) => x.key === reqKey);
      ref = same ? same.ref : mkRef();
      if (!same) { while (R.some((x) => x.ref === ref)) ref = mkRef(); R.unshift({ ref, key: reqKey, item: item.id, vendor: v.id, created: new Date().toISOString().slice(0, 16), ...fields, status: "New", fresh: true }); saveReqs(R); }
    }
    // The rest of the set: one request per listing (each has its own supplier), tied to the first by its reference.
    const also = [], missed = [];
    for (const x of set) {
      const f2 = { ...fields, qty: 1, notes: [`Part of a set with ${ref}.`, fields.notes].filter(Boolean).join(" ") };
      if (isLive()) { const r = await LIVE.submitRequest(x.id, f2, crypto.randomUUID ? crypto.randomUUID() : `${reqKey}-${x.id}`); if (r.error) missed.push(x); else also.push({ x, ref: r.ref }); }
      else { const R = getReqs(); let r2 = mkRef(); while (R.some((y) => y.ref === r2)) r2 = mkRef(); R.unshift({ ref: r2, item: x.id, vendor: x.vendor, created: new Date().toISOString().slice(0, 16), ...f2, status: "New", fresh: true }); saveReqs(R); also.push({ x, ref: r2 }); }
    }
    if (!form.isConnected) return;
    const req = { ref, created: new Date().toISOString().slice(0, 16), ...fields };
    const leads = A.getLeads();
    leads.unshift({ ref: req.ref, created: req.created, stage: "New", type: cat.person ? "Casting" : "Rental", name: req.name, company: req.company, email: isEmail ? contact : "", phone: isEmail ? "" : contact, production: "—", dates: `${req.from} → ${req.to}`, crew: 0, locations: [], notes: `${item.title} ×${req.qty} from ${v.company}. ${also.length ? `Set: ${also.map((a) => `${a.x.title} (${a.ref})`).join(", ")}. ` : ""}${req.notes}`, owner: null, next: "Confirm with supplier", due: A.TODAY, fresh: true });
    A.saveLeads(leads);
    panel.innerHTML = `<span class="label">Request sent</span><h2 style="font-family:var(--serif);font-size:26px;margin:8px 0 6px">Reference <span class="mono" style="font-size:20px">${req.ref}</span></h2>
      <p class="muted">${esc(item.title)} · ${A.fmtDate(req.from)}${req.to !== req.from ? ` – ${A.fmtDate(req.to)}` : ""}${req.qty > 1 ? ` · ×${req.qty}` : ""}</p>
      ${also.length ? `<ul class="mk-list">${also.map((a) => `<li>${esc(a.x.title)} <span class="mono">${a.ref}</span></li>`).join("")}</ul>` : ""}
      ${missed.length ? `<div class="banner" role="alert">We couldn't request ${missed.map((x) => esc(x.title)).join(", ")}. Open the listing and try again.</div>` : ""}
      <ol class="muted" style="padding-inline-start:18px;font-size:14.5px"><li>We check availability with ${esc(v.company)}.</li><li>You get a confirmed price and pickup / delivery details.</li><li>Add it to your location booking, or book it on its own.</li></ol>
      <a class="btn btn-block" href="#/market/${item.cat}">Keep browsing</a>`;
    A.toast("Request sent to the LOCATIONATY team");
  });
}
const clientPriceFor = (item, amount) => clientPrice({ ...item, price: amount });
function view(html) { A.view.innerHTML = html; }

/* ---------- Public: supplier page ---------- */
function supplierPage(m) {
  const v = vendorOf(m[1]);
  if (!v || (v.status || "Active") !== "Active") { A.setTitle("Not found"); view(`<div class="wrap empty"><h2>Supplier not found.</h2><a class="btn" href="#/explore">Explore locations</a></div>`); return; }
  const cat = MARKET_CATS[v.cat];
  const list = getItems().filter((i) => i.vendor === v.id && isPublic(i));
  A.setTitle(v.company);
  view(`<div class="wrap" style="padding-bottom:96px">
    <div class="page-head" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
      <span class="mk-tile-ic lg" style="--acc:${cat.accent}">${ICONS[CAT_ICON[v.cat]]}</span>
      <div style="flex:1;min-width:240px"><span class="label">${esc(cat.supplier)}</span><h1 style="margin-top:4px">${esc(v.company)}</h1><p style="margin:6px 0 0">${esc(v.about || "")}</p>
      <div class="detail-sub" style="margin-bottom:0"><span>${esc(v.city || "Riyadh")}</span>${v.verified ? `<span class="badge flat b-VERIFIED">Verified supplier</span>` : `<span class="badge flat">New supplier</span>`}<span>${list.length} ${list.length === 1 ? cat.noun : cat.nounPl}</span></div></div>
    </div>
    <div class="mk-grid" style="margin-top:28px">${list.map((i) => mkCard(i)).join("") || `<p class="muted">Nothing listed yet.</p>`}</div>
    ${window.STOREFRONT ? STOREFRONT.publicHTML(v, list) : ""}
  </div>`);
}

/* ---------- Portal UI kit: icons, sparklines, count-up ---------- */
const U = (d, w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const UI = {
  home: U('<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>'),
  box: U('<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>'),
  plus: U('<path d="M12 5v14M5 12h14"/>'),
  globe: U('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>'),
  inbox: U('<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1.5 3h5L16 13h5"/>'),
  user: U('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-7 8-7s7 2.5 8 7"/>'),
  ext: U('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', 16),
  search: U('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 18),
  grid: U('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>', 18),
  list: U('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', 18),
  eye: U('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 18),
  bolt: U('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 18),
  coin: U('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>', 18),
  live: U('<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a12 12 0 0 0 0 17M20.5 3.5a12 12 0 0 1 0 17"/>', 18),
  out: U('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>', 16),
  check: U('<path d="M5 12.5l4.5 4.5L19 7"/>', 16),
  x: U('<path d="M6 6l12 12M18 6L6 18"/>', 16),
  arrow: U('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  flag: U('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  users: U('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.8 3.3-6 6.5-6s5.8 2.2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3.3 2.6 3.5 6"/>')
};
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function spark(vals, w = 120, h = 34) {
  const max = Math.max(1, ...vals), min = Math.min(...vals), rng = Math.max(1, max - min);
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - 3 - ((v - min) / rng) * (h - 8)]);
  const line = pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
  const id = "sg" + hash(line);
  return `<svg class="pt-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h} ${line} ${w},${h}" fill="url(#${id})"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function countUp(root) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  A.$$("[data-count]", root).forEach((el) => {
    const to = +el.dataset.count, pre = el.dataset.pre || "", fmt = (n) => pre + Math.round(n).toLocaleString("en-US");
    if (still || !to) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 900;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const chartDay = (i, n) => { const d = new Date(A.TODAY + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - (n - 1 - i)); return d.toISOString().slice(0, 10); };
const dayLabel = (i, n) => { const d = new Date(A.TODAY + "T12:00"); d.setDate(d.getDate() - (n - 1 - i)); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const reqValue = (r) => { const it = itemOf(r.item); if (!it) return 0; const days = r.to && r.from ? Math.max(1, Math.round((new Date(r.to) - new Date(r.from)) / 864e5) + 1) : 1; return (+it.price || 0) * (r.qty || 1) * (it.unit === "day" ? days : 1); };

/* ================= SUPPLIER PORTAL ================= */
function portal(m, q) {
  const sec = m[1] || "";
  const v = me();
  if (sec === "logout") { if (isLive()) { LIVE.signOut().then(() => { A.toast("Signed out"); A.go("#/portal"); }); return; } signOut(); A.toast("Signed out"); A.go("#/portal"); return; }
  if (sec === "signup") return signup(q);
  if (sec === "join") return joinPage(q);
  if (!v && isLive() && LIVE.user() && sec !== "login") return liveNoVendor();
  if (!v || sec === "login") return login(q);
  const cat = MARKET_CATS[v.cat];
  const mine = getItems().filter((i) => i.vendor === v.id);
  const newReqs = getReqs().filter((r) => r.vendor === v.id && r.status === "New").length;
  const pct = obPct(v);
  const extTabs = hooks.portalTabs.map((t) => [t.key, t.label, t.icon, t.count ? t.count(v) : null]);
  // Add item and Import are buttons inside My items, so they don't take a line in the sidebar.
  // Team members (v.member) see only what their role allows; the database enforces the same (supplier_portal.sql).
  const itemsTab = ["items", cat.person ? "My talent" : `My ${cat.nounPl}`, "box", mine.length];
  const nav = v.member ? [...(memberCan(v, "listings") ? [itemsTab] : []), ["requests", "Requests", "inbox", newReqs]]
    : v.individual ? [["", "Overview", "home", null], ["items", "My profile", "user", null], ...(mine.length ? [] : [["new", "Create profile", "plus", null]]), ["requests", "Requests", "inbox", newReqs], ...extTabs, ["profile", "Account", "box", null]]
    : [...(pct < 100 ? [["setup", "Setup guide", "flag", `${pct}%`]] : []), ["", "Overview", "home", null], itemsTab, ["requests", "Requests", "inbox", newReqs], ...extTabs, ["team", "Team & roles", "users", teamCount(v) || null], ["profile", "Profile", "user", null]];
  const active = sec === "item" ? (m[2] === "new" && v.individual ? "new" : "items") : sec === "import" && !v.individual ? "items" : sec;
  if (v.member && !memberSection(v, sec, m[2])) { A.go(memberCan(v, "listings") ? "#/portal/items" : "#/portal/requests"); return; }
  const first = personName(v) || v.company;
  view(`<div class="pt" style="--acc:${cat.accent}">
    <aside class="pt-side" aria-label="Supplier portal">
      <a class="pt-brand" href="#/portal"><span class="pt-logo has-mark"><img src="img/brand/mark.svg" alt=""></span><span>LOCATIONATY<small>${v.individual ? (v.cat === "crew" ? "Crew profile" : "Talent profile") : "Supplier studio"}</small></span></a>
      <div class="pt-co"><span class="pt-co-ic">${ICONS[CAT_ICON[v.cat]]}</span><span><b>${esc(v.company)}</b><small>${esc(cat.supplier)}</small></span></div>
      <nav class="pt-nav">${nav.map(([k, lb, ic, n]) => `<a href="#/portal${k === "new" ? "/item/new" : k ? "/" + k : ""}" class="${active === k ? "on" : ""}">${UI[ic] || ic}<span>${lb}</span>${n ? `<em>${n}</em>` : ""}</a>`).join("")}</nav>
      <div class="pt-side-foot">
        <a href="#/supplier/${v.id}">${UI.ext}<span>My public page</span></a>
        <a href="#/market/${v.cat}">${UI.ext}<span>Marketplace</span></a>
        <div class="pt-me"><span class="pt-avatar">${esc(first.slice(0, 1))}</span><span><b>${esc(first)}</b><small>${esc(v.member ? `${v.role} · ${v.email || ""}` : v.username)}</small></span><a href="#/portal/logout" title="Sign out" aria-label="Sign out">${UI.out}</a></div>
      </div>
    </aside>
    <main class="pt-main" id="pMain"></main>
  </div>`);
  const main = A.$("#pMain");
  if (sec === "items") pItems(main, v, q);
  else if (sec === "item") pEditor(main, v, m[2]);
  else if (sec === "import") pImport(main, v);
  else if (sec === "requests") pRequests(main, v, q.get("tab"));
  else if (sec === "profile") pProfile(main, v);
  else if (sec === "setup") pSetup(main, v, q);
  else if (sec === "team") pTeam(main, v);
  else if (hooks.portalTabs.some((t) => t.key === sec)) hooks.portalTabs.find((t) => t.key === sec).render(main, v, q, m[2]);
  else pDash(main, v, q);
}

function liveNoVendor() {
  A.setTitle("Supplier portal");
  const admin = LIVE.isAdmin();
  view(`<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="102" height="22"><small>SUPPLIERS</small></div>
    <h1>${admin ? "You're signed in as admin" : "One more step"}</h1>
    <p class="muted">${admin ? "Admins don't have their own supplier profile. Open any supplier from Ops → Suppliers with “Open portal as”." : `You're signed in as ${esc(LIVE.user().email)} but haven't created a supplier profile yet.`}</p>
    <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">${admin ? `<a class="btn btn-ink" href="#/ops/market">Go to Ops → Suppliers</a>` : `<a class="btn btn-ink" href="#/portal/signup">Create supplier profile</a>`}<a class="btn" href="#/portal/logout">Sign out</a></div>
  </div></div>`);
  if (window.CAMELFX) CAMELFX.mount(A.$(".auth"));
}

/* Under a "confirm your email" message: a button that sends the link again. */
function offerResend(box, email, to) {
  const b = document.createElement("button"), note = document.createElement("div");
  b.type = "button"; b.className = "btn btn-sm"; b.textContent = "Send the link again"; b.style.cssText = "display:block;margin-top:10px";
  note.setAttribute("role", "status"); note.style.marginTop = "8px";
  box.append(b, note);
  b.addEventListener("click", async () => {
    b.disabled = true; note.textContent = "Sending…";
    let r; try { r = await LIVE.resendConfirm(email, to); } catch { r = { error: "Something went wrong. Please try again." }; }
    note.textContent = r.error || `If ${email} still needs confirming, a new link is on its way. Check your spam folder too.`;
    setTimeout(() => { b.disabled = false; }, r.error ? 5000 : 60000);   // Supabase allows one email a minute per address
  });
}

function login(q) {
  A.setTitle("Supplier sign in");
  const vendors = getVendors();
  const live = isLive();
  const demo = live ? [] : SEED_VENDORS.map((s) => vendors.find((v) => v.id === s.id)).filter(Boolean);
  view(`<div class="auth">
    <div class="auth-card">
      <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="102" height="22"><small>SUPPLIERS</small></div>
      <h1>Supplier portal</h1>
      <p class="muted">List your cameras, production services, talent or vehicles. Everything you add shows up on the LOCATIONATY marketplace.</p>
      <form class="form" id="loginForm" novalidate style="gap:14px;margin-top:20px">
        <div class="field"><label for="lu">${live ? "Email" : "Username"}</label><input id="lu" name="u" ${live ? 'type="email" autocomplete="email"' : 'autocomplete="username"'} required><span class="err">Enter your ${live ? "email" : "username"}.</span></div>
        <div class="field"><label for="lp">Password</label><input id="lp" name="p" type="password" autocomplete="current-password" required><span class="err">Enter your password.</span></div>
        <div class="banner" id="loginErr" role="alert" hidden style="margin:0">That username and password don't match.</div>
        <button class="btn btn-ink btn-block" type="submit">Sign in</button>
      </form>
      <p class="small" style="margin-top:10px"><a href="#/portal/login?forgot=1" id="forgotLink">Forgot password?</a></p>
      <form class="form" id="forgotForm" novalidate ${q.get("forgot") ? "" : "hidden"} style="gap:10px;margin-top:4px">
        ${live ? `<div class="field"><label for="fe">Email for the reset link</label><input id="fe" name="e" type="email" autocomplete="email" required><span class="err">Enter the email you signed up with.</span></div>
        <button class="btn btn-block" type="submit">Send reset link</button>` : `<p class="muted small" style="margin:0">Password reset works on the live site. In this demo, use one of the demo accounts.</p>`}
        <div class="banner green" id="forgotMsg" role="status" hidden style="margin:0"></div>
      </form>
      <p class="small" style="margin-top:16px">New supplier? <a href="#/portal/signup">Create an account</a> — it's free to list. ${live ? `Invited by your company? <a href="#/portal/join">Join your team</a> · ` : ""}<a href="#/suppliers">How it works</a> · <a href="#/access">Demo logins</a></p>
    </div>
    ${live ? "" : `<aside class="auth-demo">
      <span class="label">Demo accounts</span>
      <p class="muted small">One click signs in. Password for all: <span class="mono">demo1234</span></p>
      ${demo.map((v) => { const c = MARKET_CATS[v.cat]; return `<button type="button" class="auth-acc" data-demo="${v.id}"><span class="mk-tile-ic sm" style="--acc:${c.accent}">${ICONS[CAT_ICON[v.cat]]}</span><span><b>${esc(v.company)}</b><br><span class="muted small">${c.supplier} · <span class="mono">${esc(v.username)}</span></span></span></button>`; }).join("")}
    </aside>`}
  </div>`);
  if (window.CAMELFX) CAMELFX.mount(A.$(".auth"));
  const link = live ? q.get("link") : "";   // back from a confirmation email (app.js)
  const notice = link === "used" ? "That confirmation link has expired or was already used. Try signing in: if your email still needs confirming, you can get a new link here."
    : link === "ok" ? "Your email is confirmed. Sign in to continue." : live ? LIVE.takeNotice() : "";
  if (notice) { const le = A.$("#loginErr"); le.hidden = false; le.classList.toggle("green", link === "ok"); le.textContent = notice; }
  const form = A.$("#loginForm");
  const ff = A.$("#forgotForm");
  A.$("#forgotLink").addEventListener("click", (e) => { e.preventDefault(); ff.hidden = false; if (ff.e) { ff.e.value = ff.e.value || form.u.value.trim(); ff.e.focus(); } });
  ff.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!live) return;
    const email = ff.e.value.trim(), ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
    ff.e.closest(".field").classList.toggle("invalid", !ok);
    if (!ok) { ff.e.focus(); return; }
    const btn = A.$("[type=submit]", ff); btn.disabled = true; btn.textContent = "Sending…";
    const done = () => { btn.disabled = false; btn.textContent = "Send reset link"; const m = A.$("#forgotMsg"); if (m) { m.hidden = false; m.textContent = "If that email has an account, a reset link is on its way."; } };
    LIVE.resetPassword(email).then(done, done);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const u = form.u.value.trim().toLowerCase(), p = form.p.value;
    form.u.closest(".field").classList.toggle("invalid", !u); form.p.closest(".field").classList.toggle("invalid", !p);
    if (!u || !p) return;
    if (live) {
      const btn = A.$("[type=submit]", form); btn.disabled = true; btn.textContent = "Signing in…";
      const next = /^#\/[\w/-]*$/.test(q.get("next") || "") ? q.get("next") : "#/portal";   // only a page of this app
      LIVE.signIn(u, p).then((r) => {
        btn.disabled = false; btn.textContent = "Sign in";
        if (r.error) { const le = A.$("#loginErr"); if (!le) return; le.hidden = false; le.classList.remove("green"); le.textContent = r.error === "confirm" ? "Please confirm your email first — check your inbox." : r.error === "unavailable" ? "We couldn't load your account just now. Please try again." : "That email and password don't match."; if (r.error === "confirm") offerResend(le, u, "portal"); return; }
        A.toast("Signed in"); A.go(next);
      }, () => { btn.disabled = false; btn.textContent = "Sign in"; const le = A.$("#loginErr"); if (le) { le.hidden = false; le.textContent = "We couldn't sign you in just now. Please try again."; } });
      return;
    }
    const v = getVendors().find((x) => (x.username.toLowerCase() === u || (x.email || "").toLowerCase() === u) && x.password === p);
    if (!v) { A.$("#loginErr").hidden = false; return; }
    signIn(v.id); A.toast(`Welcome back, ${(v.contact || v.company).split(" ")[0]}`); A.go(/^#\/[\w/-]*$/.test(q.get("next") || "") ? q.get("next") : "#/portal");
  });
  A.$$("[data-demo]").forEach((b) => b.addEventListener("click", () => { const v = vendorOf(b.dataset.demo); form.u.value = v.username; form.p.value = v.password; form.requestSubmit(); }));
}

function signup(q) {
  const pre = q && MARKET_CATS[q.get("cat")] ? q.get("cat") : CAT_KEYS[0];
  A.setTitle("Become a supplier");
  const live = isLive(), signedIn = live && LIVE.user();
  view(`<div class="auth"><div class="auth-card wide">
    <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="102" height="22"><small>SUPPLIERS</small></div>
    <h1>Become a supplier</h1>
    <p class="muted">Takes two minutes. You can add items straight after, or import them from your website.</p>
    <form class="form" id="suForm" novalidate style="margin-top:20px;max-width:none">
      <div class="field"><span class="flabel">What do you offer?</span><div class="seg mk-catpick">${CAT_KEYS.map((k, i) => { const c = MARKET_CATS[k]; return `<label style="--acc:${c.accent}"><input type="radio" name="cat" value="${k}" ${k === pre ? "checked" : ""}><span class="mk-tile-ic sm">${ICONS[CAT_ICON[k]]}</span> ${c.supplier}</label>`; }).join("")}</div></div>
      <div class="row2"><div class="field"><label for="sc">Company name</label><input id="sc" name="company" autocomplete="organization" required><span class="err">Company name, please.</span></div>
      <div class="field"><label for="sn">Your name</label><input id="sn" name="contact" autocomplete="name" required><span class="err">Your name, please.</span></div></div>
      <div class="row2"><div class="field"><label for="sp">Phone / WhatsApp</label><input id="sp" name="phone" type="tel" placeholder="+966" required><span class="err">A phone number, please.</span></div>
      <div class="field"><label for="se">Email</label><input id="se" name="email" type="email" autocomplete="email" required value="${signedIn ? esc(LIVE.user().email) : ""}" ${signedIn ? "readonly" : ""}><span class="err">A valid email, please.</span></div></div>
      <div class="field"><label for="sw">Website <span class="opt">(optional)</span></label><input id="sw" name="website" type="url" placeholder="https://"><span class="hint">If you have one, we can import your items from it.</span></div>
      <div class="row2"><div class="field"><label for="su">Username</label><input id="su" name="username" autocomplete="username" required><span class="err">Pick a username (letters and numbers).</span></div>
      <div class="field" ${signedIn ? "hidden" : ""}><label for="sx">Password</label><input id="sx" name="password" type="password" autocomplete="new-password" required minlength="6"><span class="err">At least 6 characters.</span></div></div>
      <div class="banner" id="suMsg" hidden style="margin:0"></div>
      <label class="check"><input type="checkbox" name="terms" required> I agree to the LOCATIONATY supplier terms and confirm I'm authorised to rent out what I list.</label>
      <div style="display:flex;gap:12px;align-items:center"><button class="btn btn-teal" type="submit">Create account</button><a href="#/portal" class="small">I already have an account</a></div>
    </form>
  </div></div>`);
  if (window.CAMELFX) CAMELFX.mount(A.$(".auth"));
  const form = A.$("#suForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form).entries());
    const vendors = getVendors();
    const checks = { company: !!d.company?.trim(), contact: !!d.contact?.trim(), phone: !!d.phone?.trim(), email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || ""), username: /^[a-z0-9._-]{3,}$/i.test(d.username || "") && !vendors.some((v) => (v.username || "").toLowerCase() === d.username.toLowerCase()), password: signedIn || (d.password || "").length >= 6 };
    let first = null;
    for (const [k, ok] of Object.entries(checks)) { const el = form.elements[k]; el.closest(".field").classList.toggle("invalid", !ok); if (!ok && !first) first = el; }
    if (!checks.username && vendors.some((v) => (v.username || "").toLowerCase() === (d.username || "").toLowerCase())) A.$(".err", form.username.closest(".field")).textContent = "That username is taken.";
    if (first) { first.focus(); return; }
    if (!form.terms.checked) { A.toast("Please accept the supplier terms"); form.terms.focus(); return; }
    const v = { id: nextId("V", vendors, 100), cat: d.cat, company: d.company.trim(), contact: d.contact.trim(), username: d.username.trim(), password: d.password, phone: d.phone.trim(), email: d.email.trim(), website: (d.website || "").trim(), city: "Riyadh", about: "", verified: false, markup: null, status: "Active", created: A.TODAY };
    if (live) {
      const { password, ...profile } = v;
      const btn = A.$("[type=submit]", form); btn.disabled = true; btn.textContent = "Creating…";
      const attempt = (p, tries) => LIVE.signUp(v.email, d.password, p).then((r) => (r.retry && tries ? attempt({ ...p, id: nextId("V", vendors, 100) }, tries - 1) : r));
      attempt(profile, 1).then((r) => {
        btn.disabled = false; btn.textContent = "Create account";
        const msg = A.$("#suMsg");
        if (!msg) return;
        if (r.error) { msg.hidden = false; msg.className = "banner"; msg.textContent = r.error === "exists" ? "That email already has an account — sign in instead." : r.error; return; }
        if (r.confirm) { msg.hidden = false; msg.className = "banner green"; msg.textContent = `Almost done — we sent a link to ${v.email}. Click it on this device to confirm your email and open your portal.`; offerResend(msg, v.email, "portal"); return; }
        A.toast("Account created"); A.go("#/portal/setup?step=how");
      }, () => { btn.disabled = false; btn.textContent = "Create account"; const msg = A.$("#suMsg"); if (msg) { msg.hidden = false; msg.className = "banner"; msg.textContent = "Something went wrong. Please try again."; } });
      return;
    }
    vendors.push(v); saveVendors(vendors); signIn(v.id);
    A.toast("Account created"); A.go("#/portal/setup?step=how");
  });
}

/* ---------- Portal: overview ---------- */
function pDash(main, v, q) {
  A.setTitle("Supplier studio");
  const cat = MARKET_CATS[v.cat];
  const mine = getItems().filter((i) => i.vendor === v.id);
  const reqs = getReqs().filter((r) => r.vendor === v.id);
  const live = mine.filter((i) => i.status === "live");
  const views = mine.reduce((a, i) => a + (i.views || 0), 0);
  const booked = reqs.filter((r) => r.status === "Accepted").reduce((a, r) => a + reqValue(r), 0);
  const open = reqs.filter((r) => r.status === "New");
  const noPhotos = mine.filter((i) => !(i.photos || []).length).length;
  const obs = obState(v);
  const setup = ONBOARD_STEPS.map((x) => [x.t, obs[x.k], `#/portal/setup?step=${x.k}`]);
  const done = setup.filter((x) => x[1]).length, pct = Math.round((done / setup.length) * 100);
  const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  // Real requests per day. Views are only stored as a total, so there is no daily views chart.
  const rSeries = Array.from({ length: 14 }, (_, i) => reqs.filter((r) => String(r.created).slice(0, 10) === chartDay(i, 14)).length);
  const recent = rSeries.reduce((a, b) => a + b, 0), who = personName(v);
  const top = [...mine].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4);
  const maxV = Math.max(1, ...top.map((i) => i.views || 0));
  const stat = (ic, label, n, pre, s, delta, href) => `<a class="pt-stat" href="${href}"><div class="pt-stat-h"><span class="pt-stat-ic">${UI[ic]}</span>${delta ? `<span class="pt-delta">${delta}</span>` : ""}</div><b data-count="${n}" data-pre="${pre}">${pre}0</b><span>${label}</span>${s ? spark(s) : ""}</a>`;
  main.innerHTML = `
    ${q.get("welcome") ? `<div class="pt-toast-in">Welcome to LOCATIONATY${who ? `, ${esc(who)}` : ""}. Add your first ${cat.noun} or import them from your website.</div>` : ""}
    <section class="pt-hero">
      <div class="pt-hero-txt">
        <span class="pt-pill"><i></i>${live.length ? "Your storefront is live" : "Not live yet"}</span>
        <h1>${hello}${who ? `, ${esc(who)}` : ""}.</h1>
        <p>${open.length ? `You have <b>${open.length} new request${open.length > 1 ? "s" : ""}</b> waiting. Productions are browsing your ${cat.nounPl} right now.` : `${live.length} ${live.length === 1 ? cat.noun : cat.nounPl} live on the marketplace. Add more to show up in more searches.`}</p>
        <div class="pt-hero-act"><a class="pt-btn pt-btn-light" href="#/portal/item/new">${UI.plus} ${cat.person ? "Add talent" : `Add ${cat.noun}`}</a><a class="pt-btn pt-btn-ghost" href="#/portal/import">${UI.globe} Import website</a></div>
      </div>
      <div class="pt-hero-stack">${top.slice(0, 3).map((i, k) => `<a href="#/portal/item/${i.id}" class="pt-float" style="--k:${k}"><span class="pt-float-img">${thumb(i, { small: true })}</span><span><b>${esc(i.title)}</b><small>${A.fmtSAR(i.price)} / ${esc(i.unit)}</small></span></a>`).join("")}</div>
    </section>

    <div class="pt-stats">
      ${stat("live", "Live listings", live.length, "", null, mine.length > live.length ? `${mine.length - live.length} not live` : "", "#/portal/items")}
      ${stat("eye", "Total views", views, "", null, "", "#/portal/items")}
      ${stat("bolt", "New requests", open.length, "", recent ? rSeries : null, open.length ? "Reply today" : "", "#/portal/requests")}
      ${stat("coin", "Booked value", booked, "SAR ", null, booked ? "Confirmed" : "", "#/portal/requests")}
    </div>

    <div class="pt-cols">
      <div class="pt-col">
        <section class="pt-card">
          <div class="pt-card-h"><div><h2>Requests per day</h2><span>${recent ? `${recent} in the last 14 days` : "Last 14 days"}</span></div></div>
          <div class="pt-chart" id="ptChart"></div>
        </section>
        <section class="pt-card">
          <div class="pt-card-h"><div><h2>Booking requests</h2><span>${open.length} waiting on you</span></div><a class="pt-link" href="#/portal/requests">See all ${UI.arrow}</a></div>
          <div class="pt-reqs">${reqs.slice(0, 4).map((r) => reqCard(r)).join("") || `<div class="pt-empty">No requests yet. They land here when a production asks for one of your listings.</div>`}</div>
        </section>
      </div>
      <div class="pt-col">
        <section class="pt-card">
          <div class="pt-card-h"><div><h2>Get set up</h2><span>${done} of ${setup.length} done · <a href="#/portal/setup">Open guide</a></span></div>
            <svg class="pt-ring" viewBox="0 0 44 44" aria-label="${pct}% complete"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" class="fg" style="stroke-dasharray:${(113.1 * pct / 100).toFixed(1)} 113.1"/><text x="22" y="26">${pct}%</text></svg></div>
          <div class="pt-steps">${setup.map(([t, ok, href]) => `<${href && !ok ? `a href="${href}"` : "div"} class="pt-step ${ok ? "ok" : ""}"><span class="pt-check">${ok ? UI.check : ""}</span><span>${t}</span>${href && !ok ? UI.arrow : ""}</${href && !ok ? "a" : "div"}>`).join("")}</div>
        </section>
        <section class="pt-card">
          <div class="pt-card-h"><div><h2>Top listings</h2><span>By views</span></div><a class="pt-link" href="#/portal/items">Manage ${UI.arrow}</a></div>
          <div class="pt-top">${top.map((i) => `<a href="#/portal/item/${i.id}" class="pt-top-row"><span class="pt-top-img">${thumb(i, { small: true })}</span><span class="pt-top-t"><b>${esc(i.title)}</b><span class="pt-bar"><i style="width:${Math.round(((i.views || 0) / maxV) * 100)}%"></i></span></span><span class="pt-num">${i.views || 0}</span></a>`).join("") || `<div class="pt-empty">Nothing listed yet.</div>`}</div>
        </section>
      </div>
    </div>`;
  const drawChart = () => {
    const vals = rSeries, max = Math.max(1, ...vals);
    if (!recent) { A.$("#ptChart").innerHTML = `<div class="pt-empty">No requests in the last 14 days. ${live.length ? "New ones show up here the day they arrive." : "Publish a listing so productions can find you."}</div>`; return; }
    A.$("#ptChart").innerHTML = `<div class="pt-bars">${vals.map((x, i) => `<div class="pt-b" tabindex="0" style="--h:${Math.max(2, Math.round((x / max) * 100))}%;--d:${i * 25}ms"><span class="pt-tip"><b>${x}</b> ${x === 1 ? "request" : "requests"}<small>${dayLabel(i, vals.length)}</small></span></div>`).join("")}</div><div class="pt-axis"><span>${dayLabel(0, vals.length)}</span><span>Today</span></div>`;
  };
  drawChart(); countUp(main);
  main.onclick = (e) => {
    handleReq(e, () => pDash(main, me(), new URLSearchParams()));
  };
}

/* A supplier's request card. Suppliers see only their own requests (the database's row rules decide),
   in a short form: what, when, how many and the producer's note. They answer with Available plus their
   price (owner and managers only) or Not available. LOCATIONATY then quotes the client. */
function reqCard(r) {
  const it = itemOf(r.item); const v = me();
  const st = r.status === "Accepted" ? "ok" : r.status === "Declined" ? "no" : "new";
  const price = v && canPrice(v);
  const warn = r.status === "New" && window.STOREFRONT ? STOREFRONT.clash(r) : "";
  const answer = r.status === "Accepted" ? `Available${r.quote != null && r.quote !== "" ? ` · your price ${A.fmtSAR(+r.quote)}` : ""}${r.answerNote ? ` · “${esc(r.answerNote)}”` : ""}` : r.status === "Declined" ? `Not available${r.answerNote ? ` · “${esc(r.answerNote)}”` : ""}` : "";
  return `<div class="pt-req ${st}" data-ref="${r.ref}">
    <span class="pt-req-img">${it ? thumb(it, { small: true }) : ""}</span>
    <div class="pt-req-b"><div class="pt-req-t"><b>${esc(it?.title || r.item)}</b><span class="pt-tag ${st}">${r.status === "New" ? "Waiting on you" : r.status === "Accepted" ? "Available" : "Not available"}</span></div>
      <div class="pt-req-s">${A.fmtDate(r.from)}${r.to && r.to !== r.from ? ` → ${A.fmtDate(r.to)}` : ""}${r.qty > 1 ? ` · ×${r.qty}` : ""} · <span class="mono">${r.ref}</span></div>
      ${r.notes ? `<div class="pt-req-n">“${esc(r.notes)}”</div>` : ""}
      ${warn ? `<div class="pt-req-s sf-warn">${esc(warn)}</div>` : ""}
      ${answer ? `<div class="pt-req-s pt-req-ans-done">${answer}</div>` : ""}
      ${r.status === "New" ? `<div class="pt-req-ans" hidden>
        ${price ? `<div class="field"><label for="q_${r.ref}">Your price (SAR)</label><input id="q_${r.ref}" data-q type="number" min="0" inputmode="numeric" value="${reqValue(r) || ""}"><span class="hint">For the whole request. LOCATIONATY adds its fee and quotes the client.</span><span class="err">Enter a price of 0 or more.</span><div data-split aria-live="polite">${it ? splitHTML(it, reqValue(r)) : ""}</div></div>` : `<p class="muted small" style="margin:0">The account owner or a manager adds the price.</p>`}
        <div class="field"><label for="n_${r.ref}">Note for LOCATIONATY <span class="opt">(optional)</span></label><input id="n_${r.ref}" data-n maxlength="500" placeholder="e.g. Can deliver the day before"></div>
        <div style="display:flex;gap:8px"><button class="pt-btn pt-btn-acc" type="button" data-ans="${r.ref}">${UI.check} Send</button><button class="pt-link" type="button" data-ans-cancel>Cancel</button></div>
      </div>` : ""}</div>
    <div class="pt-req-a">${r.status === "New" ? `<button class="pt-btn" type="button" data-req="${r.ref}" data-to="Declined">${UI.x} Not available</button><button class="pt-btn pt-btn-acc" type="button" data-avail="${r.ref}">${UI.check} Available</button>` : `<span class="pt-num">${A.fmtSAR(r.quote != null && r.quote !== "" ? +r.quote : reqValue(r))}</span>`}</div>
  </div>`;
}
const reqRow = (r) => reqCard(r);
function answerReq(ref, patch) {
  const R = getReqs(); const r = R.find((x) => x.ref === ref); if (!r) return null;
  Object.assign(r, patch); saveReqs(R);
  const L = A.getLeads(); const l = L.find((x) => x.ref === r.ref);
  if (l) { l.next = r.status === "Accepted" ? `Supplier available${r.quote != null && r.quote !== "" ? ` at ${A.fmtSAR(+r.quote)}` : ""} — send client the price` : "Supplier not available — offer an alternative"; if (l.stage === "New") l.stage = "Qualified"; A.saveLeads(L); }
  return r;
}
document.addEventListener("input", (e) => {
  const q = e.target.closest?.(".pt-req [data-q]"); if (!q) return;
  const r = getReqs().find((x) => x.ref === q.closest(".pt-req").dataset.ref), it = r && itemOf(r.item), box = A.$("[data-split]", q.closest(".field"));
  if (box) box.innerHTML = it ? splitHTML(it, q.value) : "";
});
function handleReq(e, rerender) {
  const card = e.target.closest(".pt-req");
  const open = e.target.closest("[data-avail]");
  if (open && card) { const f = A.$(".pt-req-ans", card); f.hidden = false; open.hidden = true; (A.$("[data-q]", f) || A.$("[data-n]", f)).focus(); return true; }
  if (e.target.closest("[data-ans-cancel]") && card) { A.$(".pt-req-ans", card).hidden = true; const b = A.$("[data-avail]", card); if (b) b.hidden = false; return true; }
  const send = e.target.closest("[data-ans]");
  if (send && card) {
    const qi = A.$("[data-q]", card), note = A.$("[data-n]", card).value.trim().slice(0, 500);
    let quote = null;
    if (qi) {
      const raw = qi.value.trim(); const n = +raw;
      const bad = raw !== "" && (!Number.isFinite(n) || n < 0);
      qi.closest(".field").classList.toggle("invalid", bad); if (bad) { qi.focus(); return true; }
      quote = raw === "" ? null : n;
    }
    answerReq(send.dataset.ans, { status: "Accepted", available: true, ...(qi ? { quote } : {}), answerNote: note || null });
    A.toast("Sent — LOCATIONATY will confirm with the client"); card.classList.add("flash-ok");
    setTimeout(rerender, 420); return true;
  }
  const b = e.target.closest("[data-req]"); if (!b) return false;
  const r = answerReq(b.dataset.req, { status: "Declined", available: false, quote: null });
  if (!r) return true;
  A.toast("Marked not available — we'll offer the client an alternative");
  if (card) card.classList.add("flash-no");
  setTimeout(rerender, 420);
  return true;
}
function wireReqActions(main, rerender) { main.onclick = (e) => handleReq(e, rerender); }

/* ---------- Portal: listings ---------- */
const STATUS_TAG = { live: ["green", "Live"], review: ["amber", "In review"], hidden: ["", "Hidden"], draft: ["", "Draft"], rejected: ["red", "Not approved"] };
function pItems(main, v, q) {
  const cat = MARKET_CATS[v.cat];
  const title = cat.person ? "My talent" : `My ${cat.nounPl}`;
  A.setTitle(title);
  let filter = q.get("s") || "", text = "", mode = A.store.get("loc_pt_view", "grid");
  const all = () => getItems().filter((i) => i.vendor === v.id);
  const counts = (s) => all().filter((i) => i.status === s).length;
  main.innerHTML = `
    <div class="pt-head"><div><h1>${title}</h1><p>${all().length} total · <span id="liveN">${counts("live")}</span> live on the marketplace</p></div>
      <div class="pt-head-act"><a class="pt-btn" href="#/portal/import">${UI.globe} Import</a><a class="pt-btn pt-btn-acc" href="#/portal/item/new">${UI.plus} ${cat.person ? "Add talent" : `Add ${cat.noun}`}</a></div></div>
    <div class="pt-toolbar">
      <label class="pt-search">${UI.search}<input id="ptQ" placeholder="Search ${esc(title.toLowerCase())}…" autocomplete="off"><kbd>/</kbd></label>
      <div class="pt-seg" id="ptF">${[["", "All"], ["live", "Live"], ["review", "In review"], ["hidden", "Hidden"], ["draft", "Drafts"]].filter(([k], i) => i < 2 || counts(k)).map(([k, l]) => `<button type="button" data-f="${k}" class="${filter === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="pt-seg pt-seg-ic"><button type="button" data-mode="grid" class="${mode === "grid" ? "on" : ""}" aria-label="Grid view">${UI.grid}</button><button type="button" data-mode="list" class="${mode === "list" ? "on" : ""}" aria-label="List view">${UI.list}</button></div>
    </div>
    <div id="ptList"></div>`;
  const sw = (i) => ["live", "hidden"].includes(i.status) ? `<label class="pt-switch" title="${i.status === "live" ? "Live — click to hide" : "Hidden — click to go live"}"><input type="checkbox" data-sw="${i.id}" ${i.status === "live" ? "checked" : ""}><i></i></label>` : `<span class="pt-tag ${STATUS_TAG[i.status]?.[0] || ""}">${STATUS_TAG[i.status]?.[1] || i.status}</span>`;
  const render = () => {
    let list = all();
    if (filter) list = list.filter((i) => i.status === filter);
    if (text) { const w = text.toLowerCase(); list = list.filter((i) => [i.title, i.subtype, i.id, ...Object.values(i.f || {}).flat()].join(" ").toLowerCase().includes(w)); }
    const box = A.$("#ptList");
    if (!box) return; // page already changed
    if (!list.length) { box.innerHTML = `<div class="pt-card pt-empty-big"><span class="pt-co-ic">${ICONS[CAT_ICON[v.cat]]}</span><h2>${text ? "Nothing matches" : "Nothing here yet"}</h2><p>${text ? "Try another word." : `Add your first ${cat.noun}, or import everything from your website in one go.`}</p>${text ? "" : `<div class="pt-head-act" style="justify-content:center"><a class="pt-btn pt-btn-acc" href="#/portal/item/new">${UI.plus} Add ${cat.noun}</a><a class="pt-btn" href="#/portal/import">${UI.globe} Import</a></div>`}</div>`; return; }
    box.innerHTML = mode === "grid"
      ? `<div class="pt-grid">${list.map((i, k) => `<article class="pt-item ${i.status}" style="--k:${Math.min(k, 12)}">
          <a class="pt-item-img ${cat.person ? "tall" : ""}" href="#/portal/item/${i.id}">${thumb(i)}${(i.photos || []).length ? "" : `<span class="pt-nophoto">Add photos</span>`}</a>
          <div class="pt-item-b"><div class="pt-item-t"><a href="#/portal/item/${i.id}"><b>${esc(i.title)}</b></a>${sw(i)}</div>
          <span class="pt-item-s">${esc(i.subtype)}${cat.person && i.f?.age ? ` · ${esc(i.f.age)} y` : ""}</span>
          <div class="pt-item-f"><span class="pt-price">${i.price ? A.fmtSAR(i.price) : "—"}<small> / ${esc(i.unit)}</small></span><span class="pt-views">${UI.eye}${i.views || 0}</span></div></div>
        </article>`).join("")}</div>`
      : `<div class="pt-card pt-table-wrap"><table class="pt-table"><thead><tr><th>${cat.person ? "Name" : "Item"}</th><th>${cat.person ? "Category" : "Type"}</th><th>Your rate</th><th>Views</th><th>Source</th><th>Live</th></tr></thead><tbody>
          ${list.map((i) => `<tr><td><a class="pt-row-t" href="#/portal/item/${i.id}"><span class="pt-top-img">${thumb(i, { small: true })}</span><span><b>${esc(i.title)}</b><small class="mono">${i.id}</small></span></a></td><td>${esc(i.subtype)}</td><td class="pt-num">${i.price ? A.fmtSAR(i.price) : "—"} / ${esc(i.unit)}</td><td class="pt-num">${i.views || 0}</td><td><span class="pt-tag">${i.source === "import" ? "Website" : "Manual"}</span></td><td>${sw(i)}</td></tr>`).join("")}
        </tbody></table></div>`;
  };
  render();
  const qi = A.$("#ptQ");
  qi.addEventListener("input", () => { text = qi.value.trim(); render(); });
  const slash = (e) => { if (!document.body.contains(qi)) { document.removeEventListener("keydown", slash); return; } if (e.key === "/" && document.activeElement !== qi && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); qi.focus(); } };
  document.addEventListener("keydown", slash);
  main.onclick = (e) => {
    const f = e.target.closest("[data-f]");
    if (f) { filter = f.dataset.f; A.$$("[data-f]", main).forEach((b) => b.classList.toggle("on", b === f)); render(); return; }
    const md = e.target.closest("[data-mode]");
    if (md) { mode = md.dataset.mode; A.store.set("loc_pt_view", mode); A.$$("[data-mode]", main).forEach((b) => b.classList.toggle("on", b === md)); render(); }
  };
  main.onchange = (e) => {
    const s = e.target.closest("[data-sw]"); if (!s) return;
    const items = getItems(); const it = items.find((x) => x.id === s.dataset.sw);
    it.status = s.checked ? "live" : "hidden"; saveItems(items);
    const card = s.closest(".pt-item"); if (card) card.className = `pt-item ${it.status}`;
    A.$("#liveN").textContent = counts("live");
    A.toast(s.checked ? `${it.title} is live` : `${it.title} hidden from the marketplace`);
  };
}

/* ---------- Portal: add / edit item ---------- */
function fieldHTML(fd, val) {
  const id = "f_" + fd.k;
  const wrap = (inner, cls = "") => `<div class="field ${cls}"${fd.minorOnly ? " data-minor" : ""}${fd.k === "headcount" ? " data-group" : ""}>${inner}${fd.hint ? `<span class="hint">${esc(fd.hint)}</span>` : ""}<span class="err">${fd.type === "toggle" ? "Required." : "Please fill this in."}</span></div>`;
  const lab = `<label for="${id}">${esc(fd.label)}${fd.opt ? ' <span class="opt">(optional)</span>' : ""}</label>`;
  const rq = fd.req ? " data-req" : "";
  if (fd.type === "figure") return `<div class="field fig-field" data-group-hide><span class="flabel">${esc(fd.label)}</span><p class="hint" style="margin:0 0 10px">Set height, build and measurements. Producers see this 3D figure next to the photos, so every profile compares the same way.</p><div class="fig-editor" data-fig-editor></div><input type="hidden" name="${fd.k}" value="${esc(JSON.stringify(val || {}))}"></div>`;
  if (fd.type === "toggle") return wrap(`<label class="check"><input type="checkbox" name="${fd.k}" id="${id}" ${val ? "checked" : ""}${rq}> ${esc(fd.label)}</label>`);
  if (fd.type === "chips") return wrap(`<span class="flabel">${esc(fd.label)}</span><div class="seg seg-sm">${fd.options.map((o) => `<label><input type="checkbox" name="${fd.k}" value="${esc(o)}" ${(val || []).includes(o) ? "checked" : ""}> ${esc(o)}</label>`).join("")}</div>`);
  if (fd.type === "select") return wrap(`${lab}<select id="${id}" name="${fd.k}"${rq}><option value="">Choose…</option>${fd.options.map((o) => `<option ${val === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`);
  if (fd.type === "textarea") return wrap(`${lab}<textarea id="${id}" name="${fd.k}" placeholder="${esc(fd.ph || "")}"${rq} style="min-height:96px">${esc(val || "")}</textarea>`);
  return wrap(`${lab}<input id="${id}" name="${fd.k}" type="${fd.type === "number" ? "number" : fd.type === "url" ? "url" : "text"}" ${fd.type === "number" ? 'min="0" inputmode="numeric"' : ""} value="${esc(val ?? "")}" placeholder="${esc(fd.ph || "")}"${rq}>`);
}
function readFields(form, cat) {
  const fd = new FormData(form); const f = {};
  for (const x of cat.fields) {
    if (x.type === "figure") { try { f[x.k] = JSON.parse(fd.get(x.k) || "null"); } catch { f[x.k] = null; } }
    else if (x.type === "chips") f[x.k] = fd.getAll(x.k);
    else if (x.type === "toggle") f[x.k] = !!form.elements[x.k]?.checked;
    else if (x.type === "number") { const s = fd.get(x.k); f[x.k] = s === "" || s == null ? "" : +s; }
    else f[x.k] = String(fd.get(x.k) || "").trim();
  }
  return f;
}

function pEditor(main, v, id) {
  const cat = MARKET_CATS[v.cat]; const settings = getSettings();
  const existing = id !== "new" ? getItems().find((i) => i.id === id && i.vendor === v.id) : null;
  if (id !== "new" && !existing) { main.innerHTML = `<div class="empty"><h2>Not found.</h2><a class="btn btn-sm" href="#/portal/items">Back</a></div>`; return; }
  const it = existing ? clone(existing) : { id: null, vendor: v.id, cat: v.cat, title: "", subtype: "", price: "", unit: cat.units[0], qty: 1, desc: "", photos: [], f: {}, status: "draft", source: "manual" };
  let photos = [...(it.photos || [])];
  const needsReview = settings.review[v.cat];
  const seeClient = showsSplit();
  A.setTitle(existing ? `Edit ${it.title}` : cat.person ? "Add talent" : `Add ${cat.noun}`);
  const [tc, tl] = STATUS_TAG[it.status] || ["", it.status];
  main.innerHTML = `
    <div class="ops-top wiz-head"><div><a class="small" href="#/portal/items">← ${cat.person ? "My talent" : `My ${cat.nounPl}`}</a><h1>${existing ? esc(it.title) : cat.person ? "New talent profile" : `New ${cat.noun}`}</h1></div>
      <div class="wiz-meta">${existing ? `<span class="tag ${tc}">${tl}</span> <span class="mono muted">${it.id}</span>` : ""}</div></div>
    <div class="mk-editor">
      <form class="form wiz-card" id="itemForm" novalidate>
        <fieldset><legend>${cat.person ? "Who is it" : "What is it"}</legend>
          <div class="field"><label for="f_title">${esc(cat.titleLabel || "Title")}</label><input id="f_title" name="title" value="${esc(it.title)}" required placeholder="${cat.person ? "e.g. Lama A." : v.cat === "cameras" ? "e.g. ARRI Alexa Mini LF package" : v.cat === "vehicles" ? "e.g. Star vanity caravan — 2 rooms" : "e.g. Catering truck — hot lunch for 80"}"><span class="hint">${esc(cat.titleHint || "What a producer would search for. Brand and model work best.")}</span><span class="err">Give it a name.</span></div>
          <div class="field"><span class="flabel">${cat.person ? "Category" : "Type"}</span><div class="seg seg-sm" id="subSeg">${cat.subtypes.filter((s) => !(v.individual && (cat.minors || []).includes(s)) && !(v.individual && s === "Extras / crowd group")).map((s) => `<label><input type="radio" name="subtype" value="${esc(s)}" ${it.subtype === s ? "checked" : ""}> ${esc(s)}</label>`).join("")}</div><span class="err">Choose one.</span></div>
          <div class="field"><label for="f_desc">Description <span class="opt">(optional)</span></label><textarea id="f_desc" name="desc" style="min-height:80px" placeholder="${cat.person ? "Short bio: past work, strengths, what roles they suit." : "Condition, what it's good for, anything a producer should know."}">${esc(it.desc)}</textarea></div>
        </fieldset>
        <fieldset><legend>Details</legend><div class="mk-fields">${cat.fields.map((x) => fieldHTML(x, it.f[x.k])).join("")}</div></fieldset>
        <fieldset><legend>Photos</legend>
          <p class="help" style="margin:0">${cat.person ? "Headshot first, then a full-length photo. Plain background, no filters. Photos of children are only shown to verified productions." : "First photo is the cover. Clean background, the whole item in frame. Up to 6."}</p>
          <div class="ph-grid" id="phGrid"></div>
        </fieldset>
        <fieldset><legend>Price & availability</legend>
          <div class="row2">
            <div class="field"><label for="f_price">Your rate (SAR)</label><input id="f_price" name="price" type="number" min="0" inputmode="numeric" value="${esc(it.price)}" required><span class="hint">What you get paid${seeClient ? "" : ". LOCATIONATY handles client billing"}.</span><span class="err">Add your rate.</span><div id="rateSplit" aria-live="polite"></div></div>
            <div class="field"><label for="f_unit">Per</label><select id="f_unit" name="unit">${cat.units.map((u) => `<option ${it.unit === u ? "selected" : ""}>${u}</option>`).join("")}</select></div>
          </div>
          ${cat.person ? "" : `<div class="field" style="max-width:220px"><label for="f_qty">How many do you have?</label><input id="f_qty" name="qty" type="number" min="1" value="${esc(it.qty || 1)}"></div>`}
        </fieldset>
        <div class="banner" id="formErr" hidden style="margin:0"></div>
        <div class="wiz-foot" style="flex-wrap:wrap;gap:10px">
          <div>${existing ? `<button class="btn btn-sm" type="button" id="delBtn" style="border-color:var(--red);color:var(--red)">Delete</button>` : ""}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm" type="button" id="draftBtn">Save as draft</button><button class="btn btn-sm btn-teal" type="submit">${needsReview && !(existing && existing.approved) ? "Submit for review" : existing && existing.status === "live" ? "Save changes" : "Publish to marketplace"}</button></div>
        </div>
        ${needsReview ? `<p class="muted small" style="margin:0">${cat.person ? "Talent profiles are checked by LOCATIONATY before they go live — usually the same day." : "New listings are checked by LOCATIONATY before they go live."}</p>` : ""}
      </form>
      <aside class="mk-preview"><span class="label">How clients will see it</span><div id="pvCard" style="margin-top:10px"></div><p class="muted small" style="margin-top:10px">${seeClient ? "Shown with LOCATIONATY's service fee included." : "Shown with your rate. The client price is confirmed by LOCATIONATY."}</p></aside>
    </div>`;
  const form = A.$("#itemForm");
  const current = () => {
    const d = new FormData(form);
    return { ...it, title: String(d.get("title") || "").trim(), subtype: d.get("subtype") || "", desc: String(d.get("desc") || "").trim(), price: d.get("price") === "" ? "" : +d.get("price"), unit: d.get("unit"), qty: +(d.get("qty") || 1), photos, f: readFields(form, cat) };
  };
  const syncConditional = () => {
    if (!form.isConnected) return;                                   // the 3D editor can call this after the page changed
    const c = current(); const minor = isMinor(v.cat, c.subtype, c.f.age);
    A.$$("[data-minor]", form).forEach((el) => { el.hidden = !minor; });
    A.$$("[data-group]", form).forEach((el) => { el.hidden = c.subtype !== "Extras / crowd group"; });
    A.$$("[data-group-hide]", form).forEach((el) => { el.hidden = c.subtype === "Extras / crowd group"; });
    A.$("#rateSplit").innerHTML = splitHTML(c, c.price);
    A.$("#pvCard").innerHTML = mkCard({ ...c, id: c.id || "NEW", title: c.title || (cat.person ? "Name" : "Your item"), subtype: c.subtype || cat.subtypes[0] }, seeClient ? "preview" : "supplier");
    A.$("#pvCard a").removeAttribute("href");
  };
  const renderPhotos = () => {
    if (!A.$("#phGrid")) return;
    A.$("#phGrid").innerHTML = photos.map((p, i) => `<div class="ph"><div class="ph-img"><img src="${esc(A.IMG(p, 400))}" alt="" loading="lazy" decoding="async"></div><div class="pb"><div class="ph-act">${i === 0 ? `<span class="tag teal">Cover</span>` : `<button type="button" class="link" data-cover="${i}">Make cover</button>`}<button type="button" class="link" data-rm="${i}">Remove</button></div></div></div>`).join("")
      + (photos.length < 6 ? `<label class="ph-add"><input type="file" accept="image/*" multiple id="phIn"><span><b style="font-weight:500">+ Add photos</b><br><span class="muted small">JPG or PNG, from your phone or computer</span></span></label>` : "");
    const inp = A.$("#phIn");
    if (inp) inp.addEventListener("change", async () => {
      for (const file of [...inp.files].slice(0, 6 - photos.length)) { try { photos.push(await A.shrinkImage(file, 1000)); } catch { A.toast("Couldn't read one of the photos"); } }
      renderPhotos(); syncConditional();
    });
  };
  A.$("#phGrid").addEventListener("click", (e) => {
    const c = e.target.closest("[data-cover]"), r = e.target.closest("[data-rm]");
    if (c) { const [p] = photos.splice(+c.dataset.cover, 1); photos.unshift(p); }
    else if (r) photos.splice(+r.dataset.rm, 1); else return;
    renderPhotos(); syncConditional();
  });
  renderPhotos(); syncConditional();
  const figEl = A.$("[data-fig-editor]", form);
  if (figEl && window.TALENT) TALENT.figureEditor(figEl, it.f.body, (b) => { form.elements.body.value = JSON.stringify(b); syncConditional(); });
  form.addEventListener("input", () => { A.$$(".field.invalid", form).forEach((x) => x.classList.remove("invalid")); A.$("#formErr").hidden = true; syncConditional(); });
  form.addEventListener("change", syncConditional);

  const save = (status) => {
    const c = current();
    if (status !== "draft") {
      const bad = [];
      const mark = (el, ok) => { const fl = el.closest(".field"); fl.classList.toggle("invalid", !ok); if (!ok) bad.push(el); };
      mark(form.title, !!c.title);
      mark(A.$("#subSeg"), !!c.subtype);
      mark(form.price, c.price !== "" && c.price >= 0);
      A.$$("[data-req]", form).forEach((el) => { const fl = el.closest(".field"); if (fl.hidden) return; mark(el, el.type === "checkbox" ? el.checked : !!el.value.trim()); });
      if (bad.length) { A.$("#formErr").hidden = false; A.$("#formErr").textContent = `${bad.length} thing${bad.length > 1 ? "s" : ""} to fix before publishing.`; bad[0].focus?.(); bad[0].scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    } else if (!c.title) { form.title.closest(".field").classList.add("invalid"); form.title.focus(); return; }
    const all = getItems();
    const finalStatus = status === "draft" ? "draft" : (getSettings().review[v.cat] && !c.approved ? "review" : "live");
    const rec = { ...c, status: finalStatus, updated: A.TODAY };
    if (!rec.id) { rec.id = nextId("ITM", all, 5000); rec.created = A.TODAY; rec.views = 0; all.unshift(rec); }
    else all[all.findIndex((x) => x.id === rec.id)] = rec;
    saveItems(all);
    A.toast(finalStatus === "live" ? "Live on the marketplace" : finalStatus === "review" ? "Sent to LOCATIONATY for review" : "Draft saved");
    A.go(`#/portal/items`);
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); save("publish"); });
  A.$("#draftBtn").addEventListener("click", () => save("draft"));
  const del = A.$("#delBtn");
  if (del) del.addEventListener("click", () => { if (!A.armed(del, "Click again to delete")) return; saveItems(getItems().filter((x) => x.id !== it.id)); A.toast("Deleted"); A.go("#/portal/items"); });
}

/* ---------- Portal: import from website ---------- */
const norm = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const SUB_GUESS = {
  cameras: [[/lens|prime|zoom|cooke|zeiss|angenieux|\d+\s?mm/i, "Lens / lens set"], [/light|led|panel|sky|tube|fresnel|aputure|astera|hmi/i, "Lighting"], [/gimbal|ronin|tripod|dolly|slider|easyrig|grip|crane|jib/i, "Grip & support"], [/mic|sound|audio|recorder|boom|lav/i, "Audio"], [/monitor|teradek|wireless video|smallhd/i, "Monitoring"], [/drone|inspire|mavic|fpv/i, "Drone"], [/battery|v-?mount|power/i, "Power & batteries"], [/package|kit/i, "Full camera package"]],
  production: [[/cater|lunch|breakfast|meal|food/i, "Catering truck"], [/coffee|craft|snack/i, "Craft service / coffee"], [/tent|shade|canopy/i, "Tents & shade"], [/table|chair/i, "Tables & chairs"], [/generator|kva/i, "Generator"], [/toilet|restroom/i, "Portable toilets"], [/cool|ac\b|air/i, "Air cooling"], [/walkie|radio/i, "Walkie-talkies"], [/secur|guard/i, "Security"], [/clean|waste/i, "Cleaning & waste"], [/set|construct|carpent/i, "Set construction"]],
  casting: [],
  vehicles: [[/vanity|star/i, "Vanity caravan"], [/makeup|wardrobe|mua/i, "Makeup / wardrobe caravan"], [/toilet/i, "Toilet trailer"], [/bus|coaster/i, "Bus"], [/van|hiace|sprinter|minibus/i, "Crew van / minibus"], [/track|camera car|arm/i, "Camera / tracking car"], [/truck|ton/i, "Grip & lighting truck"], [/4x4|4×4|cruiser|patrol|hilux|desert/i, "4×4 / desert vehicle"], [/bike|motor/i, "Motorbike"], [/classic|vintage|19\d\d|picture/i, "Picture car (on camera)"]]
};
const guessSub = (catKey, title, given) => {
  const subs = MARKET_CATS[catKey].subtypes;
  if (given && subs.includes(given)) return given;
  const hit = (SUB_GUESS[catKey] || []).find(([re]) => re.test(title || ""));
  return hit ? hit[1] : subs[subs.length > 1 && catKey === "cameras" ? 1 : 0];
};
const listCell = (x) => String(x || "").split(/[;|]/).map((t) => t.trim()).filter(Boolean);
function profileFrom(r, catKey) {
  const f = {};
  if (catKey !== "casting") return f;
  ["age", "playing", "experience", "reel"].forEach((k) => { if (r[k]) f[k] = k === "age" ? +r[k] : r[k]; });
  ["look", "languages", "dialects", "skills"].forEach((k) => { if (r[k]) f[k] = listCell(r[k]); });
  const b = {};
  [["height", "height"], ["chest", "chest"], ["bust", "chest"], ["waist", "waist"], ["hips", "hips"]].forEach(([c, k]) => { if (+r[c]) b[k] = +r[c]; });
  if (r.shoe) b.shoe = r.shoe;
  if (r.build) b.build = r.build[0].toUpperCase() + r.build.slice(1).toLowerCase();
  if (/^(f|female|woman|women|feminine)$/i.test(r.gender || r.body || "")) b.body = "Feminine";
  if (/^(m|male|man|men|masculine)$/i.test(r.gender || r.body || "")) b.body = "Masculine";
  if (Object.keys(b).length) f.body = b;
  return f;
}
const CAST_TEMPLATE = "title,subtype,price,unit,gender,age,playing,height,chest,waist,hips,shoe,build,look,languages,dialects,skills,experience\nLama A.,Women,2500,day,female,27,23–30,165,86,68,94,38,Slim,Saudi;Gulf,Arabic;English,Najdi,Driving licence,Commercial actor\nFahad R.,Men,3000,day,male,34,30–40,180,102,86,100,44,Athletic,Saudi,Arabic;English,Najdi;Gulf,Horse riding,Lead / series actor\n";
function parseImportFile(text, name, catKey) {
  let rows = [];
  if (/\.csv$/i.test(name)) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const split = (l) => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()); };
    const head = split(lines.shift() || "").map((h) => h.toLowerCase());
    rows = lines.map((l) => { const c = split(l); return Object.fromEntries(head.map((h, i) => [h, c[i]])); });
  } else {
    const j = JSON.parse(text);
    rows = Array.isArray(j) ? j : j.items || j.products || [];
  }
  return rows.map((r) => ({ title: r.title || r.name || "", price: Math.round(parseFloat(String(r.price ?? "").replace(/[^\d.]/g, ""))) || "", unit: r.unit || "day", subtype: r.subtype || r.category || "", url: r.url || r.link || "", image: r.image || r.image_url || "", desc: r.description || "", f: profileFrom(r, catKey) })).filter((r) => r.title);
}

function pImport(main, v) {
  const cat = MARKET_CATS[v.cat];
  A.setTitle("Import from website");
  main.innerHTML = `
    <div class="ops-top"><div><h1>Import from your website</h1><div class="muted">We read the ${cat.nounPl} on your site and list them here. You check everything before it goes live.</div></div></div>
    <div class="ops-cols" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)">
      <section class="box"><div class="box-h"><h2>1 · Your website</h2>${v.sync?.last ? `<span class="muted small">Last import ${A.fmtDate(v.sync.last)}</span>` : ""}</div>
        <form id="scanForm" style="padding:16px;display:grid;gap:12px">
          <div class="field"><label for="siteUrl">Website or catalogue page</label><div style="display:flex;gap:8px"><input id="siteUrl" name="url" type="url" value="${esc(v.website || "")}" placeholder="https://yourcompany.com/rentals" required style="flex:1"><button class="btn btn-ink" type="submit" style="height:46px">Scan website</button></div><span class="hint">Works best with the page that lists all your ${cat.nounPl} with prices.</span><span class="err">Enter your website address.</span></div>
          <div class="scan-log" id="scanLog" hidden></div>
        </form>
      </section>
      <section class="box"><div class="box-h"><h2>Or upload a file</h2></div>
        <div style="padding:16px;font-size:13.5px">
          ${v.cat === "casting" ? `<p><b>Upload your whole cast.</b> One row per person: name, category, rate, age, height, measurements, look and languages. Each profile gets a 3D figure and goes to review.</p><p><a class="link" download="locationaty-cast-template.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(CAST_TEMPLATE)}">Download the cast template (CSV)</a></p>` : `<p class="muted">A spreadsheet saved as CSV with columns <span class="mono">title, price, unit, subtype, image</span>, or the JSON file from the LOCATIONATY site scanner.</p>`}
          <label class="btn btn-sm" style="cursor:pointer">Choose file<input type="file" id="impFile" accept=".json,.csv" hidden></label>
        </div>
      </section>
    </div>
    <div id="review" style="margin-top:16px"></div>`;
  const form = A.$("#scanForm"), log = A.$("#scanLog");
  let scanning = null;
  const line = (t, mark = "›", extra = "") => log.insertAdjacentHTML("beforeend", `<div>${mark} <span>${esc(t)}</span>${extra}</div>`);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = A.$("button", form);
    if (scanning) { scanning.abort(); return; }
    let url = form.url.value.trim(); if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
    let host = ""; try { host = new URL(url).host; } catch {}
    form.url.closest(".field").classList.toggle("invalid", !host); if (!host) return;
    scanning = new AbortController(); btn.textContent = "Stop";
    log.hidden = false; log.innerHTML = ""; A.$("#review").innerHTML = "";
    line("Connecting to", "›", ` <span>${esc(host)}</span>`);
    const status = document.createElement("div"); log.appendChild(status);
    try {
      const res = await SiteScan.run(url, { signal: scanning.signal, onStep: (s) => {
        s.log.forEach((t) => status.insertAdjacentHTML("beforebegin", `<div>› <span>${esc(t)}</span></div>`));
        status.innerHTML = `› <span>${s.items.length === 1 ? "1 item found" : `${s.items.length} items found`}</span> · <span>${s.pages} pages read</span>${s.left ? ` · <span>up to ${s.left} more to check</span>` : ""}`;
      } });
      status.remove();
      line(res.stopped ? "Stopped" : "Done", res.items.length ? "✓" : "!", ` · <span>${res.items.length === 1 ? "1 item found" : `${res.items.length} items found`}</span>${res.source ? ` · <span>${esc(res.source)}</span>` : ""}`);
      if (res.items.length) review(SiteScan.toRows(res.items, cat.units), url);
      else line("Nothing with a name and price was found. If your catalogue loads with JavaScript or sits behind a login, upload a CSV file instead.", "!");
    } catch (err) {
      status.remove();
      if (err.code === "no_server" && !isLive()) {
        const sample = (IMPORT_SAMPLES[v.cat] || []);
        line("Demo copy: the website scanner runs on the live site only. Showing sample items.", "!");
        review(sample.map((x) => ({ ...x, url: `https://${host}${x.path || ""}` })), url);
      } else line(err.message, "!");
    } finally {
      scanning = null; btn.textContent = "Scan again";
    }
  });
  if (new URLSearchParams((location.hash.split("?")[1] || "")).get("scan") && form.url.value) form.requestSubmit();
  A.$("#impFile").addEventListener("change", (e) => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => { try { const rows = parseImportFile(String(r.result), file.name, v.cat); if (!rows.length) throw new Error("empty"); review(rows, file.name); } catch { A.toast("Couldn't read that file. Use CSV with a title column, or the scanner's JSON.", 4000); } };
    r.readAsText(file);
  });

  function review(rows, source) {
    const mine = getItems().filter((i) => i.vendor === v.id);
    const R = rows.map((r, i) => {
      const ex = mine.find((m) => norm(m.title) === norm(r.title));
      const state = !ex ? "new" : +ex.price !== +r.price && r.price ? "changed" : "same";
      return { ...r, i, ex, state, subtype: guessSub(v.cat, `${r.title} ${r.subtype || ""}`, r.subtype) };
    });
    const n = (s) => R.filter((r) => r.state === s).length;
    A.$("#review").innerHTML = `<section class="box"><div class="box-h"><h2>2 · Check and import</h2><span class="muted small">${R.length} found · ${n("new")} new · ${n("changed")} price changed · ${n("same")} already listed</span></div>
      <div style="overflow-x:auto"><table class="dtable"><thead><tr><th><input type="checkbox" id="allChk" checked aria-label="Select all"></th><th>Photo</th><th>${cat.person ? "Name" : "Item"}</th><th>${cat.person ? "Category" : "Type"}</th><th>Your rate (SAR)</th><th>Per</th><th></th></tr></thead><tbody>
      ${R.map((r) => `<tr data-row="${r.i}" style="${r.state === "same" ? "opacity:.55" : ""}">
        <td><input type="checkbox" data-chk ${r.state === "same" ? "disabled" : "checked"} aria-label="Import ${esc(r.title)}"></td>
        <td>${r.image && /^https?:/.test(r.image) ? `<span class="pt-top-img imp-ph"><img src="${esc(r.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('none');this.remove()"></span>${(r.images || []).length > 1 ? `<small class="muted">+${r.images.length - 1}</small>` : ""}` : `<span class="muted small">—</span>`}</td>
        <td style="white-space:normal;min-width:240px">${r.ex ? `<b style="font-weight:500">${esc(r.title)}</b>` : `<input data-title value="${esc(r.title)}" aria-label="Name" style="width:100%;height:32px">`}${r.desc ? `<div class="muted imp-desc" title="${esc(r.desc)}">${esc(r.desc.slice(0, 140))}${r.desc.length > 140 ? "…" : ""}</div>` : ""}${r.url ? `<div class="mono muted" style="font-size:11.5px">${esc(r.url.replace(/^https?:\/\//, ""))}</div>` : ""}</td>
        <td><select data-sub style="height:32px">${cat.subtypes.map((s) => `<option ${s === r.subtype ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></td>
        <td><input data-price type="number" min="0" value="${esc(r.price)}" style="width:110px;height:32px;font-family:var(--mono)">${r.currency && r.currency !== "SAR" ? `<div class="small" style="color:var(--amber, #b45309)">Site price is in ${esc(r.currency)}. Enter SAR.</div>` : r.price === "" ? `<div class="small muted">No price found</div>` : ""}</td>
        <td><select data-unit style="height:32px">${cat.units.map((u) => `<option ${u === r.unit ? "selected" : ""}>${u}</option>`).join("")}</select></td>
        <td>${r.state === "new" ? `<span class="tag teal">New</span>` : r.state === "changed" ? `<span class="tag amber">Update price ${A.fmtSAR(r.ex.price)} → ${A.fmtSAR(r.price)}</span>` : `<span class="tag">Already listed</span>`}</td>
      </tr>`).join("")}</tbody></table></div>
      <div style="padding:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-top:1px solid var(--line)">
        <label class="check" style="margin:0"><input type="checkbox" id="autoSync" ${v.sync?.auto ? "checked" : ""}> Re-check my website every night and update prices</label>
        <div style="display:flex;gap:8px;align-items:center"><span class="muted small">Check names and rates. Photos and details can be changed after import.</span><button class="btn btn-sm btn-teal" type="button" id="doImport">Import selected</button></div>
      </div></section>`;
    const sec = A.$("#review");
    const count = () => { const k = A.$$("[data-chk]:checked", sec).length; A.$("#doImport").textContent = k ? `Import ${k} selected` : "Nothing selected"; A.$("#doImport").disabled = !k; };
    count();
    sec.addEventListener("change", (e) => { if (e.target.id === "allChk") A.$$("[data-chk]:not([disabled])", sec).forEach((c) => { c.checked = e.target.checked; }); count(); });
    A.$("#doImport").addEventListener("click", () => {
      const all = getItems(); const review = getSettings().review[v.cat];
      let added = 0, updated = 0;
      A.$$("tr[data-row]", sec).forEach((tr) => {
        if (!A.$("[data-chk]", tr).checked) return;
        const r = R[+tr.dataset.row];
        const price = +A.$("[data-price]", tr).value || "", subtype = A.$("[data-sub]", tr).value, unit = A.$("[data-unit]", tr).value;
        const title = (A.$("[data-title]", tr)?.value || r.title).trim() || r.title;
        if (r.ex) { const x = all.find((a) => a.id === r.ex.id); x.price = price; x.unit = unit; x.subtype = subtype; updated++; return; }
        const f = { ...(r.f || {}) };
        if (MARKET_CATS[v.cat].person) f.consent = false; // talent consent must be confirmed per profile
        all.unshift({ id: nextId("ITM", all, 5000), vendor: v.id, cat: v.cat, title, subtype, price, unit, qty: 1, desc: r.desc || "", photos: (r.images && r.images.length ? r.images : [r.image]).filter((u) => u && /^https?:|^data:/.test(u)), f, status: MARKET_CATS[v.cat].person || !price ? "draft" : review ? "review" : "live", source: "import", sourceUrl: r.url || source, created: A.TODAY, views: 0 });
        added++;
      });
      saveItems(all);
      const vs = getVendors(); const me2 = vs.find((x) => x.id === v.id); me2.sync = { url: source, last: A.TODAY, auto: A.$("#autoSync").checked }; saveVendors(vs);
      A.toast(`${added} imported${updated ? `, ${updated} prices updated` : ""}${MARKET_CATS[v.cat].person ? " — confirm consent on each profile to publish" : review ? " — sent for review" : " — live on the marketplace"}`, 4200);
      A.go("#/portal/items");
    });
  }
}

/* ---------- Portal: requests & profile ---------- */
function pRequests(main, v, tab) {
  A.setTitle("Requests");
  const reqs = getReqs().filter((r) => r.vendor === v.id);
  const waiting = reqs.filter((r) => r.status === "New"), answered = reqs.filter((r) => r.status !== "New");
  tab = tab || (waiting.length || !answered.length ? "waiting" : "answered");
  const list = tab === "waiting" ? waiting : answered;
  main.innerHTML = `<div class="ops-top"><div><h1>Booking requests</h1><div class="muted">Requests for your ${esc(MARKET_CATS[v.cat].nounPl)} only. Say if you're available and send your price — LOCATIONATY confirms with the client.</div></div></div>
    <div class="pt-seg" id="rqTabs" role="tablist" style="margin-bottom:12px"><button type="button" data-rq="waiting" class="${tab === "waiting" ? "on" : ""}">Waiting on you${waiting.length ? ` (${waiting.length})` : ""}</button><button type="button" data-rq="answered" class="${tab === "answered" ? "on" : ""}">Answered${answered.length ? ` (${answered.length})` : ""}</button></div>
    <section class="pt-card"><div class="pt-reqs">${list.map((r) => reqRow(r)).join("") || `<div class="pt-empty">${reqs.length ? (tab === "waiting" ? "Nothing waiting on you." : "Nothing answered yet.") : "No requests yet."}</div>`}</div></section>`;
  main.onclick = (e) => {
    const t = e.target.closest("[data-rq]"); if (t) { pRequests(main, v, t.dataset.rq); return; }
    handleReq(e, () => pRequests(main, me(), tab));
  };
}

function pProfile(main, v) {
  A.setTitle("Company profile");
  const cat = MARKET_CATS[v.cat];
  main.innerHTML = `<div class="ops-top"><div><h1>Company profile</h1><div class="muted">Shown on your public supplier page.</div></div><a class="btn btn-sm" href="#/supplier/${v.id}">View public page ↗</a></div>
    <form class="form wiz-card" id="profForm" novalidate style="max-width:760px">
      <div class="row2"><div class="field"><label for="pc">Company name</label><input id="pc" name="company" value="${esc(v.company)}" required><span class="err">Required.</span></div>
      <div class="field"><label>Category</label><input value="${esc(cat.supplier)}" disabled></div></div>
      <div class="field"><label for="pa">About your company</label><textarea id="pa" name="about" placeholder="What you offer, years in business, who you've worked with.">${esc(v.about || "")}</textarea></div>
      <div class="row2"><div class="field"><label for="pn">Contact person</label><input id="pn" name="contact" value="${esc(v.contact || "")}"></div>
      <div class="field"><label for="pl">Area / city</label><input id="pl" name="city" value="${esc(v.city || "")}" placeholder="e.g. Riyadh — Al Olaya"></div></div>
      <div class="row2"><div class="field"><label for="pp">Phone / WhatsApp</label><input id="pp" name="phone" value="${esc(v.phone || "")}"></div>
      <div class="field"><label for="pe">Email</label><input id="pe" name="email" type="email" value="${esc(v.email || "")}"></div></div>
      <div class="field"><label for="pw">Website</label><input id="pw" name="website" type="url" value="${esc(v.website || "")}" placeholder="https://"></div>
      ${window.STOREFRONT ? STOREFRONT.editorHTML(v) : ""}
      <div class="row2"><div class="field"><label>Username</label><input value="${esc(v.username)}" disabled></div>
      <div class="field"><label for="px">New password <span class="opt">(optional)</span></label><input id="px" name="password" type="password" autocomplete="new-password" minlength="6"><span class="err">At least 6 characters.</span></div></div>
      <div><button class="btn btn-sm btn-teal" type="submit">Save profile</button></div>
    </form>`;
  const form = A.$("#profForm");
  const sf = window.STOREFRONT ? STOREFRONT.wireEditor(form, v) : null;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form).entries());
    form.company.closest(".field").classList.toggle("invalid", !d.company.trim());
    form.password.closest(".field").classList.toggle("invalid", !!d.password && d.password.length < 6);
    if (!d.company.trim() || (d.password && d.password.length < 6)) return;
    const extra = sf ? sf.read() : {};
    if (!extra) { A.$(".sf-edit .invalid", form).scrollIntoView({ block: "center" }); return; }
    const btn = A.$("[type=submit]", form); btn.disabled = true;
    if (extra.portfolio) extra.portfolio = await STOREFRONT.storePhotos(v.id, extra.portfolio);
    const vs = getVendors(); const x = vs.find((y) => y.id === v.id);
    Object.assign(x, { company: d.company.trim(), about: d.about.trim(), contact: d.contact.trim(), city: d.city.trim(), phone: d.phone.trim(), email: d.email.trim(), website: d.website.trim(), ...extra });
    if (d.password) x.password = d.password;
    saveVendors(vs); A.toast("Profile saved"); portal([null, "profile"], new URLSearchParams());
  });
}

/* ================= WORKFLOWS + ONBOARDING ================= */
function updateVendor(id, fn) { const vs = getVendors(); const x = vs.find((y) => y.id === id); fn(x); saveVendors(vs); return x; }
function obState(v) {
  const ob = v.onboard || {}; const mine = getItems().filter((i) => i.vendor === v.id);
  const docs = MARKET_ONBOARD[v.cat].docs;
  return {
    how: !!ob.how, profile: !!(v.about && v.phone && v.email),
    docs: docs.every((d, i) => !/^Required/.test(d[1]) || ob.docs?.[i]),
    listings: mine.length > 0, team: !!ob.team, payout: !!v.payout?.iban, live: mine.some((i) => i.status === "live")
  };
}
const obPct = (v) => { if (v.individual) return 100; const s = obState(v); return Math.round((ONBOARD_STEPS.filter((x) => s[x.k]).length / ONBOARD_STEPS.length) * 100); };

/* Booking timeline. `role` highlights one role's steps. */
function flowHTML(catKey, role) {
  return `<ol class="wf-flow">${MARKET_FLOWS[catKey].map((s, i) => { const r = MARKET_ROLES[s.who]; return `<li class="wf-step ${role && role !== s.who ? "dim" : ""}" style="--rc:${r.color};--i:${i}"><span class="wf-dot">${i + 1}</span><div class="wf-body"><span class="wf-who"><i></i>${r.label}</span><b>${esc(s.t)}</b><p>${esc(s.d)}</p></div></li>`; }).join("")}</ol>`;
}
const roleSeg = (role) => `<div class="pt-seg wf-roles" role="tablist">${[["", "Everyone"], ...Object.entries(MARKET_ROLES).map(([k, r]) => [k, r.label])].map(([k, l]) => `<button type="button" data-role="${k}" class="${role === k ? "on" : ""}">${k ? `<i style="background:${MARKET_ROLES[k].color}"></i>` : ""}${l}</button>`).join("")}</div>`;

/* ---------- Public: For suppliers ---------- */
function suppliersPage(m, q) {
  A.setTitle("For suppliers");
  let cat = MARKET_CATS[q.get("cat")] ? q.get("cat") : "cameras", role = "";
  view(`<div class="wf">
    <section class="wrap wf-hero">
      <span class="pt-pill wf-pill"><i></i>Now onboarding suppliers in Riyadh</span>
      <h1>Rent to every production that books a location with us.</h1>
      <p>Camera houses, unit-base services, casting agencies and vehicle fleets. List once, get requests from producers, and let our team handle the client, the paperwork and the payment.</p>
      <div class="wf-hero-act"><a class="pt-btn pt-btn-acc" href="#/portal/signup?cat=${cat}" id="wfCta">${UI.plus} Become a supplier</a><a class="pt-btn" href="#/portal">Supplier sign in</a></div>
      <div class="wf-facts">${[["Free", "to list"], ["7 days", "to get paid"], ["2 hours", "average reply to producers"], ["4", "supplier categories"]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("")}</div>
    </section>
    <section class="wrap wf-main">
      <div class="wf-tabs" role="tablist">${CAT_KEYS.map((k) => `<button type="button" data-cat="${k}" class="${k === cat ? "on" : ""}" style="--acc:${MARKET_CATS[k].accent}"><span class="pt-co-ic">${ICONS[CAT_ICON[k]]}</span><span><b>${MARKET_CATS[k].label}</b><small>${MARKET_CATS[k].supplier}</small></span></button>`).join("")}</div>
      <div class="wf-grid" id="wfBody"></div>
    </section>
    <section class="wrap wf-rolesec">
      <h2>Who does what</h2>
      <div class="wf-role-cards">${Object.entries(MARKET_ROLES).map(([k, r]) => `<div class="pt-card" style="--rc:${r.color}"><span class="wf-who"><i></i>${r.label}</span><p>${esc(r.who)}</p><ul>${(k === "producer" ? ["Finds and requests what the shoot needs", "Uploads insurance, signs, pays", "Returns items on time"] : k === "supplier" ? ["Lists items, talent or vehicles with a rate", "Accepts or declines requests", "Delivers, then confirms condition"] : ["Checks every request before it reaches you", "Handles quotes, contracts and payment", "Pays you your rate within 7 days"]).map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>
      <div class="pt-card" style="margin-top:14px"><div class="pt-card-h"><div><h2>Roles inside your supplier account</h2><span>Invite your team and give each person the right access</span></div></div>${permTable()}</div>
    </section>
  </div>`);
  const render = () => {
    const c = MARKET_CATS[cat], ob = MARKET_ONBOARD[cat];
    A.$("#wfBody").style.setProperty("--acc", c.accent);
    A.$("#wfBody").innerHTML = `
      <div class="pt-card"><div class="pt-card-h"><div><h2>How a ${esc(c.label.toLowerCase())} booking works</h2><span>${esc(ob.pitch)}</span></div></div>${roleSeg(role)}<div id="wfFlow" style="margin-top:16px">${flowHTML(cat, role)}</div></div>
      <div class="wf-side">
        <div class="pt-card"><div class="pt-card-h"><div><h2>Get live in ${ONBOARD_STEPS.length} steps</h2><span>About 10 minutes</span></div></div><ol class="wf-mini">${ONBOARD_STEPS.map((s) => `<li>${esc(s.t)}</li>`).join("")}</ol></div>
        <div class="pt-card"><div class="pt-card-h"><div><h2>Have these ready</h2><span>${esc(c.supplier)}</span></div></div>${ob.docs.map(([d, n]) => `<div class="wf-doc"><span class="pt-check">${UI.check}</span><span>${esc(d)}<small>${esc(n)}</small></span></div>`).join("")}</div>
        <div class="pt-card"><div class="pt-card-h"><div><h2>What gets booked most</h2></div></div>${ob.tips.map((x) => `<p class="wf-tip">${esc(x)}</p>`).join("")}<a class="pt-btn pt-btn-acc" style="width:100%;justify-content:center;margin-top:6px" href="#/portal/signup?cat=${cat}">Start as ${esc(c.supplier.toLowerCase())} ${UI.arrow}</a></div>
      </div>`;
    A.$("#wfCta").setAttribute("href", `#/portal/signup?cat=${cat}`);
  };
  render();
  A.view.onclick = (e) => {
    const c = e.target.closest("[data-cat]"); if (c) { cat = c.dataset.cat; A.$$("[data-cat]").forEach((b) => b.classList.toggle("on", b === c)); render(); return; }
    const r = e.target.closest("[data-role]"); if (r) { role = r.dataset.role; A.$$("[data-role]").forEach((b) => b.classList.toggle("on", b === r)); A.$("#wfFlow").innerHTML = flowHTML(cat, role); }
  };
}
function permTable() {
  return `<div style="overflow-x:auto"><table class="pt-table wf-perm"><thead><tr><th></th>${TEAM_ROLES.map((r) => `<th>${r.key}<small>${esc(r.note)}</small></th>`).join("")}</tr></thead><tbody>${TEAM_PERMS.map(([k, l]) => `<tr><td>${l}</td>${TEAM_ROLES.map((r) => `<td>${r.can[k] ? `<span class="wf-yes">${UI.check}</span>` : `<span class="wf-no">—</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

/* ---------- Portal: team ----------
   The owner adds their own team. Managers handle listings, rates and requests; Staff answer requests.
   Team members see only this supplier's listings and requests, never payouts, documents or jobs.
   The team can't grow past the supplier's limit (5 unless Ops raises it). In the live site the team is the
   vendor_members table and supplier_portal.sql enforces the roles and the limit; in the demo it's kept in
   the supplier's record. */
const TEAM_DEFAULT_LIMIT = 5;
const teamLimit = (v) => (Number.isInteger(+v.team_limit) && v.team_limit !== null && v.team_limit !== "" ? +v.team_limit : TEAM_DEFAULT_LIMIT);
const liveTeam = {};   // vendor id -> rows from vendor_members (live site)
function teamRows(v) {
  if (isLive()) return (liveTeam[v.id] || []).map((m) => ({ id: m.id, name: m.name, email: m.email, role: m.role, status: m.status === "active" ? "Joined" : m.status === "invited" ? "Invited" : "Removed" }));
  return (v.team || []).map((m, i) => ({ id: String(i), ...m }));
}
const teamCount = (v) => teamRows(v).filter((m) => m.status !== "Removed").length;
const memberCan = (v, perm) => { const r = TEAM_ROLES.find((x) => x.key === (v.member ? v.role : "Owner")); return !!(r && r.can[perm]); };
const canPrice = (v) => !v.member || memberCan(v, "prices");
function memberSection(v, sec) {
  if (sec === "requests") return true;
  if (["items", "item", "import"].includes(sec)) return memberCan(v, "listings");
  return sec === "logout";
}
async function loadLiveTeam(v) {
  const { data, error } = await LIVE.client.from("vendor_members").select("*").eq("vendor_id", v.id).order("created_at");
  if (error) throw error;
  liveTeam[v.id] = data || [];
}
function teamHTML(v) {
  const rows = teamRows(v), used = teamCount(v), lim = teamLimit(v), full = used >= lim;
  const owner = { name: v.contact || v.company, email: v.email, role: "Owner", you: true };
  return `<div class="pt-reqs">${[owner, ...rows.filter((m) => m.status !== "Removed")].map((p) => `<div class="pt-req"><span class="pt-avatar">${esc((p.name || "?").slice(0, 1))}</span><div class="pt-req-b"><div class="pt-req-t"><b>${esc(p.name)}</b>${p.you ? `<span class="pt-tag">You</span>` : p.status ? `<span class="pt-tag ${p.status === "Joined" ? "ok" : "amber"}">${esc(p.status)}</span>` : ""}</div><div class="pt-req-s">${esc(p.email || "")}</div></div><div class="pt-req-a"><span class="pt-tag new">${esc(p.role)}</span>${p.you ? "" : `<button class="pt-icon-btn" type="button" data-rmm="${esc(p.id)}" title="Remove" aria-label="Remove ${esc(p.name)}">${UI.x}</button>`}</div></div>`).join("")}</div>
    <p class="muted small" id="teamUse" style="margin:12px 0 0"><b>${used} of ${lim}</b> team places used. Each person sees only your listings and requests.${full ? " To add more people, contact LOCATIONATY and we'll raise your limit." : ""}</p>
    ${full ? "" : `<div class="ob-inv" id="invForm">
      <div class="field"><label for="iv_n">Name</label><input id="iv_n" name="name" required maxlength="120" placeholder="e.g. Ahmed"></div>
      <div class="field"><label for="iv_e">Email</label><input id="iv_e" name="email" type="email" required maxlength="200" placeholder="name@company.com"></div>
      <div class="field"><label for="iv_r">Role</label><select id="iv_r" name="role">${TEAM_ROLES.filter((r) => r.key !== "Owner").map((r) => `<option>${r.key}</option>`).join("")}</select></div>
      <button class="pt-btn pt-btn-acc" type="button" data-invite>${UI.plus} Invite</button>
    </div>`}
    ${isLive() ? `<p class="muted small" style="margin:8px 0 0">Invited people create their login at <b>Supplier portal → Join your team</b> with the same email.</p>` : ""}
    <div style="margin-top:18px">${permTable()}</div>`;
}
function wireTeam(root, v, rerender) {
  const box = A.$("#invForm", root);
  const el = (n) => A.$(`[name="${n}"]`, box);
  const invite = async () => {
    const n = el("name").value.trim(), em = el("email").value.trim().toLowerCase(), okE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em), role = el("role").value;
    el("name").closest(".field").classList.toggle("invalid", !n);
    el("email").closest(".field").classList.toggle("invalid", !okE);
    if (!n || !okE) return;
    if (teamCount(v) >= teamLimit(v)) { A.toast(`Your team is at its limit of ${teamLimit(v)} people. Contact LOCATIONATY to raise it.`, 4000); return; }
    if (teamRows(v).some((m) => m.status !== "Removed" && String(m.email).toLowerCase() === em) || em === String(v.email || "").toLowerCase()) { A.toast("That person is already on your team"); return; }
    if (isLive()) {
      const { error } = await LIVE.client.from("vendor_members").insert({ vendor_id: v.id, name: n, email: em, role });
      if (error) { A.toast(LIVE.safeError(error), 4500); return; }
      await loadLiveTeam(v).catch(() => {});
    } else updateVendor(v.id, (x) => { x.team = [...(x.team || []), { name: n, email: em, role, status: "Invited" }]; });
    A.toast(`${n} invited as ${role}`); rerender();
  };
  if (box) box.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); invite(); } });
  root.addEventListener("click", async (e) => {
    if (e.target.closest("[data-invite]")) { invite(); return; }
    const b = e.target.closest("[data-rmm]"); if (!b) return;
    if (!A.armed(b, "Click again to remove")) return;
    if (isLive()) {
      const { error } = await LIVE.client.from("vendor_members").update({ status: "removed" }).eq("id", b.dataset.rmm);
      if (error) { A.toast(LIVE.safeError(error), 4500); return; }
      await loadLiveTeam(v).catch(() => {});
    } else updateVendor(v.id, (x) => { x.team.splice(+b.dataset.rmm, 1); });
    A.toast("Removed from team — they no longer have access"); rerender();
  });
}
function pTeam(main, v) {
  A.setTitle("Team");
  const draw = () => { main.innerHTML = `<div class="pt-head"><div><h1>Team & roles</h1><p>Invite the people who handle your listings and requests.</p></div></div><section class="pt-card" id="teamBox">${teamHTML(v)}</section>`; wireTeam(A.$("#teamBox"), v, () => pTeam(main, me())); };
  if (isLive() && !liveTeam[v.id]) { main.innerHTML = `<div class="pt-head"><div><h1>Team & roles</h1><p>Loading your team…</p></div></div>`; loadLiveTeam(v).then(draw, (err) => { A.toast(LIVE.safeError(err), 4500); liveTeam[v.id] = []; draw(); }); return; }
  draw();
}

/* ---------- Portal: join a supplier's team (live site) ----------
   An invited person makes a login with the email the owner invited. Their access comes from
   vendor_members once they confirm the email and sign in (join_supplier_team in supplier_portal.sql). */
function joinPage(q) {
  A.setTitle("Join your team");
  const live = isLive();
  view(`<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="102" height="22"><small>SUPPLIERS</small></div>
    <h1>Join your team</h1>
    ${live ? `<p class="muted">Use the email your company invited. You'll see only your company's listings and requests your role allows.</p>
    <form class="form" id="joinForm" novalidate style="gap:14px;margin-top:16px">
      <div class="field"><label for="je">Invited email</label><input id="je" name="e" type="email" autocomplete="email" required><span class="err">Enter the email you were invited with.</span></div>
      <div class="field"><label for="jp">Choose a password</label><input id="jp" name="p" type="password" autocomplete="new-password" minlength="8" required><span class="err">At least 8 characters.</span></div>
      <div class="banner" id="joinMsg" role="status" hidden style="margin:0"></div>
      <button class="btn btn-ink btn-block" type="submit">Create my login</button>
    </form>
    <p class="small" style="margin-top:14px">Already have a login? <a href="#/portal/login">Sign in</a></p>` : `<p class="muted">Team logins work on the live site. In this demo, open the supplier portal with a demo account.</p><a class="btn btn-ink" href="#/portal/login">Supplier sign in</a>`}
  </div></div>`);
  const f = A.$("#joinForm"); if (!f) return;
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const em = f.e.value.trim(), okE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em), okP = f.p.value.length >= 8;
    f.e.closest(".field").classList.toggle("invalid", !okE); f.p.closest(".field").classList.toggle("invalid", !okP);
    if (!okE || !okP) return;
    const btn = A.$("[type=submit]", f); btn.disabled = true;
    const r = await LIVE.signUpMember(em, f.p.value);
    btn.disabled = false;
    const msg = A.$("#joinMsg"); msg.hidden = false;
    if (r.error) { msg.className = "banner"; msg.textContent = r.error; return; }
    if (r.confirm) { msg.className = "banner green"; msg.textContent = `We sent a link to ${em}. Click it to confirm your email and join your team.`; offerResend(msg, em, "portal"); return; }
    if (!r.member) { msg.className = "banner"; msg.textContent = "We couldn't find an invitation for this email. Ask your company's account owner to invite you."; return; }
    A.go("#/portal");
  });
}

/* ---------- Portal: supplier setup guide ----------
   The first setup step is the supplier's own guide: their part of a booking, how to use the portal,
   the documents we need and what to upload. Producer and LOCATIONATY steps aren't shown here. */
function supplierGuideHTML(v) {
  const cat = MARKET_CATS[v.cat], ob = MARKET_ONBOARD[v.cat];
  const mySteps = MARKET_FLOWS[v.cat].filter((s) => s.who === "supplier");
  return `<h2>How LOCATIONATY works for you</h2><p class="ob-lead">${esc(ob.pitch)} LOCATIONATY handles the client, the contract and the payment. Here is your part.</p>
    <div class="sg-sec"><h3>Your part of a booking</h3><ol class="sg-steps">${mySteps.map((s) => `<li><b>${esc(s.t)}</b><span>${esc(s.d)}</span></li>`).join("")}<li><b>Get paid</b><span>Your rate reaches your bank within 7 days of the job.</span></li></ol></div>
    <div class="sg-sec"><h3>Using your studio</h3><ul class="sg-list">${SUPPLIER_GUIDE.portal.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ul></div>
    <div class="sg-sec"><h3>Documents we need</h3><p class="muted small" style="margin:0 0 8px">Upload them in the Documents step. Our team checks them once before your first booking.</p>${ob.docs.map(([d, n]) => `<div class="wf-doc"><span class="pt-check">${UI.check}</span><span>${esc(d)}<small>${esc(n)}</small></span></div>`).join("")}</div>
    <div class="sg-sec"><h3>What to upload for each ${esc(cat.noun)}</h3><ul class="sg-list">${SUPPLIER_GUIDE.uploads[v.cat].map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>${ob.tips.length ? `<p class="muted small" style="margin:10px 0 0">${ob.tips.map(esc).join(" ")}</p>` : ""}</div>`;
}

/* ---------- Portal: setup wizard ---------- */
function pSetup(main, v, q) {
  A.setTitle("Setup guide");
  const cat = MARKET_CATS[v.cat], ob = MARKET_ONBOARD[v.cat], st = obState(v);
  const k = ONBOARD_STEPS.some((s) => s.k === q.get("step")) ? q.get("step") : (ONBOARD_STEPS.find((s) => !st[s.k]) || ONBOARD_STEPS[ONBOARD_STEPS.length - 1]).k;
  const idx = ONBOARD_STEPS.findIndex((s) => s.k === k), pct = obPct(v);
  const next = ONBOARD_STEPS[idx + 1], prev = ONBOARD_STEPS[idx - 1];
  const go = (s) => A.go(`#/portal/setup?step=${s}`);
  const foot = (label = "Save and continue") => `<div class="ob-foot">${prev ? `<button type="button" class="pt-btn" data-go="${prev.k}">Back</button>` : "<span></span>"}<div style="display:flex;gap:8px">${next ? `<button type="button" class="pt-link" data-go="${next.k}">Skip for now</button>` : ""}<button type="submit" class="pt-btn pt-btn-acc">${label} ${UI.arrow}</button></div></div>`;
  let body = "";
  if (k === "how") body = supplierGuideHTML(v) + foot("Got it");
  else if (k === "profile") body = `<h2>Your company profile</h2><p class="ob-lead">This is what producers see on your supplier page.</p>
    <div class="mk-fields"><div class="field" style="grid-column:1/-1"><label for="o_about">About your company</label><textarea id="o_about" name="about" required placeholder="What you offer, years in business, who you've worked with.">${esc(v.about || "")}</textarea><span class="err">A short description, please.</span></div>
    <div class="field"><label for="o_contact">Contact person</label><input id="o_contact" name="contact" value="${esc(v.contact || "")}"></div>
    <div class="field"><label for="o_city">Area / city</label><input id="o_city" name="city" value="${esc(v.city || "")}" placeholder="e.g. Riyadh — Al Olaya"></div>
    <div class="field"><label for="o_phone">Phone / WhatsApp</label><input id="o_phone" name="phone" value="${esc(v.phone || "")}" required><span class="err">Required.</span></div>
    <div class="field"><label for="o_email">Email</label><input id="o_email" name="email" type="email" value="${esc(v.email || "")}" required><span class="err">Required.</span></div>
    <div class="field" style="grid-column:1/-1"><label for="o_web">Website <span class="opt">(optional)</span></label><input id="o_web" name="website" type="url" value="${esc(v.website || "")}" placeholder="https://"></div></div>${foot()}`;
  else if (k === "docs") body = `<h2>Documents</h2><p class="ob-lead">Our team checks these once before your first booking. Upload now, or tick if you'll send them on WhatsApp.</p>
    <div class="ob-docs">${ob.docs.map(([d, n], i) => { const have = v.onboard?.docs?.[i]; return `<div class="ob-doc ${have ? "ok" : ""}"><span class="pt-check">${have ? UI.check : ""}</span><div><b>${esc(d)}</b><small class="${/^Required/.test(n) ? "req" : ""}">${esc(n)}${typeof have === "string" ? ` · ${esc(have)}` : ""}</small></div><label class="pt-btn">${have ? "Replace" : "Upload"}<input type="file" hidden data-doc="${i}"></label><label class="ob-tick"><input type="checkbox" data-tick="${i}" ${have ? "checked" : ""}> Ready</label></div>`; }).join("")}</div>${foot()}`;
  else if (k === "listings") {
    const mine = getItems().filter((i) => i.vendor === v.id);
    body = `<h2>Your first ${esc(cat.nounPl)}</h2><p class="ob-lead">Start from a template — it's saved as a draft so you can add photos and your rate later. Or import your whole catalogue.</p>
      <div class="ob-starters">${ob.starters.map((s, i) => { const added = mine.some((m) => m.title === s.title); return `<div class="ob-starter ${added ? "added" : ""}"><span class="pt-co-ic">${ICONS[SUB_ICON[s.subtype] || CAT_ICON[v.cat]]}</span><b>${esc(s.title)}</b><small>${esc(s.subtype)} · per ${esc(s.unit)}</small>${added ? `<span class="pt-tag ok">${UI.check} Added</span>` : `<button type="button" class="pt-btn" data-starter="${i}">${UI.plus} Add</button>`}</div>`; }).join("")}</div>
      <div class="ob-alt"><a class="pt-btn" href="#/portal/import${v.website ? "?scan=1" : ""}">${UI.globe} ${v.website ? `<span>Import from</span> <span>${esc(v.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</span>` : "Import from my website"}</a><a class="pt-btn" href="#/portal/item/new">${UI.plus} Start from scratch</a><span class="muted small">${mine.length} listing${mine.length === 1 ? "" : "s"} so far</span></div>${foot()}`;
  } else if (k === "team") body = `<h2>Team & roles</h2><p class="ob-lead">Add the people who prep orders and answer requests. You can do this later.</p><div id="teamBox">${teamHTML(v)}</div>${foot()}`;
  else if (k === "payout") body = `<h2>Payouts</h2><p class="ob-lead">Where we send your money. You're paid your rate within 7 days of each job.</p>
    <div class="mk-fields"><div class="field"><label for="o_bank">Bank</label><select id="o_bank" name="bank">${["", "Al Rajhi Bank", "Saudi National Bank", "Riyad Bank", "SAB", "Alinma Bank", "Banque Saudi Fransi", "Arab National Bank", "Other"].map((b) => `<option value="${b}" ${v.payout?.bank === b ? "selected" : ""}>${b || "Choose…"}</option>`).join("")}</select></div>
    <div class="field"><label for="o_holder">Account holder</label><input id="o_holder" name="holder" value="${esc(v.payout?.holder || v.company)}"></div>
    <div class="field" style="grid-column:1/-1"><label for="o_iban">IBAN</label><input id="o_iban" name="iban" value="${esc(v.payout?.iban || "")}" placeholder="SA00 0000 0000 0000 0000 0000" style="font-family:var(--mono)" required><span class="hint">Saudi IBAN: SA followed by 22 digits.</span><span class="err">That doesn't look like a Saudi IBAN.</span></div>
    <div class="field" style="grid-column:1/-1"><span class="flabel">Get paid</span><div class="seg seg-sm">${["After each job", "Weekly", "Monthly"].map((f, i) => `<label><input type="radio" name="freq" value="${f}" ${(v.payout?.freq || "After each job") === f ? "checked" : ""}> ${f}</label>`).join("")}</div></div></div>
    <p class="muted small">Prototype: these details stay in this browser only.</p>${foot()}`;
  else {
    const s2 = obState(v);
    body = `<div class="ob-done ${s2.live ? "live" : ""}"><span class="ob-burst">${s2.live ? UI.check : ICONS[CAT_ICON[v.cat]]}</span><h2>${s2.live ? "You're live on LOCATIONATY" : "Almost there"}</h2><p class="ob-lead">${s2.live ? "Producers can find and request your listings now. New requests show up on your overview." : "Publish at least one listing with a rate to appear on the marketplace."}</p></div>
      <div class="pt-steps">${ONBOARD_STEPS.slice(0, -1).map((s) => `<a class="pt-step ${s2[s.k] ? "ok" : ""}" href="#/portal/setup?step=${s.k}"><span class="pt-check">${s2[s.k] ? UI.check : ""}</span><span>${s.t}</span>${UI.arrow}</a>`).join("")}</div>
      <div class="ob-foot"><button type="button" class="pt-btn" data-go="payout">Back</button><div style="display:flex;gap:8px"><a class="pt-btn" href="#/supplier/${v.id}">View my public page</a><a class="pt-btn pt-btn-acc" href="${s2.live ? "#/portal" : "#/portal/items"}">${s2.live ? "Go to my studio" : "Publish a listing"} ${UI.arrow}</a></div></div>`;
  }
  main.innerHTML = `<div class="pt-head"><div><h1>Set up ${esc(v.company)}</h1><p>${esc(cat.supplier)} · about 10 minutes · you can leave and come back</p></div><div class="ob-prog" title="${pct}% done"><span style="width:${pct}%"></span><b>${pct}%</b></div></div>
    <div class="ob" style="--acc:${cat.accent}">
      <nav class="pt-card ob-steps" aria-label="Setup steps">${ONBOARD_STEPS.map((s, i) => `<a href="#/portal/setup?step=${s.k}" class="${s.k === k ? "on" : ""} ${st[s.k] ? "ok" : ""}"><span class="ob-n">${st[s.k] ? UI.check : i + 1}</span>${s.t}</a>`).join("")}</nav>
      <form class="pt-card ob-body" id="obForm" novalidate>${body}</form>
    </div>`;
  const form = A.$("#obForm");
  if (k === "team") wireTeam(A.$("#teamBox"), v, () => pSetup(main, me(), q));
  form.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const s = e.target.closest("[data-starter]");
    if (s) {
      const t = ob.starters[+s.dataset.starter]; const all = getItems();
      all.unshift({ id: nextId("ITM", all, 5000), vendor: v.id, cat: v.cat, title: t.title, subtype: t.subtype, price: "", unit: t.unit, qty: 1, desc: "", photos: [], f: clone(t.f), status: "draft", source: "manual", created: A.TODAY, views: 0 });
      saveItems(all); A.toast(`${t.title} added as a draft`); pSetup(main, me(), q);
    }
  });
  form.addEventListener("change", (e) => {
    const d = e.target.closest("[data-doc]"), t = e.target.closest("[data-tick]");
    if (!d && !t) return;
    const i = (d || t).dataset.doc ?? t.dataset.tick;
    const mark = () => updateVendor(v.id, (x) => { x.onboard = x.onboard || {}; x.onboard.docs = x.onboard.docs || {}; if (d) x.onboard.docs[i] = d.files[0]?.name || true; else if (t.checked) x.onboard.docs[i] = x.onboard.docs[i] || true; else delete x.onboard.docs[i]; });
    // The file itself is kept as a private, versioned document for the verification review (js/verification.js).
    if (d && d.files[0] && window.VERIFICATION) {
      VERIFICATION.upload(v, +i, d.files[0]).then((r) => { if (r && r.error) return; mark(); A.toast("Uploaded — our team will check it"); pSetup(main, me(), q); });
      return;
    }
    mark();
    if (d) A.toast("Uploaded — our team will check it"); pSetup(main, me(), q);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form).entries());
    if (k === "profile") {
      const ok = { about: !!d.about.trim(), phone: !!d.phone.trim(), email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) };
      Object.entries(ok).forEach(([f, good]) => form.elements[f].closest(".field").classList.toggle("invalid", !good));
      if (Object.values(ok).includes(false)) return;
      updateVendor(v.id, (x) => Object.assign(x, { about: d.about.trim(), contact: d.contact.trim(), city: d.city.trim(), phone: d.phone.trim(), email: d.email.trim(), website: d.website.trim() }));
    }
    if (k === "payout") {
      const iban = (d.iban || "").replace(/\s+/g, "").toUpperCase();
      const good = /^SA\d{22}$/.test(iban);
      form.iban.closest(".field").classList.toggle("invalid", !good); if (!good) { form.iban.focus(); return; }
      updateVendor(v.id, (x) => { x.payout = { bank: d.bank, holder: d.holder, iban, freq: d.freq }; });
    }
    if (k === "how" || k === "team") updateVendor(v.id, (x) => { x.onboard = { ...(x.onboard || {}), [k]: true }; });
    if (k === "docs" && !obState(me())[k]) A.toast("Saved. Required documents are still missing — you can add them later.", 3500);
    if (next) go(next.k);
  });
}

/* ================= OPS → MARKETPLACE ================= */
const pendingCount = () => getItems().filter((i) => i.status === "review").length;
function opsAdminGate(main, opt = {}) {
  const u = LIVE.user();
  const after = opt.after || (() => opsMarket(main));
  const notice = LIVE.takeNotice();
  main.innerHTML = `<div class="ops-top"><div><h1>${esc(opt.title || "Suppliers")}</h1><div class="muted">${esc(opt.sub || "Live database · admin only")}</div></div></div>
    ${notice ? `<div class="banner" role="alert" style="max-width:520px">${esc(notice)}</div>` : ""}
    <section class="box" style="max-width:520px;padding:22px">
      ${u ? `<h2 style="font-size:17px;font-weight:600">${esc(u.email)} isn't an admin yet</h2>
        <p class="muted">In Supabase → SQL Editor, run:</p>
        <pre class="mono" style="white-space:pre-wrap;background:#f6f8f8;padding:12px;border-radius:6px;font-size:12px">insert into public.admins (user_id)
select id from auth.users where email = '${esc(u.email)}';</pre>
        <div style="display:flex;gap:8px"><button class="btn btn-sm btn-ink" type="button" id="admRe">I've done it — check again</button><button class="btn btn-sm" type="button" id="admOut">Sign out</button></div>`
      : `<h2 style="font-size:17px;font-weight:600">Admin sign in</h2><p class="muted">Sign in with the account you made an admin in Supabase.</p>
        <form class="form" id="admForm" novalidate style="gap:12px;max-width:none">
          <div class="field"><label for="ae">Email</label><input id="ae" name="e" type="email" autocomplete="email" required></div>
          <div class="field"><label for="ap">Password</label><input id="ap" name="p" type="password" autocomplete="current-password" required></div>
          <div class="banner" id="admErr" role="alert" hidden style="margin:0"></div>
          <div style="display:flex;gap:8px;align-items:center"><button class="btn btn-sm btn-ink" type="submit">Sign in</button><button class="btn btn-sm" type="button" id="admNew">Create admin login</button></div>
          <p class="muted small" style="margin:0">“Create admin login” makes an account with this email and password. Then make it an admin with the SQL line shown next.</p>
        </form>`}
    </section>`;
  const f = A.$("#admForm");
  const ERR = { invalid: "That email and password don't match.", confirm: "Please confirm your email first — check your inbox.", unavailable: "We couldn't load your account just now. Please try again." };
  const done = (r) => { if (!A.$("#admErr")) return; if (r.error) { const e = A.$("#admErr"); e.hidden = false; e.textContent = ERR[r.error] || r.error; if (r.error === "confirm") offerResend(e, f.e.value.trim(), "ops"); return; } if (r.confirm) { const e = A.$("#admErr"); e.hidden = false; e.textContent = "Check your inbox to confirm the email, then sign in."; offerResend(e, f.e.value.trim(), "ops"); return; } after(); };
  if (f) {
    f.addEventListener("submit", (e) => { e.preventDefault(); if (!f.e.value.trim() || !f.p.value) { done({ error: "Enter your email and password." }); return; } LIVE.signIn(f.e.value.trim(), f.p.value).then(done); });
    A.$("#admNew").addEventListener("click", () => { if (!f.e.value.trim() || f.p.value.length < 6) { A.toast("Enter an email and a password of 6+ characters"); return; } LIVE.adminSignUp(f.e.value.trim(), f.p.value).then(done); });
  } else {
    A.$("#admRe").addEventListener("click", () => LIVE.reload().then(() => (window.DB ? DB.ready() : null)).then(after, () => A.toast("Couldn't check just now. Please try again.", 4000)));
    A.$("#admOut").addEventListener("click", () => LIVE.signOut().then(after));
  }
}

/* ---------- Ops → Suppliers ---------- */
const siteState = (v) => (v.sync?.last ? `Imported ${A.fmtDate(v.sync.last)}${v.sync.auto ? ", syncs nightly" : ""}` : v.website ? "Not imported yet" : "No website");
/* "Open portal as" shows the admin a supplier's private pages, so each use is written to the audit log first. */
DB.define("audit_log", { lazy: true, seed: [] });
async function openAs(id) {
  if (isLive()) {
    if (!LIVE.isAdmin()) { A.toast("Only admins can open a supplier's portal"); return; }
    const { error } = await LIVE.client.rpc("log_portal_open", { p_vendor: id });
    if (error) { console.error(error); A.toast("Couldn't write this to the audit log, so the portal wasn't opened.", 5000); return; }
  } else DB.insert("audit_log", { at: new Date().toISOString(), actor_name: "Abdullah", action: "portal_open", entity: "vendors", entity_id: id });
  signIn(id); A.go("#/portal");
}
function opsMarket(main, sub) {
  if (isLive() && !LIVE.isAdmin()) return opsAdminGate(main, { title: "Suppliers", after: () => opsMarket(main, sub) });
  const picked = sub && vendorOf(sub); if (picked) return opsSupplier(main, picked);
  A.setTitle("Suppliers — Ops");
  const s = getSettings(); const items = getItems(); const vendors = getVendors(); const reqs = getReqs();
  const pending = items.filter((i) => i.status === "review");
  const R = window.RELIABILITY;
  main.innerHTML = `
    <div class="ops-top"><div><h1>Suppliers</h1><div class="muted">${vendors.length} suppliers. Fees and review rules are in <a href="#/ops/settings">Settings</a>.</div></div><div style="display:flex;gap:8px"><a class="btn btn-sm" href="#/market" target="_blank" rel="noopener">Public marketplace ↗</a>${isLive() ? `<button class="btn btn-sm" type="button" id="mkOut">Sign out</button>` : `<button class="btn btn-sm" type="button" id="mkReset" title="Remove everything added during a demo">Reset demo</button>`}</div></div>
    <div class="stats sp-stats">
      <a class="stat" href="#/ops/market"><b>${vendors.length}</b><span>Suppliers</span></a>
      <a class="stat" href="#/market" target="_blank" rel="noopener"><b>${items.filter(isPublic).length}</b><span>Live listings</span></a>
      <a class="stat ${pending.length ? "warn" : ""}" href="#/ops/market"><b>${pending.length}</b><span>Waiting for review</span></a>
      <a class="stat" href="#/ops/requests?s=new"><b>${OPS.waitingReqs()}</b><span>Requests waiting on supplier</span></a>
    </div>
    <div style="display:grid;gap:16px">
        <section class="box" id="mk-review"><div class="box-h"><h2>Waiting for review</h2><span class="muted small">Approve to publish</span></div>
          ${pending.map((i) => { const v = vendorOf(i.vendor); const minor = isMinor(i.cat, i.subtype, i.f?.age); return `<div class="qrow mk-qrow"><span class="mk-thumb-sm">${thumb(i, { small: true })}</span><div style="min-width:0"><div class="t">${esc(i.title)} <span class="mono muted">${i.id}</span></div><div class="s">${esc(v?.company)} · ${esc(i.subtype)} · ${A.fmtSAR(i.price)} / ${esc(i.unit)}${minor ? ` · guardian consent ${i.f?.guardianOk ? "✓ signed" : "✗ missing"}` : ""}${(i.photos || []).length ? ` · ${i.photos.length} photos` : " · no photos"}</div></div><div style="display:flex;gap:6px"><button class="btn btn-sm" type="button" data-rev="${i.id}" data-to="rejected">Reject</button><button class="btn btn-sm btn-ink" type="button" data-rev="${i.id}" data-to="live">Approve</button></div></div>`; }).join("") || `<div class="qrow"><span></span><div class="s">Nothing waiting. New supplier listings land here when review is on for their category.</div></div>`}
        </section>
        <section class="box" id="suppliers"><div class="box-h"><h2>All suppliers</h2>${R ? `<a class="small" href="#/ops/reliability">How points work</a>` : ""}</div>
          <div style="overflow-x:auto"><table class="dtable"><thead><tr><th>Supplier</th><th>Category</th><th>Live</th><th>Requests</th>${R ? "<th>Points</th><th>Standing</th>" : ""}<th>Fee override</th><th>Team limit</th><th>Status</th><th></th></tr></thead><tbody>
          ${vendors.map((v) => { const p = R && R.points(v.id), st = R && R.standing(p); return `<tr><td><a href="#/ops/market/${v.id}" style="font-weight:500">${esc(v.company)}</a><div class="muted small">${esc(v.contact)}${v.verified ? "" : ` · <span style="color:var(--amber)">not verified</span>`}</div></td>
            <td>${MARKET_CATS[v.cat].label}<div class="muted small">Setup ${obPct(v)}%</div></td><td class="mono">${items.filter((i) => i.vendor === v.id && i.status === "live").length}</td><td class="mono"><a href="#/ops/requests?v=${v.id}">${reqs.filter((r) => r.vendor === v.id).length}</a></td>
            ${R ? `<td><a class="mono" href="#/ops/market/${v.id}">${p}/${R.START}</a></td><td><span class="tag ${st[1]}">${st[0]}</span></td>` : ""}
            <td><input class="sp-in" type="number" min="0" max="100" step="1" data-vfee="${v.id}" value="${v.markup ?? ""}" placeholder="${s.markup[v.cat]}%" aria-label="Fee override: ${esc(v.company)}"></td>
            <td>${v.individual ? `<span class="muted small">—</span>` : `<input class="sp-in" type="number" min="0" max="200" step="1" data-vteam="${v.id}" value="${teamLimit(v)}" aria-label="Team limit: ${esc(v.company)}">`}</td>
            <td><select data-vstat="${v.id}" style="height:30px" aria-label="Status: ${esc(v.company)}">${["Active", "Paused"].map((o) => `<option ${(v.status || "Active") === o ? "selected" : ""}>${o}</option>`).join("")}</select></td>
            <td style="text-align:end"><a class="btn btn-sm" href="#/ops/market/${v.id}">Open</a></td></tr>`; }).join("")}
          </tbody></table></div>
          <p class="muted small" style="margin:0;padding:10px 14px">A fee override replaces the category fee for that supplier.</p>
        </section>
    </div>`;
  main.onclick = (e) => {
    const r = e.target.closest("[data-rev]");
    if (r) { const all = getItems(); const it = all.find((x) => x.id === r.dataset.rev); it.status = r.dataset.to; if (r.dataset.to === "live") it.approved = true; saveItems(all); A.toast(r.dataset.to === "live" ? `${it.title} is live` : "Rejected — supplier will see “Not approved”"); opsMarket(main); return; }
    if (e.target.id === "mkOut") { LIVE.signOut().then(() => A.go("#/ops")); return; }
    if (e.target.id === "mkReset") { if (!A.armed(e.target, "Click again to reset")) return; Object.values(K).forEach((k) => { try { localStorage.removeItem(k); } catch {} }); A.saveLeads(A.getLeads().filter((l) => !/^MKT-/.test(l.ref))); A.toast("Marketplace demo reset"); opsMarket(main); }
  };
  main.onchange = (e) => {
    const f = e.target.closest("[data-vfee]"), st = e.target.closest("[data-vstat]"), tl = e.target.closest("[data-vteam]");
    if (!f && !st && !tl) return;
    const vs = getVendors(); const v = vs.find((x) => x.id === (f ? f.dataset.vfee : st ? st.dataset.vstat : tl.dataset.vteam));
    if (tl) { const n = Math.round(+tl.value); if (!Number.isFinite(n) || n < 0 || n > 200 || tl.value === "") { A.toast("Team limit is a number from 0 to 200"); tl.value = teamLimit(v); return; } v.team_limit = n; A.toast(`${v.company}: team limit set to ${n}`); }
    else if (f) { v.markup = f.value === "" ? null : Math.max(0, Math.min(100, +f.value)); A.toast(v.markup === null ? `${v.company}: back to category fee` : `${v.company}: fee set to ${v.markup}%`); }
    else { v.status = st.value; A.toast(`${v.company} ${st.value === "Paused" ? "paused — listings hidden" : "active"}`); }
    saveVendors(vs);
  };
}

/* One supplier: requests, reliability history and who opened their portal. */
function opsSupplier(main, v, fresh) {
  // The audit log is long, so only this supplier's rows are read, once per visit to the page.
  if (isLive() && !fresh) DB.fetch("audit_log", "entity_id", [v.id], { fresh: true }).then(() => { if (main.isConnected && location.hash.startsWith("#/ops/market/" + v.id)) opsSupplier(main, vendorOf(v.id) || v, true); });
  A.setTitle(`${v.company} — Ops`);
  const items = getItems().filter((i) => i.vendor === v.id), reqs = getReqs().filter((r) => r.vendor === v.id), R = window.RELIABILITY;
  const st = R && R.standing(R.points(v.id));
  const opens = DB.all("audit_log", (a) => a.action === "portal_open" && a.entity_id === v.id).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const cat = MARKET_CATS[v.cat];
  main.innerHTML = `<div class="small"><a href="#/ops/market">← Suppliers</a></div>
    <div class="ops-top"><div><h1>${esc(v.company)}</h1><div class="muted">${esc(cat.supplier)} · ${esc(v.city || "Riyadh")} · ${esc(v.contact || "")} · ${v.verified ? "Verified" : "Not verified"}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${window.VERIFICATION ? `<a class="btn btn-sm" href="#/ops/verification?v=${v.id}">Documents</a>` : v.verified ? "" : `<button class="btn btn-sm" type="button" data-verify="${v.id}">Verify</button>`}<a class="btn btn-sm" href="#/supplier/${v.id}" target="_blank" rel="noopener">Public page ↗</a><button class="btn btn-sm btn-ink" type="button" data-as="${v.id}">Open portal as</button></div></div>
    <div class="stats sp-stats">
      <div class="stat"><b>${items.filter((i) => i.status === "live").length}</b><span>Live listings</span></div>
      <a class="stat" href="#/ops/requests?v=${v.id}"><b>${reqs.length}</b><span>Requests</span></a>
      ${R ? `<a class="stat ${st[1] === "green" ? "" : "warn"}" href="#sp-rel"><b>${R.points(v.id)}/${R.START}</b><span>Points · ${st[0]}</span></a>` : ""}
      <div class="stat"><b>${v.individual ? "—" : `${v.team ? teamCount(v) : 0}/${teamLimit(v)}`}</b><span>Team places used</span></div>
    </div>
    <div class="ops-cols">
      <section class="box"><div class="box-h"><h2>Latest requests</h2><a class="small" href="#/ops/requests?v=${v.id}">See all</a></div>
        ${reqs.slice(0, 5).map((r) => { const it = itemOf(r.item); return `<div class="qrow"><span class="pri ${r.status === "New" ? "med" : ""}"></span><div style="min-width:0"><div class="t">${esc(it?.title || r.item)}</div><div class="s">${esc(r.company)} · ${A.fmtDate(r.from)} · <span class="mono">${r.ref}</span></div></div><span class="tag ${r.status === "Accepted" ? "green" : r.status === "Declined" ? "red" : "amber"}">${r.status === "New" ? "Waiting on supplier" : r.status === "Accepted" ? "Available" : "Not available"}</span></div>`; }).join("") || `<div class="td-none">No requests yet.</div>`}</section>
      <section class="box"><div class="box-h"><h2>Portal opened by an admin</h2><span class="muted small">Every use is logged</span></div>
        ${opens.slice(0, 8).map((a) => `<div class="qrow"><span class="pri"></span><div class="t">${esc(a.actor_name || (DB.all("staff").find((x) => x.id === a.actor_staff) || {}).name || "Admin")}</div><span class="small muted">${new Date(a.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" })}</span></div>`).join("") || `<div class="td-none">Never.</div>`}
        <div class="box-h" style="border-top:1px solid var(--line);border-bottom:0"><span>Website import</span><span class="muted small">${esc(siteState(v))}</span></div></section>
    </div>
    ${R ? `<div id="sp-rel" class="rl-cols" style="margin-top:16px"></div>` : ""}`;
  if (R) R.mount(A.$("#sp-rel"), v, () => opsSupplier(main, vendorOf(v.id)));
  main.onclick = (e) => {
    const j = e.target.closest('a[href="#sp-rel"]'); if (j) { e.preventDefault(); A.$("#sp-rel").scrollIntoView({ behavior: "smooth" }); return; }
    const as = e.target.closest("[data-as]"); if (as) { openAs(as.dataset.as); return; }
    const vf = e.target.closest("[data-verify]"); if (vf) { const vs = getVendors(); vs.find((x) => x.id === vf.dataset.verify).verified = true; saveVendors(vs); A.toast("Supplier verified"); opsSupplier(main, vendorOf(v.id)); }
  };
}

/* ---------- Ops → Settings: pricing and review rules ---------- */
function opsSettings(main) {
  if (isLive() && !LIVE.isAdmin()) return opsAdminGate(main, { title: "Settings", after: () => opsSettings(main) });
  A.setTitle("Settings — Ops");
  const s = getSettings(), ex = 1000;
  main.innerHTML = `<div class="ops-top"><div><h1>Settings</h1><div class="muted">Pricing and review rules for the marketplace</div></div></div><div style="max-width:640px">
        <section class="box" id="mk-fee"><div class="box-h"><h2>Service fee (markup)</h2><span class="muted small">Added on top of the supplier's rate</span></div>
          <form id="feeForm" style="padding:14px;display:grid;gap:14px">
            <label class="check" style="margin:0"><input type="checkbox" name="markupOn" ${s.markupOn ? "checked" : ""}> <span><b style="font-weight:500">Add a service fee to supplier prices</b><br><span class="muted small">Off = clients see the supplier's own rate.</span></span></label>
            <table class="qtable"><thead><tr><th>Category</th><th class="num">Fee %</th><th class="num">SAR ${ex.toLocaleString("en-US")} becomes</th></tr></thead><tbody>
              ${CAT_KEYS.map((k) => `<tr><td>${MARKET_CATS[k].label}</td><td class="num"><input type="number" min="0" max="100" step="0.5" name="fee_${k}" value="${s.markup[k]}" style="width:80px"></td><td class="num" data-ex="${k}"></td></tr>`).join("")}
            </tbody></table>
            <div class="field"><label for="round">Round client prices to the nearest</label><select id="round" name="round">${[1, 5, 10, 50].map((r) => `<option value="${r}" ${+s.round === r ? "selected" : ""}>SAR ${r}</option>`).join("")}</select></div>
            <label class="check" style="margin:0"><input type="checkbox" name="showSupplierClientPrice" ${s.showSupplierClientPrice ? "checked" : ""}> <span>Show suppliers the client price in their portal<br><span class="muted small">They see their rate, the service fee and the client price.</span></span></label>
            <div><span class="flabel" style="font-size:14px;font-weight:500">Review new listings before they go live</span>
              <div class="seg seg-sm" style="margin-top:8px">${CAT_KEYS.map((k) => `<label><input type="checkbox" name="rev_${k}" ${s.review[k] ? "checked" : ""}> ${MARKET_CATS[k].label}</label>`).join("")}</div>
              <span class="muted small">Recommended on for casting, so a person checks consent and photos of children.</span></div>
            <div><button class="btn btn-sm btn-ink" type="submit">Save settings</button></div>
          </form>
        </section>
  </div>`;
  const ff = A.$("#feeForm");
  const updEx = () => CAT_KEYS.forEach((k) => {
    const on = ff.markupOn.checked; const pct = +ff[`fee_${k}`].value || 0; const r = +ff.round.value || 1;
    A.$(`[data-ex="${k}"]`, ff).textContent = A.fmtSAR(on && pct ? Math.round((ex * (1 + pct / 100)) / r) * r : ex);
  });
  updEx(); ff.addEventListener("input", updEx);
  ff.addEventListener("submit", (e) => {
    e.preventDefault();
    const n = { markupOn: ff.markupOn.checked, round: +ff.round.value, showSupplierClientPrice: ff.showSupplierClientPrice.checked, markup: {}, review: {} };
    CAT_KEYS.forEach((k) => { n.markup[k] = Math.max(0, Math.min(100, +ff[`fee_${k}`].value || 0)); n.review[k] = ff[`rev_${k}`].checked; });
    saveSettings(n); A.toast("Service fee saved — marketplace prices updated"); opsSettings(main);
  });
}

/* ---------- Password reset (#/account/reset) ----------
   The emailed link signs the person in for a password change only (a "recovery" session). */
function resetPage(m, q) {
  A.setTitle("Set a new password");
  const live = isLive();
  const bad = q.get("link") === "bad";
  const can = live && !bad && (LIVE.inRecovery() || LIVE.user());
  const card = (body) => view(`<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="102" height="22"><small>ACCOUNT</small></div>
    <h1>Set a new password</h1>${body}</div></div>`);
  if (!live) return card(`<p class="muted">Password reset works on the live site. This demo keeps everything in your browser — use the <a href="#/portal/login">demo accounts</a> instead.</p>`);
  if (!can) return card(`<div class="banner" role="alert" style="margin:12px 0">${bad ? "That reset link is invalid or has expired." : "Open the reset link from your email to set a new password."}</div>
    <p class="muted">You can ask for a new link on the sign-in page.</p><a class="btn btn-ink" href="#/portal/login?forgot=1">Ask for a new link</a>`);
  card(`<p class="muted">Signed in as ${esc(LIVE.user()?.email || "")} to change your password.</p>
    <form class="form" id="rsForm" novalidate style="gap:14px;margin-top:16px">
      <div class="field"><label for="rp1">New password</label><input id="rp1" name="p1" type="password" autocomplete="new-password" required minlength="8"><span class="err">At least 8 characters.</span></div>
      <div class="field"><label for="rp2">Confirm new password</label><input id="rp2" name="p2" type="password" autocomplete="new-password" required><span class="err">The two passwords don't match.</span></div>
      <div class="banner" id="rsMsg" role="alert" hidden style="margin:0"></div>
      <button class="btn btn-ink btn-block" type="submit">Save new password</button>
    </form>`);
  const f = A.$("#rsForm");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const okLen = f.p1.value.length >= 8, okSame = okLen && f.p2.value === f.p1.value;
    f.p1.closest(".field").classList.toggle("invalid", !okLen); f.p2.closest(".field").classList.toggle("invalid", okLen && !okSame);
    if (!okLen) { f.p1.focus(); return; }
    if (!okSame) { f.p2.focus(); return; }
    const btn = A.$("[type=submit]", f); btn.disabled = true; btn.textContent = "Saving…";
    const failed = () => { btn.disabled = false; btn.textContent = "Save new password"; const msg = A.$("#rsMsg"); if (msg) { msg.hidden = false; msg.className = "banner"; msg.textContent = "Something went wrong. Please try again."; } };
    LIVE.updatePassword(f.p1.value).then((r) => {
      const msg = A.$("#rsMsg"); if (!msg) return;
      btn.disabled = false; btn.textContent = "Save new password";
      msg.hidden = false;
      if (r.error) { msg.className = "banner"; msg.textContent = r.error; return; }
      f.p1.value = ""; f.p2.value = "";
      A.$$("input, button", f).forEach((x) => { x.disabled = true; });
      msg.className = "banner green"; msg.innerHTML = `Your password has been changed. <a href="#/portal">Go to the supplier portal</a>`;
    }, failed);
  });
}

/* ---------- Wiring ---------- */
function init(api) {
  A = api;
  A.routes.unshift(
    [/^\/account\/reset$/, resetPage],
    [/^\/market(?:\/(\w+))?$/, market],
    [/^\/item\/(ITM-\d+)$/, itemPage],
    [/^\/supplier\/(V-\d+)$/, supplierPage],
    [/^\/suppliers$/, suppliersPage],
    [/^\/portal(?:\/(\w+))?(?:\/([\w-]+))?$/, portal]
  );
}
return { init, homeSection, opsMarket, opsSettings, opsAdminGate, pendingCount, hooks, UI, thumb, api: { getVendors, saveVendors, getItems, saveItems, getReqs, signIn, nextId, me, vendorOf, itemOf, clientPrice, isPublic, splitHTML, showsSplit, offerResend } };
})();
