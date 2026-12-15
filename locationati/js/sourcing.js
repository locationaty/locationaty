/* Location sourcing (brief §02): the Riyadh-first location database and its CRM.
   Ops → Sourcing lists every location from first sighting to published listing;
   each record holds photos, map pin, decision-maker, spaces with measurement labels,
   pricing, provenance and history. Routes: #/ops/sourcing, #/ops/sourcing/LOC-5001,
   #/ops/sourcing/sources. Data: js/db.js tables defined below (supabase/sourcing.sql). */

window.SOURCING = (() => {
"use strict";
let A;
const T = ["sources", "location_sources", "contacts", "location_contacts", "location_photos", "location_spaces", "pin_tasks", "location_events"];
DB.define("location_categories", { key: "code", seed: () => SRC_CATEGORIES, view: "location_categories" });
T.forEach((n) => DB.define(n, { seed: () => SRC_SEED[n] }));
DB.define("locations", { seed: () => SRC_SEED.locations });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STAGE = Object.fromEntries(SRC_STAGES);
const ORDER = SRC_STAGES.map(([k]) => k);
const cat = (code) => DB.get("location_categories", code) || { code, name: code || "—", grp: "additional" };
const staffName = (id) => (DB.get("staff", id) || {}).name || "";
const nowISO = () => new Date().toISOString();
const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const txt = (v) => (String(v ?? "").trim() || null);
const panels = [];   // side panels other modules add to a location record (e.g. outreach)

/* ---------- Rules (same as public.location_readiness in sourcing.sql) ---------- */
function readiness(l) {
  const dm = DB.all("location_contacts", (c) => c.location_id === l.id && c.decision_maker && c.authority === "verified").length > 0;
  const photos = DB.all("location_photos", (p) => p.location_id === l.id && p.approved).length;
  return {
    pin: l.lat != null && !!l.pin_verified,
    decision_maker: dm,
    verified: !!l.last_verified_on,
    legally_cleared: l.consent === "granted" && !!l.contract_signed_on,
    priced: l.supplier_cost != null && l.sell_price != null,
    photos: photos >= 3
  };
}
const READY_LABEL = { pin: "Verified map pin", decision_maker: "Verified decision-maker", verified: "Field-verified", legally_cleared: "Consent + signed agreement", priced: "Cost and sell price", photos: "3+ approved photos" };
const missing = (l) => Object.entries(readiness(l)).filter(([, ok]) => !ok).map(([k]) => READY_LABEL[k]);
/* What has to be true before a location can enter a stage. */
function gate(l, stage) {
  const r = readiness(l);
  if (stage === "deduplicated" && dupCandidates(l).length) return ["Resolve the possible duplicates first"];
  if (stage === "contracted") return [!r.decision_maker && READY_LABEL.decision_maker, !r.legally_cleared && READY_LABEL.legally_cleared, l.supplier_cost == null && "Agreed cost"].filter(Boolean);
  if (stage === "data_complete" || stage === "published") return missing(l);
  return [];
}

/* ---------- Duplicates: same normalised name, or within 120 m in the same category ---------- */
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, " ").replace(/\b(al|the|riyadh)\b/g, " ").replace(/\s+/g, " ").trim();
function metres(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function dupCandidates(l, list) {
  const n = norm(l.name);
  return (list || DB.all("locations")).filter((x) => x.id !== l.id && !x.duplicate_of && x.stage !== "declined" && (
    (n && norm(x.name) === n) ||
    (l.lat != null && x.lat != null && x.category_code === l.category_code && metres(l, x) < 120)));
}

/* ---------- Map links ---------- */
function parsePin(s) {
  const m = String(s || "").match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
  return m ? { lat: +(+m[1]).toFixed(6), lng: +(+m[2]).toFixed(6) } : null;
}
const mapsLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;
const mapsSearch = (q) => `https://www.google.com/maps/search/${encodeURIComponent(q)}`;

/* ---------- Writes that also leave a trail ---------- */
function logEvent(locId, kind, detail) {
  DB.insert("location_events", { location_id: locId, at: nowISO(), staff_id: (DB.me() || {}).id || null, kind, detail });
}
function setStage(l, stage) {
  const why = gate(l, stage);
  if (why.length && ORDER.indexOf(stage) > ORDER.indexOf(l.stage) && stage !== "declined" && stage !== "inactive") {
    A.toast(`Can't move to ${STAGE[stage]} yet: ${why.join(", ")}`, 5000);
    return false;
  }
  DB.update("locations", l.id, { stage });
  logEvent(l.id, "stage", `${STAGE[l.stage]} → ${STAGE[stage]}`);
  return true;
}
function newLocationId() {
  const used = new Set(DB.all("locations").map((x) => x.id));
  let n = Math.floor(Date.now() / 1000) - 1700000000;
  while (used.has("LOC-" + n)) n++;
  return "LOC-" + n;
}
function createLocation(f) {
  if (!(DB.get("sources", f.source_id) || {}).enabled) throw new Error("This source is switched off. Switch it on in Sources first.");
  const l = DB.insert("locations", {
    id: newLocationId(), name: f.name, category_code: f.category_code, city: f.city || "Riyadh", neighborhood: f.neighborhood || null, address: f.address || null,
    private_address: !!f.private_address, lat: f.lat ?? null, lng: f.lng ?? null, pin_verified: false, description: f.description || null,
    access_rules: null, filming_suitability: null, availability: null, parking_spaces: null, power: null, ac: null, toilets: null, noise: null, loading_access: null,
    owner_ask: null, cost_limit: null, supplier_cost: null, sell_price: null, consent: "none", contract_signed_on: null, usage_rights: null, last_verified_on: null,
    stage: "discovered", assigned_to: f.assigned_to || null, next_action: f.next_action || "Review and check for duplicates", next_action_due: A.TODAY,
    duplicate_of: null, internal_notes: null, created_at: nowISO(), updated_at: nowISO()
  });
  DB.insert("location_sources", { location_id: l.id, source_id: f.source_id, external_ref: f.external_ref || null, url: f.source_url || null, found_at: nowISO() });
  if (f.contact_name) {
    const c = DB.insert("contacts", { name: f.contact_name, phone: f.contact_phone || null, email: f.contact_email || null, preferred_lang: "ar", created_at: nowISO() });
    DB.insert("location_contacts", { location_id: l.id, contact_id: c.id, role: f.contact_role || "owner", authority: "unknown", decision_maker: false });
  }
  logEvent(l.id, f.import ? "import" : "created", f.import ? `Imported from ${(DB.get("sources", f.source_id) || {}).name}` : "Added by hand");
  return l;
}

/* ---------- List ---------- */
const STAGE_TAG = { discovered: "", deduplicated: "", reviewed: "", contacted: "teal", interested: "teal", negotiation: "amber", contracted: "amber", data_complete: "amber", published: "green", inactive: "red", declined: "red" };
const stageTag = (s) => `<span class="tag ${STAGE_TAG[s]}">${esc(STAGE[s])}</span>`;

function listPage(main, q) {
  A.setTitle("Location sourcing");
  const f = { stage: q.get("stage") || "", cat: q.get("cat") || "", who: q.get("who") || "", flag: q.get("flag") || "", q: q.get("q") || "" };
  const all = DB.all("locations", (l) => !l.duplicate_of);
  const flags = {
    pin: ["Need a pin", (l) => !(l.lat != null && l.pin_verified)],
    photos: ["Missing photos", (l) => !readiness(l).photos],
    dm: ["No decision-maker", (l) => !readiness(l).decision_maker],
    dup: ["Possible duplicates", (l) => ["discovered", "deduplicated", "reviewed"].includes(l.stage) && dupCandidates(l, all).length > 0],
    due: ["Next action due", (l) => l.next_action_due && l.next_action_due <= A.TODAY && !["declined", "inactive"].includes(l.stage)]
  };
  const open = all.filter((l) => !["published", "inactive", "declined"].includes(l.stage));
  let list = all.filter((l) => (!f.stage || l.stage === f.stage) && (!f.cat || l.category_code === f.cat) && (!f.who || l.assigned_to === f.who) && (!f.flag || (flags[f.flag][1](l) && (f.flag === "dup" || f.flag === "due" || !["declined", "inactive"].includes(l.stage)))));
  if (f.q) { const w = f.q.toLowerCase().split(/\s+/); list = list.filter((l) => { const h = `${l.id} ${l.name} ${l.neighborhood || ""} ${cat(l.category_code).name}`.toLowerCase(); return w.every((x) => h.includes(x)); }); }
  list.sort((a, b) => (a.next_action_due || "9").localeCompare(b.next_action_due || "9") || ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage));
  const link = (o) => { const u = new URLSearchParams(Object.entries({ ...f, ...o }).filter(([, v]) => v)); return "#/ops/sourcing" + (u.toString() ? "?" + u : ""); };
  const cats = DB.all("location_categories");
  const staff = DB.all("staff");

  main.innerHTML = `
    <div class="ops-top"><div><h1>Location sourcing</h1><div class="muted">${all.length} locations · ${open.length} in progress · ${all.filter((l) => l.stage === "published").length} published · Riyadh first</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-sm" href="#/ops/sourcing/sources">Sources</a><button class="btn btn-sm" type="button" id="srcImport">Import venues.csv</button><button class="btn btn-sm btn-ink" type="button" id="srcAdd">Add location</button></div></div>
    <div class="stats">${Object.entries(flags).map(([k, [label, fn]]) => { const n = (k === "dup" || k === "due" ? all : open).filter(fn).length; return `<a class="stat ${n && (k === "due" || k === "dup") ? "warn" : ""} ${f.flag === k ? "on" : ""}" href="${link({ flag: f.flag === k ? "" : k })}"><b>${n}</b><span>${label}</span></a>`; }).join("")}</div>
    <div class="ops-filters">${[["", "All"], ...SRC_STAGES].map(([k, lb]) => `<a role="button" aria-pressed="${f.stage === k}" href="${link({ stage: k })}">${esc(lb)} <span class="mono muted">${k ? all.filter((l) => l.stage === k).length : all.length}</span></a>`).join("")}</div>
    <form class="src-tools" id="srcForm">
      <input type="search" name="q" value="${esc(f.q)}" placeholder="Search name, district or ID…" aria-label="Search locations">
      <select name="cat" aria-label="Category"><option value="">Any category</option>${Object.entries(SRC_GROUPS).map(([g, gl]) => `<optgroup label="${esc(gl)}">${cats.filter((c) => c.grp === g).map((c) => `<option value="${c.code}" ${f.cat === c.code ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</optgroup>`).join("")}</select>
      <select name="who" aria-label="Assigned to"><option value="">Anyone</option>${staff.map((s) => `<option value="${s.id}" ${f.who === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>
    </form>
    <div class="box" style="overflow-x:auto"><table class="dtable"><thead><tr><th>ID</th><th>Location</th><th>Stage</th><th>Ready to book</th><th>Decision-maker</th><th>Assigned</th><th>Next action</th></tr></thead><tbody>
      ${list.map((l) => {
        const r = readiness(l); const ok = Object.values(r).filter(Boolean).length;
        const dm = DB.all("location_contacts", (c) => c.location_id === l.id && c.decision_maker)[0];
        const late = l.next_action_due && l.next_action_due < A.TODAY;
        return `<tr><td class="mono"><a href="#/ops/sourcing/${l.id}">${l.id}</a></td>
          <td style="white-space:normal;min-width:200px"><a href="#/ops/sourcing/${l.id}" style="text-decoration:none"><b style="font-weight:500">${esc(l.name)}</b></a><div class="small muted">${esc(l.neighborhood || l.city)} · ${esc(cat(l.category_code).name)}</div></td>
          <td>${stageTag(l.stage)}${l.stage === "published" && ok < 6 ? ` <span class="tag red" title="Hidden from the website until it is ready again">Published, not ready</span>` : ""}</td>
          <td><span class="bar"><i class="${ok < 6 ? "lo" : ""}" style="width:${Math.round(ok / 6 * 100)}%"></i></span><span class="mono">${ok}/6</span></td>
          <td>${dm ? esc((DB.get("contacts", dm.contact_id) || {}).name) + (dm.authority === "verified" ? "" : ` <span class="tag amber">${esc(dm.authority)}</span>`) : `<span class="muted">—</span>`}</td>
          <td>${esc(staffName(l.assigned_to)) || `<span class="tag red">Unassigned</span>`}</td>
          <td class="small" style="white-space:normal;min-width:180px">${esc(l.next_action || "—")}${l.next_action_due ? ` <span class="tag ${late ? "red" : l.next_action_due === A.TODAY ? "amber" : ""}">${late ? "overdue" : A.fmtDate(l.next_action_due)}</span>` : ""}</td></tr>`;
      }).join("") || `<tr><td colspan="7" class="muted">No locations match. Clear a filter.</td></tr>`}
    </tbody></table></div>`;

  const form = A.$("#srcForm", main);
  let tm;
  const apply = () => { const d = new FormData(form); A.goQuiet(link({ q: d.get("q").trim(), cat: d.get("cat"), who: d.get("who") })); };
  form.addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  form.addEventListener("change", (e) => { if (e.target !== form.q) apply(); });
  form.q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(apply, 350); });
  A.$("#srcAdd", main).addEventListener("click", addModal);
  A.$("#srcImport", main).addEventListener("click", () => (window.SRC_IMPORT ? SRC_IMPORT.open((n) => { A.toast(`${n} location${n === 1 ? "" : "s"} imported`); listPage(main, q); }) : A.toast("Import isn't installed")));
}

/* ---------- Add a location ---------- */
function modal(html) {
  const md = document.createElement("div");
  md.className = "modal"; md.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(md);
  const h = md.querySelector("h2"); if (h) { h.id = h.id || `mdT${Date.now()}`; md.firstChild.setAttribute("aria-labelledby", h.id); } // the dialog is named by its heading
  const opener = document.activeElement;
  const close = () => { md.remove(); document.removeEventListener("keydown", onKey); if (opener && opener.isConnected) opener.focus(); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  md.addEventListener("click", (e) => { if (e.target === md || e.target.closest("[data-close]")) close(); });
  return { md, close };
}
const catOptions = (cur) => Object.entries(SRC_GROUPS).map(([g, gl]) => `<optgroup label="${esc(gl)}">${DB.all("location_categories", (c) => c.grp === g).map((c) => `<option value="${c.code}" ${cur === c.code ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</optgroup>`).join("");

function addModal() {
  const sources = DB.all("sources", (s) => s.enabled);
  const { md, close } = modal(`<header><h2>Add a location</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <form class="mb form" id="addF" novalidate style="max-width:none;gap:14px">
      <div class="row2"><div class="field"><label for="aN">Name</label><input id="aN" name="name" required><span class="err">At least 2 characters.</span></div>
        <div class="field"><label for="aC">Category</label><select id="aC" name="category_code" required><option value="">Choose…</option>${catOptions("")}</select><span class="err">Pick a category.</span></div></div>
      <div class="row2"><div class="field"><label for="aD">District</label><input id="aD" name="neighborhood" placeholder="e.g. Al Malqa"></div>
        <div class="field"><label for="aP">Map pin <span class="opt">(Google Maps link or "lat, lng")</span></label><input id="aP" name="pin" placeholder="24.7136, 46.6753"><span class="hint">Leave empty if unknown — you can open a pin research task.</span></div></div>
      <div class="field"><label for="aDesc">Short visual description <span class="opt">(optional)</span></label><textarea id="aDesc" name="description" rows="2" style="min-height:60px"></textarea></div>
      <div class="row2"><div class="field"><label for="aS">Found through</label><select id="aS" name="source_id">${sources.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></div>
        <div class="field"><label for="aU">Source link <span class="opt">(optional)</span></label><input id="aU" name="source_url" type="url" placeholder="https://"></div></div>
      <div class="row2"><div class="field"><label for="aCN">Contact name <span class="opt">(optional)</span></label><input id="aCN" name="contact_name"></div>
        <div class="field"><label for="aCP">Contact phone <span class="opt">(optional)</span></label><input id="aCP" name="contact_phone" inputmode="tel"></div></div>
      <div id="addDup"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="submit">Add location</button></div>
    </form>`);
  const f = md.querySelector("#addF");
  f.name.focus();
  const check = () => {
    const pin = parsePin(f.pin.value);
    const d = dupCandidates({ id: "", name: f.name.value, lat: pin?.lat ?? null, lng: pin?.lng ?? null, category_code: f.category_code.value });
    md.querySelector("#addDup").innerHTML = d.length ? `<div class="src-warn"><b>Possible duplicate:</b> ${d.map((x) => `<a href="#/ops/sourcing/${x.id}" data-close>${esc(x.name)} <span class="mono">${x.id}</span></a>`).join(", ")}. You can still add it and merge later.</div>` : "";
  };
  f.addEventListener("input", check); f.addEventListener("change", check);
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    const okN = d.name.trim().length >= 2, okC = !!d.category_code;
    f.name.closest(".field").classList.toggle("invalid", !okN); f.category_code.closest(".field").classList.toggle("invalid", !okC);
    if (!okN || !okC) return;
    const pin = parsePin(d.pin);
    if (d.pin.trim() && !pin) { A.toast("Couldn't read that map pin. Paste a Google Maps link or \"24.71, 46.67\".", 4000); return; }
    let l;
    try { l = createLocation({ ...d, name: d.name.trim(), lat: pin?.lat, lng: pin?.lng, assigned_to: (DB.me() || {}).id || null }); }
    catch (err) { return A.toast(err.message || String(err), 5000); }
    close(); A.toast(`${l.id} added`); A.go("#/ops/sourcing/" + l.id);
  });
}

/* ---------- Record ---------- */
function recordPage(main, id) {
  const l = DB.get("locations", id);
  if (!l) { main.innerHTML = `<div class="empty"><h2>No location ${esc(id)}.</h2><a class="btn btn-sm" href="#/ops/sourcing">Back to sourcing</a></div>`; return; }
  A.setTitle(l.name);
  const r = readiness(l);
  const c = cat(l.category_code);
  const merged = l.duplicate_of ? DB.get("locations", l.duplicate_of) : null;
  const dups = ["discovered", "deduplicated", "reviewed"].includes(l.stage) && !l.duplicate_of ? dupCandidates(l) : [];
  const steps = [
    ["Prospect", true], ["Contacted", ORDER.indexOf(l.stage) >= ORDER.indexOf("contacted") && l.stage !== "declined"],
    ["Verified", r.verified && r.pin], ["Legally cleared", r.legally_cleared], ["Priced", r.priced], ["Ready to book", Object.values(r).every(Boolean)]
  ];
  main.innerHTML = `
    <a class="small" href="#/ops/sourcing">← All locations</a>
    <div class="ops-top" style="margin-top:8px"><div><h1>${esc(l.name)}</h1><div class="muted"><span class="mono">${l.id}</span> · ${esc(c.name)} · ${esc(l.neighborhood || "—")}, ${esc(l.city)} · added ${A.fmtDate(String(l.created_at).slice(0, 10))}</div></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${stageTag(l.stage)}
        ${l.stage === "published" ? `<a class="btn btn-sm" href="#/location/${l.id}">View on website</a>` : ""}
        <select id="recStage" aria-label="Move to stage" class="src-sel">${SRC_STAGES.map(([k, lb]) => `<option value="${k}" ${k === l.stage ? "selected" : ""}>${k === l.stage ? "Stage: " : "Move to: "}${esc(lb)}</option>`).join("")}</select>
        <select id="recWho" aria-label="Assigned to" class="src-sel"><option value="">Unassigned</option>${DB.all("staff").map((s) => `<option value="${s.id}" ${l.assigned_to === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div></div>
    ${merged ? `<div class="src-warn">Merged into <a href="#/ops/sourcing/${merged.id}">${esc(merged.name)} <span class="mono">${merged.id}</span></a>. This record is kept for its history only.</div>` : ""}
    ${dups.length ? `<div class="src-warn"><b>Possible duplicate of</b> ${dups.map((x) => `<a href="#/ops/sourcing/${x.id}">${esc(x.name)} <span class="mono">${x.id}</span></a> <button class="link small" type="button" data-merge="${x.id}">Merge into this one</button>`).join(" · ")} <button class="link small" type="button" id="notDup">Not a duplicate</button></div>` : ""}
    <ol class="src-steps">${steps.map(([lb, ok]) => `<li class="${ok ? "ok" : ""}">${esc(lb)}</li>`).join("")}</ol>
    ${missing(l).length && l.stage !== "declined" ? `<p class="small muted" style="margin:-6px 0 14px">Still needed to publish: ${missing(l).map(esc).join(" · ")}</p>` : ""}
    <div class="ops-cols src-cols">
      <div style="display:grid;gap:16px">
        ${boxNext(l)}${boxDetails(l)}${boxPhotos(l)}${boxSpaces(l)}
      </div>
      <div style="display:grid;gap:16px">
        ${boxPin(l)}${boxContacts(l)}${boxPricing(l)}${panels.map((p) => p.render(l)).join("")}${boxSources(l)}${boxHistory(l)}
      </div>
    </div>`;
  wireRecord(main, l);
}

const field = (name, label, val, type = "text", extra = "") => `<div class="field"><label for="r-${name}">${label}</label><input id="r-${name}" name="${name}" type="${type}" value="${esc(val ?? "")}" ${extra}></div>`;
const area = (name, label, val) => `<div class="field"><label for="r-${name}">${label}</label><textarea id="r-${name}" name="${name}" rows="2" style="min-height:64px">${esc(val ?? "")}</textarea></div>`;

function boxNext(l) {
  return `<section class="box"><div class="box-h"><h2>Next action</h2><span class="muted small">Every open record needs one</span></div>
    <form class="src-form" data-form="next"><div class="src-row"><input name="next_action" value="${esc(l.next_action || "")}" placeholder="e.g. Call owner about weekend access" aria-label="Next action"><input name="next_action_due" type="date" value="${esc(l.next_action_due || "")}" aria-label="Due"><button class="btn btn-sm btn-ink" type="submit">Save</button></div></form></section>`;
}
function boxDetails(l) {
  return `<section class="box"><div class="box-h"><h2>Details</h2><span class="muted small">Required for every location</span></div>
    <form class="src-form" data-form="details">
      <div class="row2">${field("name", "Name", l.name, "text", "required")}<div class="field"><label for="r-cat">Category</label><select id="r-cat" name="category_code">${catOptions(l.category_code)}</select></div></div>
      <div class="row2">${field("city", "City", l.city)}${field("neighborhood", "District", l.neighborhood)}</div>
      ${field("address", "Street address <span class=\"opt\">(where known — staff only)</span>", l.address)}
      <label class="check"><input type="checkbox" name="private_address" ${l.private_address ? "checked" : ""}> Private home: show only the area publicly, never the address or exact pin</label>
      ${area("description", "Short visual description", l.description)}
      <div class="row2">${area("access_rules", "Access rules &amp; permissions", l.access_rules)}${area("filming_suitability", "Filming suitability", l.filming_suitability)}</div>
      ${field("availability", "Availability", l.availability, "text", 'placeholder="e.g. Weekdays after 14:00, Fridays all day"')}
      <div class="src-grid3">${field("parking_spaces", "Parking spaces", l.parking_spaces, "number", 'min="0"')}${field("toilets", "Toilets", l.toilets, "number", 'min="0"')}${field("power", "Power", l.power)}
        ${field("ac", "Air conditioning", l.ac)}${field("noise", "Noise", l.noise)}${field("loading_access", "Loading access", l.loading_access)}</div>
      <div class="row2"><div class="field"><label for="r-consent">Owner consent</label><select id="r-consent" name="consent">${[["none", "Not asked"], ["requested", "Requested"], ["granted", "Granted"], ["refused", "Refused"]].map(([k, lb]) => `<option value="${k}" ${l.consent === k ? "selected" : ""}>${lb}</option>`).join("")}</select></div>
        ${field("contract_signed_on", "Owner agreement signed on", l.contract_signed_on, "date")}</div>
      <div class="row2">${field("usage_rights", "Usage rights", l.usage_rights, "text", 'placeholder="What filming and photos the owner allowed"')}${field("last_verified_on", "Last verified on site", l.last_verified_on, "date")}</div>
      ${area("internal_notes", "Internal notes <span class=\"opt\">(never shown outside One Click)</span>", l.internal_notes)}
      <div><button class="btn btn-sm btn-ink" type="submit">Save details</button></div>
    </form></section>`;
}
function boxPhotos(l) {
  const ph = DB.all("location_photos", (p) => p.location_id === l.id).sort((a, b) => a.sort - b.sort);
  return `<section class="box"><div class="box-h"><h2>Photos</h2><span class="muted small">${ph.filter((p) => p.approved).length} approved · only approved photos are published</span></div>
    <div class="src-photos">${ph.map((p, i) => `<figure class="${p.approved ? "on" : ""}" data-ph="${p.id}"><img src="${A.IMG(p.url)}" alt="${esc(p.caption || "")}" loading="lazy" decoding="async">
      <figcaption><input value="${esc(p.caption || "")}" data-cap="${p.id}" placeholder="Caption" aria-label="Caption"><span class="small muted">${esc(SRC_ORIGINS[p.origin])}</span>
      <span class="src-ph-act"><label class="check small"><input type="checkbox" data-appr="${p.id}" ${p.approved ? "checked" : ""} ${p.origin === "source" ? "disabled title=\"Third-party photos can't be published\"" : ""}> Approved</label>
      <button class="link small" type="button" data-up="${p.id}" ${i ? "" : "disabled"} aria-label="Move earlier">↑</button><button class="link small" type="button" data-del-ph="${p.id}">Remove</button></span></figcaption></figure>`).join("") || `<p class="muted small" style="padding:12px 14px;margin:0">No photos yet. Ask the owner for clean landscape photos, or book a One Click photographer.</p>`}</div>
    <form class="src-form" data-form="photo"><div class="src-row"><input type="file" name="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload photo"><span class="muted small">or</span><input name="url" type="url" placeholder="Photo link" aria-label="Photo link">
      <select name="origin" aria-label="Photo origin">${Object.entries(SRC_ORIGINS).map(([k, lb]) => `<option value="${k}">${esc(lb)}</option>`).join("")}</select><button class="btn btn-sm" type="submit">Add photo</button></div></form></section>`;
}
function boxSpaces(l) {
  const sp = DB.all("location_spaces", (s) => s.location_id === l.id).sort((a, b) => a.sort - b.sort);
  return `<section class="box"><div class="box-h"><h2>Spaces &amp; measurements</h2><span class="muted small">Shoot-critical sizes need "Measured on site"</span></div>
    <div style="overflow-x:auto"><table class="dtable src-spaces"><thead><tr><th>Space</th><th>L (m)</th><th>W (m)</th><th>H (m)</th><th>How measured</th><th>Features</th><th></th></tr></thead><tbody>
    ${sp.map((s) => `<tr data-sp="${s.id}"><td><input name="name" value="${esc(s.name)}" aria-label="Space name"></td>${[["length_m", "Length (m)"], ["width_m", "Width (m)"], ["height_m", "Height (m)"]].map(([k, lb]) => `<td><input name="${k}" type="number" min="0" step="0.1" value="${s[k] ?? ""}" aria-label="${lb}"></td>`).join("")}
      <td><select name="basis" aria-label="How measured">${Object.entries(SRC_BASIS).map(([k, lb]) => `<option value="${k}" ${s.basis === k ? "selected" : ""}>${lb}</option>`).join("")}</select></td>
      <td><input name="features" value="${esc(s.features || "")}" aria-label="Features"></td><td><button class="link small" type="button" data-del-sp="${s.id}">Remove</button></td></tr>`).join("")}
    </tbody></table></div>
    <div style="padding:10px 14px"><button class="btn btn-sm" type="button" id="addSpace">Add a space</button></div></section>`;
}
function boxPin(l) {
  const task = DB.all("pin_tasks", (p) => p.location_id === l.id && ["open", "suggested"].includes(p.status))[0];
  const clues = () => {
    const caps = DB.all("location_photos", (p) => p.location_id === l.id && p.caption).map((p) => p.caption);
    const src = DB.all("location_sources", (s) => s.location_id === l.id && s.url).map((s) => s.url);
    return [l.description, ...caps, ...src].filter(Boolean).join("\n");
  };
  return `<section class="box"><div class="box-h"><h2>Map pin</h2>${l.lat != null ? (l.pin_verified ? `<span class="tag green">Verified</span>` : `<span class="tag amber">Not verified</span>`) : `<span class="tag red">No pin</span>`}</div>
    <form class="src-form" data-form="pin">
      <div class="field"><label for="r-pin">GPS / Google Maps link</label><input id="r-pin" name="pin" value="${l.lat != null ? `${l.lat}, ${l.lng}` : ""}" placeholder="24.7136, 46.6753"></div>
      <label class="check"><input type="checkbox" name="pin_verified" ${l.pin_verified ? "checked" : ""} ${l.lat == null ? "disabled" : ""}> Checked by staff (on site or against street view)</label>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn btn-sm btn-ink" type="submit">Save pin</button>${l.lat != null ? `<a class="small" href="${mapsLink(l.lat, l.lng)}" target="_blank" rel="noopener">Open in Google Maps</a>` : ""}</div>
    </form>
    ${task ? `<div class="src-task"><b>Pin research ${task.status === "suggested" ? "— pin suggested" : "open"}</b><p class="small" style="white-space:pre-line;margin:4px 0 8px">${esc(task.clues)}</p>
      <a class="small" href="${mapsSearch(`${l.name} ${l.neighborhood || ""} ${l.city}`)}" target="_blank" rel="noopener">Search the map with these clues</a>
      <form class="src-form" data-form="task" data-task="${task.id}" style="margin-top:8px"><div class="src-row"><input name="pin" value="${task.suggested_lat != null ? `${task.suggested_lat}, ${task.suggested_lng}` : ""}" placeholder="Suggested pin" aria-label="Suggested pin"><button class="btn btn-sm" type="submit">Suggest</button></div></form>
      <div style="display:flex;gap:8px;margin-top:8px">${task.status === "suggested" ? `<button class="btn btn-sm btn-ink" type="button" data-task-ok="${task.id}">Verify pin</button>` : ""}<button class="btn btn-sm" type="button" data-task-no="${task.id}">Close task</button></div></div>`
    : l.lat == null || !l.pin_verified ? `<div style="padding:0 14px 14px"><button class="btn btn-sm" type="button" id="pinTask" data-clues="${esc(clues())}">Open pin research task</button><p class="small muted" style="margin:6px 0 0">Collects captions, landmarks and source links so someone can find the place. Staff verify before the pin is used.</p></div>` : ""}
  </section>`;
}
function boxContacts(l) {
  const links = DB.all("location_contacts", (c) => c.location_id === l.id);
  return `<section class="box"><div class="box-h"><h2>Owner &amp; decision-maker</h2><span class="muted small">Talk to whoever can say yes</span></div>
    ${links.map((lc) => { const c = DB.get("contacts", lc.contact_id) || {}; return `<div class="qrow src-contact"><span class="pri ${lc.decision_maker ? (lc.authority === "verified" ? "" : "med") : ""}" style="${lc.decision_maker && lc.authority === "verified" ? "background:var(--green)" : ""}"></span>
      <div style="min-width:0"><div class="t">${esc(c.name)}</div><div class="s">${esc([c.phone, c.email].filter(Boolean).join(" · ") || "No contact details")} · ${c.preferred_lang === "en" ? "English" : "Arabic"}</div>
      <div class="src-row" style="margin-top:6px"><select data-lc="${lc.id}" data-k="role" aria-label="Role">${["owner", "manager", "agent", "staff"].map((k) => `<option ${lc.role === k ? "selected" : ""} value="${k}">${k[0].toUpperCase() + k.slice(1)}</option>`).join("")}</select>
      <select data-lc="${lc.id}" data-k="authority" aria-label="Authority">${[["unknown", "Authority unknown"], ["claimed", "Says they decide"], ["verified", "Authority verified"]].map(([k, lb]) => `<option ${lc.authority === k ? "selected" : ""} value="${k}">${lb}</option>`).join("")}</select></div></div>
      <div style="display:grid;gap:4px;justify-items:end"><label class="check small"><input type="radio" name="dm" data-dm="${lc.id}" ${lc.decision_maker ? "checked" : ""}> Decision-maker</label><button class="link small" type="button" data-unlink="${lc.id}">Remove</button></div></div>`; }).join("") || `<p class="muted small" style="padding:12px 14px;margin:0">No contacts yet.</p>`}
    <form class="src-form" data-form="contact"><div class="src-row"><input name="name" placeholder="Name" aria-label="Contact name" required><input name="phone" placeholder="Phone" inputmode="tel" aria-label="Phone"><input name="email" type="email" placeholder="Email" aria-label="Email"></div>
      <div class="src-row"><select name="role" aria-label="Role"><option value="owner">Owner</option><option value="manager">Manager</option><option value="agent">Agent</option><option value="staff">Staff</option></select><select name="preferred_lang" aria-label="Language"><option value="ar">Arabic</option><option value="en">English</option></select><button class="btn btn-sm" type="submit">Add contact</button></div></form></section>`;
}
function boxPricing(l) {
  const admin = DB.mode === "demo" || (window.LIVE && LIVE.isAdmin && LIVE.isAdmin());
  const margin = l.sell_price && l.supplier_cost != null ? Math.round((l.sell_price - l.supplier_cost) / l.sell_price * 100) : null;
  const over = l.supplier_cost != null && l.cost_limit != null && l.supplier_cost > l.cost_limit;
  return `<section class="box"><div class="box-h"><h2>Pricing &amp; negotiation</h2><span class="muted small">Per day · internal</span></div>
    <form class="src-form" data-form="price">
      <div class="row2">${field("owner_ask", "Owner asked (SAR)", l.owner_ask, "number", 'min="0" step="50"')}${field("cost_limit", "Negotiation limit (SAR)", l.cost_limit, "number", `min="0" step="50" ${admin ? "" : "disabled title=\"Set by management\""}`)}</div>
      <div class="row2">${field("supplier_cost", "Agreed cost (SAR)", l.supplier_cost, "number", 'min="0" step="50"')}${field("sell_price", "One Click sell price (SAR)", l.sell_price, "number", 'min="0" step="50"')}</div>
      <div class="internal" style="margin:0"><div class="internal-grid"><div><span class="small muted">Margin</span><b style="color:${margin == null ? "inherit" : margin < 20 ? "var(--red)" : "var(--green)"}">${margin == null ? "—" : margin + "%"}</b></div><div><span class="small muted">Gap to limit</span><b>${l.owner_ask != null && l.cost_limit != null ? A.fmtSAR(l.owner_ask - l.cost_limit) : "—"}</b></div><div><span class="small muted">Status</span><b style="font-family:var(--sans);font-size:14px">${over ? "Above limit — admin only" : l.supplier_cost != null ? "Agreed" : l.stage === "negotiation" ? "Negotiating" : "Not started"}</b></div></div></div>
      <div><button class="btn btn-sm btn-ink" type="submit">Save prices</button></div>
    </form></section>`;
}
function boxSources(l) {
  const ls = DB.all("location_sources", (s) => s.location_id === l.id);
  return `<section class="box"><div class="box-h"><h2>Sources</h2><span class="muted small">Where we found it</span></div>
    ${ls.map((s) => { const src = DB.get("sources", s.source_id) || {}; return `<div class="qrow"><span class="pri"></span><div style="min-width:0"><div class="t">${esc(src.name || s.source_id)}</div><div class="s">${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>` : "No link"}${s.external_ref ? ` · <span class="mono">${esc(s.external_ref)}</span>` : ""}</div></div><span class="small muted">${A.fmtDate(String(s.found_at).slice(0, 10))}</span></div>`; }).join("")}
    <form class="src-form" data-form="source"><div class="src-row"><select name="source_id" aria-label="Source">${DB.all("sources", (s) => s.enabled).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select><input name="url" type="url" placeholder="https://" aria-label="Source link"><button class="btn btn-sm" type="submit">Add</button></div></form></section>`;
}
function boxHistory(l) {
  const ev = DB.all("location_events", (e) => e.location_id === l.id).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return `<section class="box"><div class="box-h"><h2>History</h2></div>
    ${ev.map((e) => `<div class="qrow"><span class="pri"></span><div style="min-width:0"><div class="t" style="font-weight:400">${esc(e.detail)}</div><div class="s">${esc(staffName(e.staff_id) || "System")}</div></div><span class="small muted">${A.fmtDate(String(e.at).slice(0, 10))}</span></div>`).join("") || `<p class="muted small" style="padding:12px 14px;margin:0">Nothing yet.</p>`}
    <form class="src-form" data-form="note"><div class="src-row"><input name="note" placeholder="Add a note to the history" aria-label="Note" required><button class="btn btn-sm" type="submit">Add</button></div></form></section>`;
}

async function photoUrl(file, locId) {
  const dataUrl = await A.shrinkImage(file, 1600);
  if (DB.mode !== "live") return dataUrl;
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${locId}/${Date.now()}-${Math.floor(Math.random() * 1e6)}.jpg`;
  const { error } = await LIVE.client.storage.from("location-photos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return LIVE.client.storage.from("location-photos").getPublicUrl(path).data.publicUrl;
}

function wireRecord(main, l) {
  const redraw = () => { window.__keepScroll = true; recordPage(main, l.id); };
  const cur = () => DB.get("locations", l.id);
  A.$("#recStage", main).addEventListener("change", (e) => { if (setStage(cur(), e.target.value)) A.toast(`Moved to ${STAGE[e.target.value]}`); redraw(); });
  A.$("#recWho", main).addEventListener("change", (e) => { DB.update("locations", l.id, { assigned_to: e.target.value || null }); A.toast(e.target.value ? `Assigned to ${staffName(e.target.value)}` : "Unassigned"); redraw(); });
  const nd = A.$("#notDup", main);
  if (nd) nd.addEventListener("click", () => { if (l.stage === "discovered") { DB.update("locations", l.id, { stage: "deduplicated" }); logEvent(l.id, "stage", "Checked: not a duplicate"); } A.toast("Marked as not a duplicate"); redraw(); });
  const pt = A.$("#pinTask", main);
  if (pt) pt.addEventListener("click", () => {
    const clues = pt.dataset.clues || `${l.name}, ${l.neighborhood || ""} ${l.city}`;
    DB.insert("pin_tasks", { location_id: l.id, clues, suggested_lat: null, suggested_lng: null, status: "open", resolved_by: null, created_at: nowISO(), resolved_at: null });
    logEvent(l.id, "pin", "Pin research task opened"); A.toast("Pin research task opened"); redraw();
  });

  main.onsubmit = async (e) => {
    const f = e.target.closest("form[data-form]"); if (!f) return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    const kind = f.dataset.form;
    if (kind === "next") { DB.update("locations", l.id, { next_action: txt(d.next_action), next_action_due: d.next_action_due || null }); A.toast("Next action saved"); }
    if (kind === "details") {
      if (String(d.name).trim().length < 2) return A.toast("Name needs at least 2 characters");
      const patch = { name: d.name.trim(), category_code: d.category_code, city: txt(d.city) || "Riyadh", neighborhood: txt(d.neighborhood), address: txt(d.address), private_address: !!d.private_address,
        description: txt(d.description), access_rules: txt(d.access_rules), filming_suitability: txt(d.filming_suitability), availability: txt(d.availability),
        parking_spaces: num(d.parking_spaces), toilets: num(d.toilets), power: txt(d.power), ac: txt(d.ac), noise: txt(d.noise), loading_access: txt(d.loading_access),
        consent: d.consent, contract_signed_on: d.contract_signed_on || null, usage_rights: txt(d.usage_rights), last_verified_on: d.last_verified_on || null, internal_notes: txt(d.internal_notes) };
      DB.update("locations", l.id, patch); A.toast("Details saved");
    }
    if (kind === "pin") {
      const pin = d.pin.trim() ? parsePin(d.pin) : null;
      if (d.pin.trim() && !pin) return A.toast("Couldn't read that pin. Paste a Google Maps link or \"24.71, 46.67\".", 4000);
      const moved = !pin || pin.lat !== l.lat || pin.lng !== l.lng;
      const verified = !!pin && !!d.pin_verified && !(moved && !l.pin_verified && false);
      DB.update("locations", l.id, { lat: pin?.lat ?? null, lng: pin?.lng ?? null, pin_verified: moved && l.pin_verified ? false : verified });
      if (moved || verified !== l.pin_verified) logEvent(l.id, "pin", pin ? `Pin ${moved ? "set to " + pin.lat + ", " + pin.lng : ""}${!moved && verified ? "verified by staff" : ""}`.trim() : "Pin removed");
      A.toast(moved && l.pin_verified ? "Pin moved — check it again before publishing" : "Pin saved");
    }
    if (kind === "task") {
      const pin = parsePin(d.pin); if (!pin) return A.toast("Couldn't read that pin");
      DB.update("pin_tasks", f.dataset.task, { suggested_lat: pin.lat, suggested_lng: pin.lng, status: "suggested" }); A.toast("Pin suggested — someone else should verify it");
    }
    if (kind === "photo") {
      const file = f.file.files[0]; let url = txt(d.url);
      if (!file && !url) return A.toast("Choose a photo or paste a link");
      try { if (file) url = await photoUrl(file, l.id); } catch (err) { return A.toast(`Photo upload failed: ${err.message || err}`, 5000); }
      const n = DB.all("location_photos", (p) => p.location_id === l.id).length;
      DB.insert("location_photos", { location_id: l.id, url, origin: d.origin, approved: false, sort: n, caption: null, created_at: nowISO() });
      A.toast(d.origin === "source" ? "Added for internal scouting (can't be published)" : "Photo added — approve it to use it on the website");
    }
    if (kind === "contact") {
      if (!txt(d.name)) return;
      const c = DB.insert("contacts", { name: d.name.trim(), phone: txt(d.phone), email: txt(d.email), preferred_lang: d.preferred_lang, created_at: nowISO() });
      DB.insert("location_contacts", { location_id: l.id, contact_id: c.id, role: d.role, authority: "unknown", decision_maker: false }); A.toast("Contact added");
    }
    if (kind === "price") {
      const p = { owner_ask: num(d.owner_ask), supplier_cost: num(d.supplier_cost), sell_price: num(d.sell_price) };
      if ("cost_limit" in d) p.cost_limit = num(d.cost_limit);
      const limit = "cost_limit" in p ? p.cost_limit : l.cost_limit;
      const admin = DB.mode === "demo" || LIVE.isAdmin();
      if (p.supplier_cost != null && limit != null && p.supplier_cost > limit && p.supplier_cost !== l.supplier_cost && !admin) return A.toast("That's above the negotiation limit. Ask an admin to approve it.", 5000);
      DB.update("locations", l.id, p);
      const changes = [["Owner ask", "owner_ask"], ["Limit", "cost_limit"], ["Agreed cost", "supplier_cost"], ["Sell price", "sell_price"]].filter(([, k]) => k in p && p[k] !== l[k]).map(([lb, k]) => `${lb} ${p[k] == null ? "cleared" : A.fmtSAR(p[k])}`);
      if (changes.length && DB.mode === "demo") logEvent(l.id, "price", changes.join(" · "));   // live: the database logs it (locations_price_history)
      A.toast(p.supplier_cost != null && limit != null && p.supplier_cost > limit ? "Saved — above the limit, approved by admin" : "Prices saved");
    }
    if (kind === "source") { if (!(DB.get("sources", d.source_id) || {}).enabled) return A.toast("That source is switched off. Switch it on in Sources first.", 5000); DB.insert("location_sources", { location_id: l.id, source_id: d.source_id, external_ref: null, url: txt(d.url), found_at: nowISO() }); A.toast("Source added"); }
    if (kind === "note") { if (!txt(d.note)) return; logEvent(l.id, "note", d.note.trim()); }
    redraw();
  };

  main.onchange = (e) => {
    const t = e.target;
    if (t.dataset.cap) { DB.update("location_photos", t.dataset.cap, { caption: txt(t.value) }); return; }
    if (t.dataset.appr) { DB.update("location_photos", t.dataset.appr, { approved: t.checked }); return redraw(); }
    if (t.dataset.lc) { DB.update("location_contacts", t.dataset.lc, { [t.dataset.k]: t.value }); return redraw(); }
    if (t.dataset.dm) {
      DB.all("location_contacts", (c) => c.location_id === l.id && c.decision_maker && c.id !== t.dataset.dm).forEach((c) => DB.update("location_contacts", c.id, { decision_maker: false }));
      DB.update("location_contacts", t.dataset.dm, { decision_maker: true }); A.toast("Decision-maker set"); return redraw();
    }
    const tr = t.closest("tr[data-sp]");
    if (tr) {
      const k = t.name; const v = ["length_m", "width_m", "height_m"].includes(k) ? (num(t.value) > 0 ? num(t.value) : null) : k === "basis" ? t.value : txt(t.value);
      if (k === "name" && !v) return A.toast("A space needs a name");
      DB.update("location_spaces", tr.dataset.sp, { [k]: v });
    }
  };

  main.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "addSpace") { const n = DB.all("location_spaces", (s) => s.location_id === l.id).length; DB.insert("location_spaces", { location_id: l.id, name: "Space " + (n + 1), length_m: null, width_m: null, height_m: null, basis: "unverified", features: null, sort: n }); return redraw(); }
    if (b.dataset.delSp) { DB.remove("location_spaces", b.dataset.delSp); return redraw(); }
    if (b.dataset.delPh) { DB.remove("location_photos", b.dataset.delPh); return redraw(); }
    if (b.dataset.up) {
      const ph = DB.all("location_photos", (p) => p.location_id === l.id).sort((a, c) => a.sort - c.sort);
      const i = ph.findIndex((p) => p.id === b.dataset.up); if (i < 1) return;
      [ph[i - 1], ph[i]] = [ph[i], ph[i - 1]]; ph.forEach((p, k) => { if (p.sort !== k) DB.update("location_photos", p.id, { sort: k }); });
      return redraw();
    }
    if (b.dataset.unlink) { DB.remove("location_contacts", b.dataset.unlink); return redraw(); }
    if (b.dataset.taskOk) { const tk = DB.get("pin_tasks", b.dataset.taskOk); DB.update("pin_tasks", tk.id, { status: "verified", resolved_by: (DB.me() || {}).id || null, resolved_at: nowISO() });
      if (DB.mode === "demo") DB.update("locations", l.id, { lat: tk.suggested_lat, lng: tk.suggested_lng, pin_verified: true }); // live: the database trigger does this
      else { const x = DB.get("locations", l.id); Object.assign(x, { lat: tk.suggested_lat, lng: tk.suggested_lng, pin_verified: true }); }
      logEvent(l.id, "pin", `Pin verified at ${tk.suggested_lat}, ${tk.suggested_lng}`); A.toast("Pin verified and saved"); return setTimeout(() => (DB.mode === "live" ? DB.ready().then(redraw) : redraw()));
    }
    if (b.dataset.taskNo) { DB.update("pin_tasks", b.dataset.taskNo, { status: "rejected", resolved_by: (DB.me() || {}).id || null, resolved_at: nowISO() }); logEvent(l.id, "pin", "Pin research task closed"); return redraw(); }
    if (b.dataset.merge) {
      const into = b.dataset.merge;
      DB.update("locations", l.id, { duplicate_of: into, stage: "declined", next_action: null, next_action_due: null });
      DB.all("location_sources", (s) => s.location_id === l.id).forEach((s) => DB.update("location_sources", s.id, { location_id: into }));
      DB.all("location_contacts", (c) => c.location_id === l.id).forEach((c) => { if (DB.all("location_contacts", (x) => x.location_id === into && x.contact_id === c.contact_id).length) DB.remove("location_contacts", c.id); else DB.update("location_contacts", c.id, { location_id: into, decision_maker: false }); });
      logEvent(l.id, "merge", `Merged into ${into}`); logEvent(into, "merge", `${l.id} (${l.name}) merged into this record`);
      A.toast(`Merged into ${into}`); return A.go("#/ops/sourcing/" + into);
    }
    panels.forEach((p) => p.click && p.click(b, cur(), redraw));
  };
  panels.forEach((p) => p.wire && p.wire(main, cur(), redraw));
}

/* ---------- Sources ---------- */
function sourcesPage(main) {
  A.setTitle("Sources");
  const src = DB.all("sources");
  const found = (id) => DB.all("location_sources", (s) => s.source_id === id).length;
  const KINDS = { api: "API", directory: "Directory", website: "Website", social: "Social media", listing: "Listings site", manual: "Manual" };
  const BASIS = { official_api: "Official API", approved_export: "Approved export", public_page: "Public page", manual: "Entered by hand", needs_review: "Permission not reviewed" };
  main.innerHTML = `<a class="small" href="#/ops/sourcing">← All locations</a>
    <div class="ops-top" style="margin-top:8px"><div><h1>Sources</h1><div class="muted">Where leads come from. Switch a source off and nothing more is imported from it.</div></div></div>
    <div class="box" style="overflow-x:auto"><table class="dtable"><thead><tr><th>Source</th><th>Access basis</th><th>On</th><th>Max / min</th><th>Refresh</th><th>Last run</th><th>Found</th></tr></thead><tbody>
    ${src.map((s) => `<tr><td style="white-space:normal;min-width:220px"><b style="font-weight:500">${esc(s.name)}</b><div class="small muted">${esc(s.notes || "")}</div>${s.last_error ? `<div class="small" style="color:var(--red)">Last error: ${esc(s.last_error)}</div>` : ""}</td>
      <td><select data-src="${s.id}" data-k="access_basis" aria-label="Access basis">${Object.entries(BASIS).map(([k, lb]) => `<option value="${k}" ${s.access_basis === k ? "selected" : ""}>${lb}</option>`).join("")}</select>${s.access_basis === "needs_review" ? ` <span class="tag amber">human review</span>` : ""}</td>
      <td><label class="check"><input type="checkbox" data-src="${s.id}" data-k="enabled" ${s.enabled ? "checked" : ""}><span class="sr-only">Enabled</span></label></td>
      <td><input class="src-num" type="number" min="1" max="600" value="${s.throttle_per_min}" data-src="${s.id}" data-k="throttle_per_min" aria-label="Requests per minute"></td>
      <td><input class="src-num" type="number" min="1" max="365" value="${s.refresh_days ?? ""}" data-src="${s.id}" data-k="refresh_days" aria-label="Refresh every N days" placeholder="—"> <span class="small muted">days</span></td>
      <td>${s.last_run_at ? A.fmtDate(String(s.last_run_at).slice(0, 10)) : `<span class="muted">—</span>`}</td><td class="mono">${found(s.id)}</td></tr>`).join("")}
    </tbody></table></div>
    <form class="box src-form" id="srcNew" style="margin-top:16px"><div class="box-h"><h2>Add a source</h2></div><div style="padding:12px 14px;display:grid;gap:10px">
      <div class="src-row"><input name="name" placeholder="e.g. Haraj rental listings" required aria-label="Source name"><select name="kind" aria-label="Kind">${Object.entries(KINDS).map(([k, lb]) => `<option value="${k}">${lb}</option>`).join("")}</select><input name="url" type="url" placeholder="https://" aria-label="Link"></div>
      <input name="notes" placeholder="How we may use it (terms, permission, who reviewed)" aria-label="Notes"><div><button class="btn btn-sm btn-ink" type="submit">Add source</button> <span class="small muted">New sources start as "Permission not reviewed" until someone checks the terms.</span></div></div></form>`;
  main.onchange = (e) => {
    const t = e.target; if (!t.dataset.src) return;
    const v = t.type === "checkbox" ? t.checked : t.type === "number" ? num(t.value) : t.value;
    if (t.dataset.k === "throttle_per_min" && !(v >= 1 && v <= 600)) return A.toast("Between 1 and 600 per minute");
    DB.update("sources", t.dataset.src, { [t.dataset.k]: v });
    A.toast(t.dataset.k === "enabled" ? (v ? "Source switched on" : "Source switched off — imports from it are blocked") : "Saved");
    window.__keepScroll = true; sourcesPage(main);
  };
  main.onsubmit = (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target).entries());
    if (!txt(d.name)) return;
    if (src.some((s) => s.name.toLowerCase() === d.name.trim().toLowerCase())) return A.toast("There's already a source with that name");
    DB.insert("sources", { id: "SRC-" + Date.now(), name: d.name.trim(), kind: d.kind, url: txt(d.url), access_basis: "needs_review", enabled: true, throttle_per_min: 30, refresh_days: null, last_run_at: null, last_error: null, notes: txt(d.notes) });
    A.toast("Source added"); sourcesPage(main);
  };
}

function render(main, q, sub) {
  if (!DB.isStaff()) { main.innerHTML = `<div class="empty"><h2>Staff only</h2><p class="muted">Sign in with a One Click staff account (Ops → Marketplace → Admin sign in).</p></div>`; return; }
  if (sub === "sources") return sourcesPage(main);
  if (sub) return recordPage(main, sub);
  return listPage(main, q);
}

function init(api) {
  A = api;
  A.opsTabs.push({ key: "sourcing", label: "Sourcing", count: () => (DB.isStaff() ? DB.all("locations", (l) => l.next_action_due && l.next_action_due <= A.TODAY && !["declined", "inactive", "published"].includes(l.stage) && !l.duplicate_of).length || null : null), render });
}
return { init, readiness, missing, createLocation, dupCandidates, logEvent, setStage, parsePin, panels, modal, STAGE };
})();
