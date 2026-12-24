/* Projects, quotes and supplier jobs (brief §07). One project = one client brief with one or
   more services: supplier listings, One Click locations or custom services. One Click sets the
   client price; supplier costs stay internal. After the client confirms the quote, each supplier
   gets the job in Supplier studio → Jobs with date, address, map, timing and instructions, and
   accepts or declines it. Ops → Projects (#/ops/projects), Supplier studio → Jobs (#/portal/jobs).
   Tables: supabase/projects.sql (suppliers read the supplier_jobs view and answer through respond_job). */

window.PROJECTS = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const H = 36e5, DAY = 24 * H;
const nowISO = () => new Date().toISOString();
const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const txt = (v) => (String(v ?? "").trim() || null);

DB.define("projects", { seed: () => PROJECTS_SEED.projects });
DB.define("project_lines", { own: "supplier_jobs", seed: () => PROJECTS_SEED.project_lines });

const P_STATUS = { draft: ["Draft", ""], quoted: ["Waiting for client", "amber"], confirmed: ["Confirmed", "teal"], completed: ["Completed", "green"], cancelled: ["Cancelled", "red"] };
const L_STATUS = { draft: ["Not offered", ""], offered: ["Waiting for supplier", "amber"], accepted: ["Accepted", "green"], declined: ["Declined", "red"], cancelled: ["Cancelled", ""], completed: ["Completed", "teal"] };
const tag = (map, k) => `<span class="tag ${map[k][1]}">${map[k][0]}</span>`;

/* ---------- Lookups ---------- */
const items = () => MARKET.api.getItems();
const vendors = () => MARKET.api.getVendors();
const itemOf = (id) => items().find((i) => i.id === id);
const vendorOf = (id) => vendors().find((v) => v.id === id);
const lineVendor = (l) => l.vendor_id || (itemOf(l.item_id) || {}).vendor || null;
const projectOf = (id) => DB.get("projects", id);
const projectTitle = (l) => l.project_title || (projectOf(l.project_id) || {}).title || l.project_id;
function lineName(l) {
  if (l.item_id) return (itemOf(l.item_id) || {}).title || l.item_id;
  if (l.location_id) return (DB.get("locations", l.location_id) || {}).name || l.location_id;
  return l.description || "Custom service";
}
const lineKind = (l) => (l.item_id ? "Listing" : l.location_id ? "Location" : "Custom");
const linesOf = (pid) => DB.all("project_lines", (l) => l.project_id === pid).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const live = (l) => !["cancelled", "declined"].includes(l.status);
/* Other modules add approved extras to a project: (projectId) => [{ line, label, sell, cost }]. */
const extras = [];
const extrasOf = (pid) => extras.flatMap((f) => f(pid));
function totals(pid) {
  const ls = linesOf(pid).filter(live); const xs = extrasOf(pid);
  const sell = ls.reduce((a, l) => a + (+l.sell_price || 0), 0) + xs.reduce((a, x) => a + (+x.sell || 0), 0);
  const cost = ls.reduce((a, l) => a + (+l.supplier_cost || 0), 0) + xs.reduce((a, x) => a + (+x.cost || 0), 0);
  return { sell, cost, margin: sell - cost, unpriced: ls.filter((l) => l.sell_price == null).length };
}
/* Riyadh time (UTC+3, no daylight saving). */
const RIY = 3 * H;
const toLocalInput = (iso) => (iso ? new Date(Date.parse(iso) + RIY).toISOString().slice(0, 16) : "");
const fromLocalInput = (v) => (v ? new Date(Date.parse(v + ":00Z") - RIY).toISOString() : null);
const riyDay = (iso) => new Date(Date.parse(iso) + RIY).toISOString().slice(0, 10);
const fmtTime = (iso) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const when = (l) => `${fmtTime(l.starts_at)} → ${riyDay(l.starts_at) === riyDay(l.ends_at) ? new Date(l.ends_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : fmtTime(l.ends_at)}`;
const units = (l) => Math.max(1, Math.ceil((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / DAY));
function hoursUntil(iso) { return (Date.parse(iso) - Date.now()) / H; }
const sameTime = (a, b) => Date.parse(a) === Date.parse(b);

/* Moving or cancelling an offered or accepted job (same rules as supabase/bookings.sql):
   new dates send it back to the supplier to accept again; a cancellation keeps when and why;
   the supplier is told either way. In live mode the database does this and sends the message. */
function changeLine(l, patch) {
  const moved = ["offered", "accepted"].includes(l.status) && (patch.starts_at || patch.ends_at) && (!sameTime(patch.starts_at || l.starts_at, l.starts_at) || !sameTime(patch.ends_at || l.ends_at, l.ends_at));
  const cancelled = patch.status === "cancelled" && l.status !== "cancelled";
  if (moved && !patch.status) Object.assign(patch, { status: "offered", offered_at: nowISO(), responded_at: null, decline_reason: null });
  if (cancelled) Object.assign(patch, { cancelled_at: nowISO(), cancel_reason: txt(patch.cancel_reason) });
  const after = DB.update("project_lines", l.id, patch);
  const v = lineVendor(l);
  if (DB.mode === "demo" && v && ["offered", "accepted"].includes(l.status) && (moved || cancelled)) {
    DB.insert("notifications", { vendor_id: v, line_id: l.id, kind: "job_change", hours_before: null, read_at: null, created_at: nowISO(),
      body: cancelled ? `Cancelled: ${lineName(l)} on ${fmtTime(l.starts_at)}${after.cancel_reason ? `. Reason: ${after.cancel_reason}` : ""}.` : `New dates: ${lineName(l)} now starts ${fmtTime(after.starts_at)}. Please accept or decline again.` });
  }
  return { moved, cancelled };
}

/* ---------- Calendar: accepted jobs are booked days ---------- */
const booked = (t) => DB.all("project_lines", (l) => ["accepted", "completed"].includes(l.status) && ((t.item_id && l.item_id === t.item_id) || (t.location_id && l.location_id === t.location_id)))
  .map((l) => ({ id: l.id, starts_on: riyDay(l.starts_at), ends_on: riyDay(new Date(Date.parse(l.ends_at) - 1000).toISOString()), label: projectTitle(l) }));

/* Other modules add checks before a job is offered: (line) => reason it can't be, or "". */
const offerChecks = [];
/* Same checks as public.guard_project_line(): returns why a line can't be offered/accepted, or "". */
function cannotBook(l, next) {
  const p = projectOf(l.project_id);
  if (next === "offered") {
    if (!["draft", "declined"].includes(l.status)) return "Only a draft or declined line can be offered.";
    if (!p || p.status !== "confirmed") return "Offer suppliers the job after the client confirms the quote.";
    if (!lineVendor(l)) return "A location has no supplier to offer it to. Mark it accepted once the owner agrees.";
    const why = offerChecks.map((f) => f(l)).find(Boolean); if (why) return why;
  }
  const t = l.item_id ? { item_id: l.item_id } : l.location_id ? { location_id: l.location_id } : null;
  if (!t || !window.CALENDAR) return "";
  const from = riyDay(l.starts_at), to = riyDay(new Date(Date.parse(l.ends_at) - 1000).toISOString());
  const it = l.item_id && itemOf(l.item_id);
  const c = CALENDAR.clashes(t, from, to).filter((e) => e.id !== l.id && (e.kind === "unavailable" || (e.kind === "booked" && (!it || (+it.qty || 1) === 1))));
  return c.length ? `Not available on those dates (${c[0].kind === "booked" ? "already booked for " + esc(c[0].label) : "blocked as unavailable " + A.fmtDate(c[0].starts_on)}).` : "";
}

/* A location is confirmed by its owner through One Click, not by a supplier login, so staff record
   who confirmed, how and when (OC-208). public.guard_location_line() asks for the same in live mode. */
function ownerConfirm(l, redraw) {
  if (!window.SOURCING) return A.toast("Sourcing isn't installed");
  const { md, close } = SOURCING.modal(`<header><h2>Owner confirmed ${esc(lineName(l))}</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <form class="mb form" id="ownF" novalidate style="max-width:none;gap:14px">
      <p class="small">${when(l)}</p>
      <div class="field"><label for="ownC">How did the owner confirm?</label><input id="ownC" name="owner_confirmation" maxlength="300" required placeholder="e.g. Abu Fahad on WhatsApp, 15 Dec 10:40"><span class="err">Say who confirmed, how and when.</span></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="submit">Save confirmation</button></div>
    </form>`);
  const f = md.querySelector("#ownF"); f.owner_confirmation.focus();
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const txtv = f.owner_confirmation.value.trim();
    f.owner_confirmation.closest(".field").classList.toggle("invalid", txtv.length < 3);
    if (txtv.length < 3) return;
    const cur = DB.get("project_lines", l.id); const why = cannotBook(cur, "accepted"); if (why) { close(); return A.toast(why, 5000); }
    DB.update("project_lines", l.id, { status: "accepted", responded_at: nowISO(), owner_confirmation: txtv, owner_confirmed_by: (DB.me() || {}).id || null });
    close(); A.toast("Marked as confirmed"); redraw();
  });
}

/* ---------- Ops → Projects ---------- */
const linePanels = [];   // other modules add { render(line), wire(root, line, redraw) } under a line (add-ons, messages…)
const jobPanels = [];    // …and under a job in Supplier studio
const projectPanels = []; // …and under the whole project: { render(project), wire(root, project, redraw) } (closeout, invoices…)
/* Modules whose tables load on demand say what a project or job needs: (lineIds, projectIds) => Promise. */
const prefetch = [];
const confirmChecks = []; // (project) => why the client can't confirm yet, or ""
const acceptChecks = [];  // (line) => why the supplier can't accept yet, or ""
const views = {};         // other printable views of a project: ?view=name → (main, project, q)
function loadFor(lineIds, projectIds) { return Promise.all(prefetch.map((f) => f(lineIds, projectIds))).catch((e) => console.warn(e)); }

function opsList(main, q) {
  A.setTitle("Projects — Ops");
  const ps = DB.all("projects").sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const f = q.get("s") || "open";
  const shown = ps.filter((p) => (f === "open" ? !["completed", "cancelled"].includes(p.status) : f === "all" ? true : p.status === f));
  const lines = DB.all("project_lines");
  const waiting = lines.filter((l) => l.status === "offered").length, declined = lines.filter((l) => l.status === "declined" && projectOf(l.project_id)?.status === "confirmed").length;
  main.innerHTML = `<div class="ops-top"><div><h1>Projects</h1><div class="muted">One brief per project · One Click sets every client price · suppliers get the job after the client confirms</div>${A.opsGuide("projects")}</div><button class="btn btn-sm btn-ink" type="button" id="prjNew">New project</button></div>
    <div class="stats">
      <a class="stat" href="#/ops/projects?s=quoted"><b>${ps.filter((p) => p.status === "quoted").length}</b><span>Quotes waiting on the client</span></a>
      <a class="stat" href="#/ops/projects?s=confirmed"><b>${ps.filter((p) => p.status === "confirmed").length}</b><span>Confirmed projects</span></a>
      <a class="stat ${waiting ? "warn" : ""}" href="#/ops/projects?s=confirmed"><b>${waiting}</b><span>Jobs waiting for a supplier</span></a>
      <a class="stat ${declined ? "warn" : ""}" href="#/ops/projects?s=confirmed"><b>${declined}</b><span>Declined — find a replacement</span></a>
      <a class="stat" href="#/ops/projects?s=draft"><b>${ps.filter((p) => p.status === "draft").length}</b><span>Drafts</span></a>
    </div>
    <div class="ops-filters">${[["open", "Open"], ...Object.entries(P_STATUS).map(([k, [lb]]) => [k, lb]), ["all", "All"]].map(([k, lb]) => `<a class="btn btn-sm ${f === k ? "btn-ink" : ""}" href="#/ops/projects?s=${k}">${lb}</a>`).join(" ")}</div>
    <div class="box" style="overflow-x:auto;margin-top:12px"><table class="dtable"><thead><tr><th>Project</th><th>Client</th><th>Starts</th><th>Status</th><th>Services</th><th>Quote</th><th>Margin</th><th>Owner</th></tr></thead><tbody>
    ${shown.map((p) => { const ls = linesOf(p.id); const t = totals(p.id); const first = ls.map((l) => l.starts_at).sort()[0];
      return `<tr><td><a href="#/ops/projects/${p.id}" style="font-weight:500">${esc(p.title)}</a><div class="muted small mono">${p.id}</div></td><td>${esc(p.client_company || p.client_name)}</td><td>${first ? A.fmtDate(riyDay(first)) : "—"}</td><td>${tag(P_STATUS, p.status)}</td>
        <td>${ls.filter(live).length}${ls.some((l) => l.status === "offered") ? ` <span class="tag amber">${ls.filter((l) => l.status === "offered").length} waiting</span>` : ""}${ls.some((l) => l.status === "declined") ? ` <span class="tag red">${ls.filter((l) => l.status === "declined").length} declined</span>` : ""}</td>
        <td class="mono">${A.fmtSAR(t.sell)}</td><td class="mono">${t.sell ? Math.round((t.margin / t.sell) * 100) + "%" : "—"}</td><td>${esc((DB.get("staff", p.owner) || {}).name || "—")}</td></tr>`; }).join("") || `<tr><td colspan="8" class="muted">No projects here.</td></tr>`}
    </tbody></table></div>`;
  main.querySelector("#prjNew").addEventListener("click", () => newProject());
}

/* pre: values to start from (a lead or a request), and done(projectId) once it is created. */
function newProject(pre = {}) {
  const reqs = MARKET.api.getReqs().filter((r) => r.status !== "Declined");
  const used = new Set(DB.all("projects").map((p) => p.request_ref).filter(Boolean));
  const { md, close } = SOURCING.modal(`<header><h2>New project</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <form class="mb form" id="npF" novalidate style="max-width:none;gap:14px">
      <div class="field"><label for="npT">Project</label><input id="npT" name="title" required placeholder="e.g. Ramadan TVC — 3 days"><span class="err">At least 2 characters.</span></div>
      <div class="row2"><div class="field"><label for="npC">Client name</label><input id="npC" name="client_name" required><span class="err">Required.</span></div>
        <div class="field"><label for="npCo">Company <span class="opt">(optional)</span></label><input id="npCo" name="client_company"></div></div>
      <div class="row2"><div class="field"><label for="npP">Client phone or email <span class="opt">(never shown to suppliers)</span></label><input id="npP" name="client_contact"></div>
        <div class="field"><label for="npR">From a website request <span class="opt">(optional)</span></label><select id="npR" name="request_ref"><option value="">—</option>${reqs.filter((r) => !used.has(r.ref)).map((r) => `<option value="${r.ref}">${r.ref} · ${esc(r.name)} (${esc(r.company)})</option>`).join("")}</select></div></div>
      <div class="field"><label for="npN">Brief / notes <span class="opt">(optional)</span></label><textarea id="npN" name="notes" rows="3" style="min-height:70px"></textarea></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="submit">Create project</button></div>
    </form>`);
  const f = md.querySelector("#npF");
  f.request_ref.addEventListener("change", () => { const r = reqs.find((x) => x.ref === f.request_ref.value); if (!r) return; f.client_name.value = r.name; f.client_company.value = r.company === "Independent" ? "" : r.company; f.client_contact.value = r.contact || ""; if (!f.notes.value) f.notes.value = r.notes || ""; });
  ["title", "client_name", "client_company", "client_contact", "request_ref", "notes"].forEach((k) => { if (pre[k]) f[k].value = pre[k]; });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    const bad = [["title", (d.title || "").trim().length < 2], ["client_name", !(d.client_name || "").trim()]];
    bad.forEach(([k, b]) => f[k].closest(".field").classList.toggle("invalid", b));
    if (bad.some(([, b]) => b)) return;
    const id = DB.mode === "demo" ? "PRJ-" + (Math.max(100, ...DB.all("projects").map((p) => +p.id.split("-")[1] || 0)) + 1) : undefined;
    const p = DB.insert("projects", { ...(id ? { id } : {}), title: d.title.trim(), client_name: d.client_name.trim(), client_company: txt(d.client_company), client_contact: txt(d.client_contact), request_ref: d.request_ref || null, status: "draft", owner: (DB.me() || {}).id || null, notes: txt(d.notes), created_at: nowISO(), updated_at: nowISO() });
    if (pre.done) pre.done(DB.mode === "demo" ? p.id : null);
    close(); A.toast("Project created — add its services");
    // Live ids come from the database; wait for it before opening the record.
    if (DB.mode === "live") setTimeout(() => A.go("#/ops/projects"), 600); else A.go("#/ops/projects/" + p.id);
  });
}

function lineRow(l, p, open) {
  const v = vendorOf(lineVendor(l));
  const act = [];
  if (p.status === "confirmed") {
    if (["draft", "declined"].includes(l.status) && lineVendor(l)) act.push(`<button class="btn btn-sm btn-ink" type="button" data-to="offered" data-l="${l.id}">${l.status === "declined" ? "Offer again" : "Offer to supplier"}</button>`);
    if (l.status === "draft" && l.location_id) act.push(`<button class="btn btn-sm btn-ink" type="button" data-to="accepted" data-l="${l.id}">Owner confirmed</button>`);
  }
  if (l.status === "accepted" && Date.parse(l.ends_at) < Date.now()) act.push(`<button class="btn btn-sm" type="button" data-to="completed" data-l="${l.id}">Mark done</button>`);
  // Reassign keeps the original job on record and adds a linked replacement (js/jobops.js, OC-403/408).
  if (window.JOBOPS && ["offered", "accepted", "declined"].includes(l.status) && lineVendor(l)) act.push(`<button class="btn btn-sm" type="button" data-reassign="${l.id}">Reassign</button>`);
  if (!["cancelled", "completed"].includes(l.status)) act.push(`<button class="btn btn-sm" type="button" data-to="cancelled" data-l="${l.id}">Cancel</button>`);
  if (l.status === "draft") act.push(`<button class="btn btn-sm" type="button" data-del="${l.id}">Remove</button>`);
  return `<tr class="${open ? "on" : ""}"><td><a href="#/ops/projects/${p.id}?line=${l.id}" style="font-weight:500">${esc(lineName(l))}</a><div class="muted small">${lineKind(l)}${v ? " · " + esc(v.company) : l.location_id ? " · owner via One Click" : ""}${l.qty > 1 ? " · ×" + l.qty : ""}</div></td>
    <td class="small">${when(l)}</td><td>${tag(L_STATUS, l.status)}${l.status === "declined" && l.decline_reason ? `<div class="muted small">${esc(l.decline_reason)}</div>` : ""}${l.location_id && l.owner_confirmation ? `<div class="muted small" data-owner-conf>Owner: ${esc(l.owner_confirmation)}</div>` : ""}</td>
    <td class="mono">${A.fmtSAR(l.supplier_cost)}</td><td class="mono">${A.fmtSAR(l.sell_price)}</td><td style="text-align:end;white-space:nowrap">${act.join(" ")}</td></tr>`;
}

function lineDetail(l) {
  return `<section class="box prj-line"><div class="box-h"><h2>${esc(lineName(l))}</h2><a class="small" href="#/ops/projects/${l.project_id}">Close</a></div>
    <form class="src-form" data-kind="line" data-l="${l.id}">
      <div class="prj-grid">
        <label>Starts <input type="datetime-local" name="starts_at" value="${toLocalInput(l.starts_at)}" required></label>
        <label>Ends <input type="datetime-local" name="ends_at" value="${toLocalInput(l.ends_at)}" required></label>
        <label>Quantity <input type="number" name="qty" min="1" max="1000" value="${l.qty}"></label>
        <label>Supplier cost (SAR, internal) <input type="number" name="supplier_cost" min="0" step="1" value="${l.supplier_cost ?? ""}"></label>
        <label>Client price (SAR) <input type="number" name="sell_price" min="0" step="1" value="${l.sell_price ?? ""}"></label>
        ${l.vendor_id ? `<label class="wide">Custom service <input name="description" maxlength="500" value="${esc(l.description || "")}" required></label>` : ""}
        <label class="wide">Address <input name="address" maxlength="300" value="${esc(l.address || "")}"></label>
        <label class="wide">Map link <input name="map_url" type="url" maxlength="500" value="${esc(l.map_url || "")}" placeholder="https://maps.google.com/…"></label>
        <label class="wide">Instructions for the supplier <textarea name="instructions" rows="3" maxlength="2000">${esc(l.instructions || "")}</textarea></label>
      </div>
      <div><button class="btn btn-sm btn-ink" type="submit">Save</button> ${["offered", "accepted"].includes(l.status) ? `<span class="muted small">The supplier sees changes straight away. New dates go back to the supplier to accept again.</span>` : ""}</div>
      ${["offered", "accepted"].includes(l.status) ? `<label class="small" style="display:block;margin-top:10px">Reason, if you cancel this job <span class="muted">(sent to the supplier)</span> <input id="cancelReason" maxlength="300" placeholder="e.g. Client moved the shoot"></label>` : ""}
    </form>
    ${linePanels.map((x) => x.render(l)).join("")}
  </section>`;
}

function addLineForm(p) {
  const its = items().filter((i) => i.status === "live").sort((a, b) => a.title.localeCompare(b.title));
  const locs = DB.all("locations", (l) => !l.duplicate_of && !["declined", "inactive"].includes(l.stage));
  const first = linesOf(p.id)[0];
  return `<form class="box src-form" id="addLine"><div class="box-h"><h2>Add a service</h2><span class="muted small">Prices fill in from the listing; change them if agreed otherwise</span></div>
    <div class="prj-grid" style="padding:12px 14px 0">
      <label>Type <select name="kind"><option value="item">Supplier listing</option><option value="location">One Click location</option><option value="custom">Custom service</option></select></label>
      <label class="wide" data-k="item">Listing <select name="item_id">${its.map((i) => `<option value="${i.id}">${esc(i.title)} — ${esc((vendorOf(i.vendor) || {}).company || "")}</option>`).join("")}</select></label>
      <label class="wide" data-k="location" hidden>Location <select name="location_id">${locs.map((l) => `<option value="${l.id}">${esc(l.name)} (${l.id})</option>`).join("")}</select></label>
      <label data-k="custom" hidden>Supplier <select name="vendor_id">${vendors().map((v) => `<option value="${v.id}">${esc(v.company)}</option>`).join("")}</select></label>
      <label class="wide" data-k="custom" hidden>What they provide <input name="description" maxlength="500" placeholder="e.g. Canopy fitted to the production truck"></label>
      <label>Starts <input type="datetime-local" name="starts_at" value="${first ? toLocalInput(first.starts_at) : ""}" required></label>
      <label>Ends <input type="datetime-local" name="ends_at" value="${first ? toLocalInput(first.ends_at) : ""}" required></label>
      <label>Quantity <input type="number" name="qty" min="1" max="1000" value="1"></label>
    </div>
    <div style="padding:10px 14px 14px"><button class="btn btn-sm btn-ink" type="submit">Add service</button></div>
  </form>`;
}

/* Default prices for a new line: listing rate × days (or people) × quantity. */
function defaultPrices(l) {
  if (l.item_id) {
    const it = itemOf(l.item_id); if (!it || !+it.price) return { supplier_cost: null, sell_price: null };
    const n = (it.unit === "person" ? 1 : units(l)) * l.qty;
    const sell = MARKET.api.clientPrice(it);
    return { supplier_cost: Math.round(+it.price * n), sell_price: sell ? Math.round(sell * n) : null };
  }
  if (l.location_id) {
    const loc = DB.get("locations", l.location_id) || {}; const n = units(l);
    return { supplier_cost: loc.supplier_cost != null ? loc.supplier_cost * n : null, sell_price: loc.sell_price != null ? loc.sell_price * n : null };
  }
  return { supplier_cost: null, sell_price: null };
}

function projectPage(main, q, id) {
  const p = projectOf(id);
  if (!p) { main.innerHTML = `<div class="box" style="padding:20px">No project called ${esc(id)}. <a href="#/ops/projects">All projects</a></div>`; return; }
  A.setTitle(`${p.title} — Ops`);
  if (q.get("view") === "quote") return quoteView(main, p, q);
  if (views[q.get("view")]) return views[q.get("view")](main, p, q);
  const ls = linesOf(p.id), t = totals(p.id);
  const open = ls.find((l) => l.id === q.get("line"));
  // Sending and approving go through quote versions (quotes.js): each version is kept, and the approval is recorded against one.
  const Q = window.QUOTES, resend = Q && (!Q.latest(p.id) || Q.needsResend(p));
  const next = { draft: [["quoted", Q && Q.latest(p.id) ? "Send new quote version" : "Send quote"]],
    quoted: [...(Q && Q.canApprove(p) && !resend ? [["confirmed", "Record client approval"]] : []), ...(resend ? [["resend", "Send new version"]] : []), ["draft", "Back to draft"]],
    confirmed: [...(Q && Q.canApprove(p) && !resend ? [["confirmed", "Record approval of revision"]] : []), ...(resend ? [["resend", "Send revised quote"]] : []), ["completed", "Close project"]],
    completed: [], cancelled: [["draft", "Reopen"]] }[p.status];
  const req = p.request_ref ? ` · from request <span class="mono">${esc(p.request_ref)}</span>` : "";
  main.innerHTML = `<div class="small muted"><a href="#/ops/projects">Projects</a> / <span class="mono">${p.id}</span></div>
    <div class="ops-top" style="margin-top:8px"><div><h1>${esc(p.title)}</h1><div class="muted">${esc(p.client_name)}${p.client_company ? " · " + esc(p.client_company) : ""}${req}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${tag(P_STATUS, p.status)}<a class="btn btn-sm" href="#/ops/projects/${p.id}?view=quote">Quote</a>${next.map(([k, lb]) => `<button class="btn btn-sm ${["confirmed", "quoted", "resend"].includes(k) ? "btn-ink" : ""}" type="button" data-ps="${k}">${lb}</button>`).join("")}${["completed", "cancelled"].includes(p.status) ? "" : `<button class="btn btn-sm" type="button" data-ps="cancelled">Cancel project</button>`}</div></div>
    <div class="stats" style="grid-template-columns:repeat(4,1fr)">
      <div class="stat"><b>${A.fmtSAR(t.sell)}</b><span>Client total${t.unpriced ? ` · ${t.unpriced} not priced` : ""}</span></div>
      <div class="stat"><b>${A.fmtSAR(t.cost)}</b><span>Supplier costs</span></div>
      <div class="stat"><b>${A.fmtSAR(t.margin)}</b><span>Margin${t.sell ? ` · ${Math.round((t.margin / t.sell) * 100)}%` : ""}</span></div>
      <div class="stat"><b>${ls.filter((l) => l.status === "accepted").length}/${ls.filter(live).length}</b><span>Services confirmed</span></div>
    </div>
    ${window.QUOTES ? QUOTES.banner(p) : ""}
    ${p.status === "draft" || p.status === "quoted" ? `<div class="banner" style="margin-bottom:14px">Suppliers are offered their jobs once the client approves the quote.</div>` : ""}
    <div class="box" style="overflow-x:auto"><table class="dtable prj-lines"><thead><tr><th>Service</th><th>When</th><th>Status</th><th>Supplier cost</th><th>Client price</th><th></th></tr></thead><tbody>
      ${ls.map((l) => lineRow(l, p, open && open.id === l.id)).join("") || `<tr><td colspan="6" class="muted">No services yet.</td></tr>`}
    </tbody></table></div>
    ${open ? lineDetail(open) : ""}
    ${projectPanels.map((x) => x.render(p)).join("")}
    ${["completed", "cancelled"].includes(p.status) ? "" : addLineForm(p)}
    ${window.QUOTES ? QUOTES.panel(p) : ""}
    <section class="box" style="margin-top:16px"><div class="box-h"><h2>Client &amp; notes</h2><span class="muted small">Client details are never shown to suppliers</span></div>
      <form class="src-form" data-kind="project"><div class="prj-grid">
        <label>Client name <input name="client_name" value="${esc(p.client_name)}" required></label>
        <label>Company <input name="client_company" value="${esc(p.client_company || "")}"></label>
        <label>Phone or email <input name="client_contact" value="${esc(p.client_contact || "")}"></label>
        <label>Owner <select name="owner"><option value="">—</option>${DB.all("staff").map((s) => `<option value="${s.id}" ${p.owner === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
        <label class="wide">Brief / notes <textarea name="notes" rows="3">${esc(p.notes || "")}</textarea></label>
      </div><div><button class="btn btn-sm" type="submit">Save</button></div></form>
    </section>`;
  const redraw = () => projectPage(main, new URLSearchParams(location.hash.split("?")[1] || ""), id);
  const f = main.querySelector("#addLine");
  if (f) {
    const sync = () => f.querySelectorAll("[data-k]").forEach((x) => { x.hidden = x.dataset.k !== f.kind.value; });
    f.kind.addEventListener("change", sync);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f).entries());
      const starts = fromLocalInput(d.starts_at), ends = fromLocalInput(d.ends_at);
      if (!starts || !ends) return A.toast("Add a start and end time");
      if (ends <= starts) return A.toast("The end is before the start");
      if (d.kind === "custom" && !txt(d.description)) return A.toast("Say what the custom service is");
      if (d.kind === "location" && !d.location_id) return A.toast("No location to choose yet");
      const l = { project_id: p.id, item_id: d.kind === "item" ? d.item_id : null, location_id: d.kind === "location" ? d.location_id : null, vendor_id: d.kind === "custom" ? d.vendor_id : null,
        description: d.kind === "custom" ? d.description.trim() : null, qty: Math.max(1, +d.qty || 1), starts_at: starts, ends_at: ends, address: null, map_url: null, instructions: null,
        status: "draft", offered_at: null, responded_at: null, decline_reason: null, created_at: nowISO() };
      Object.assign(l, defaultPrices(l));
      if (l.item_id || l.location_id) { const why = cannotBook({ ...l, id: "new", status: "draft" }); if (why) A.toast(why + " You can still add it and change the dates.", 5000); }
      DB.insert("project_lines", l); A.toast("Service added"); redraw();
    });
  }
  main.querySelectorAll("form[data-kind]").forEach((fm) => fm.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(fm).entries());
    if (fm.dataset.kind === "project") {
      if (!txt(d.client_name)) return A.toast("Client name is required");
      DB.update("projects", p.id, { client_name: d.client_name.trim(), client_company: txt(d.client_company), client_contact: txt(d.client_contact), owner: d.owner || null, notes: txt(d.notes) });
      A.toast("Saved"); return redraw();
    }
    const l = DB.get("project_lines", fm.dataset.l);
    const patch = { starts_at: fromLocalInput(d.starts_at), ends_at: fromLocalInput(d.ends_at), qty: Math.max(1, +d.qty || 1), supplier_cost: num(d.supplier_cost), sell_price: num(d.sell_price), address: txt(d.address), map_url: txt(d.map_url), instructions: txt(d.instructions) };
    if ("description" in d) { if (!txt(d.description)) return A.toast("Say what the custom service is"); patch.description = d.description.trim(); }
    if (!patch.starts_at || !patch.ends_at || patch.ends_at <= patch.starts_at) return A.toast("Check the start and end times");
    if (["offered", "accepted"].includes(l.status)) { const why = cannotBook({ ...l, ...patch }); if (why) return A.toast(why, 5000); }
    const ch = changeLine(l, patch); A.toast(ch.moved ? "Saved — the supplier is asked to accept the new dates" : "Saved"); redraw();
  }));
  main.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ps) {
      const to = b.dataset.ps;
      if ((to === "quoted" || to === "resend") && !linesOf(p.id).filter(live).length) return A.toast("Add at least one service first");
      if ((to === "quoted" || to === "resend") && totals(p.id).unpriced) return A.toast("Give every service a client price before sending the quote");
      if (to === "confirmed") { const why = confirmChecks.map((f) => f(p)).find(Boolean); if (why) return A.toast(why, 5000); }
      if (window.QUOTES && (to === "quoted" || to === "resend")) return QUOTES.openSend(p, redraw);
      if (window.QUOTES && to === "confirmed") return QUOTES.openApprove(p, redraw);
      if (to === "completed" && linesOf(p.id).some((l) => ["offered", "accepted"].includes(l.status) && Date.parse(l.ends_at) > Date.now())) return A.toast("Some jobs haven't finished yet");
      if (to === "cancelled") linesOf(p.id).filter((l) => !["cancelled", "completed", "declined"].includes(l.status)).forEach((l) => changeLine(l, { status: "cancelled", cancel_reason: "The project was cancelled" }));
      DB.update("projects", p.id, { status: to });
      A.toast({ quoted: "Quote marked as sent", confirmed: "Confirmed — now offer each supplier their job", completed: "Project closed", cancelled: "Project cancelled", draft: "Back to draft" }[to]);
      return redraw();
    }
    if (b.dataset.del) { DB.remove("project_lines", b.dataset.del); A.toast("Removed"); return redraw(); }
    if (b.dataset.to) {
      const l = DB.get("project_lines", b.dataset.l); const to = b.dataset.to;
      if (to === "offered" || to === "accepted") { const why = cannotBook(l, to); if (why) return A.toast(why, 5000); }
      if (to === "offered" && (l.supplier_cost == null)) return A.toast("Agree the supplier's cost before offering the job");
      if (to === "accepted" && l.location_id && !l.vendor_id) return ownerConfirm(l, redraw);
      const patch = { status: to };
      if (to === "offered") Object.assign(patch, { offered_at: nowISO(), responded_at: null, decline_reason: null });
      if (to === "accepted") patch.responded_at = nowISO();
      if (to === "cancelled" && open && open.id === l.id) patch.cancel_reason = (main.querySelector("#cancelReason") || {}).value || null;
      changeLine(l, patch);
      A.toast({ offered: `Offered to ${esc((vendorOf(lineVendor(l)) || {}).company || "the supplier")}`, accepted: "Marked as confirmed", completed: "Marked done", cancelled: "Cancelled" }[to]);
      return redraw();
    }
    linePanels.forEach((x) => x.click && x.click(b, open, redraw));
    projectPanels.forEach((x) => x.click && x.click(b, p, redraw));
  };
  if (open) linePanels.forEach((x) => x.wire && x.wire(main, open, redraw));
  projectPanels.forEach((x) => x.wire && x.wire(main, p, redraw));
}

/* A clean quote to print or save as PDF. Only client prices; no supplier names or costs. */
/* A clean quote to print or save as PDF. Only client prices; no supplier names or costs.
   ?v=N shows version N exactly as it was sent; otherwise the latest version if nothing changed
   since, or the current services marked as not sent yet. */
function quoteView(main, p, q) {
  const Q = window.QUOTES, vs = Q ? Q.versions(p.id) : [];
  const ver = q && q.get("v") ? vs.find((x) => String(x.version) === q.get("v")) : vs[0] && Q.matches(vs[0]) ? vs[0] : null;
  const rows = ver
    ? [...(ver.lines.lines || []).map((l) => ({ name: l.name, sub: "", when: when(l), qty: l.qty, price: l.sell_price })), ...(ver.lines.extras || []).map((x) => ({ name: x.name, sub: "Extra", when: "", qty: 1, price: x.sell_price }))]
    : [...linesOf(p.id).filter(live).map((l) => ({ name: l.item_id ? (itemOf(l.item_id) || {}).subtype || lineName(l) : lineName(l), sub: l.item_id ? lineName(l) : "", when: when(l), qty: l.qty, price: l.sell_price })),
       ...extrasOf(p.id).map((x) => ({ name: x.label, sub: "Extra · " + lineName(x.line), when: "", qty: 1, price: x.sell }))];
  const total = ver ? ver.total : totals(p.id).sell;
  const label = ver ? `Version ${ver.version} · valid until ${A.fmtDate(ver.valid_until.slice(0, 10))}${Q.statusOf(ver) !== "sent" ? ` · ${Q.statusOf(ver) === "superseded" ? "replaced" : Q.statusOf(ver)}` : ""}`
    : vs.length ? `Not sent yet · changes since version ${vs[0].version}` : "Draft · not sent yet";
  main.innerHTML = `<div class="small muted no-print"><a href="#/ops/projects/${p.id}">← ${esc(p.title)}</a> · <button class="link" type="button" onclick="window.print()">Print or save as PDF</button></div>
    <article class="prj-quote">
      <header><img src="img/brand/logo.svg" alt="" height="22" onerror="this.remove()"><div><b>Quote</b><div class="mono">${p.id}</div><div class="muted small" data-quote-label>${esc(label)}</div><div class="muted small">${A.fmtDate((ver ? ver.sent_at : new Date().toISOString()).slice(0, 10))}</div></div></header>
      <p><b>${esc(p.client_name)}</b>${p.client_company ? `<br>${esc(p.client_company)}` : ""}</p>
      <h1>${esc(p.title)}</h1>
      <table class="dtable"><thead><tr><th>Service</th><th>When</th><th>Qty</th><th style="text-align:end">Price</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.name)}${r.sub ? `<div class="muted small">${esc(r.sub)}</div>` : ""}</td><td class="small">${r.when}</td><td>${r.qty}</td><td class="mono" style="text-align:end">${A.fmtSAR(r.price)}</td></tr>`).join("")}
      </tbody><tfoot><tr><th colspan="3">Total (excluding VAT)</th><th class="mono" style="text-align:end">${A.fmtSAR(total)}</th></tr></tfoot></table>
      <p class="muted small">Prices are set by One Click and include coordination of every service on the day. Changes and extras are quoted separately before they are added.</p>
    </article>`;
}

function opsPage(main, q, sub) {
  if (!sub) return opsList(main, q);
  const ids = linesOf(sub).map((l) => l.id);
  if (DB.mode !== "live" || !prefetch.length) return projectPage(main, q, sub);
  main.innerHTML = `<p class="muted">Loading…</p>`;
  loadFor(ids, [sub]).then(() => { if (main.isConnected) projectPage(main, q, sub); });
}

/* ---------- Supplier studio → Jobs ---------- */
const myJobs = (v) => DB.all("project_lines", (l) => l.status !== "draft" && lineVendor(l) === v.id);
function jobCard(l) {
  const it = itemOf(l.item_id);
  return `<a class="pt-req job-card" href="#/portal/jobs/${l.id}"><span class="pt-req-img">${it ? MARKET.thumb(it, { small: true }) : ""}</span><span style="min-width:0"><b>${esc(lineName(l))}</b><br><span class="muted small">${esc(projectTitle(l))} · ${when(l)}</span></span><span>${tag(L_STATUS, l.status)}</span></a>`;
}
function portalJobs(main, v, q, sub) {
  if (sub) {
    if (DB.mode !== "live" || !prefetch.length) return portalJob(main, v, sub);
    main.innerHTML = `<p class="muted">Loading…</p>`;
    return loadFor([sub], []).then(() => { if (main.isConnected) portalJob(main, v, sub); });
  }
  A.setTitle("Jobs");
  const js = myJobs(v).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const waiting = js.filter((l) => l.status === "offered");
  const upcoming = js.filter((l) => l.status === "accepted" && Date.parse(l.ends_at) > Date.now());
  const past = js.filter((l) => !waiting.includes(l) && !upcoming.includes(l)).reverse();
  const sec = (h, list, empty) => `<section class="pt-card" style="margin-bottom:16px"><div class="pt-card-h"><div><h2>${h}</h2><span>${list.length}</span></div></div><div class="job-list">${list.map(jobCard).join("") || `<div class="pt-empty">${empty}</div>`}</div></section>`;
  main.innerHTML = `<div class="pt-head"><div><h1>Jobs</h1><p>Work One Click has booked for you. Accept or decline every offer — the client is waiting on your answer.</p></div></div>
    ${sec("Waiting for your answer", waiting, "Nothing to answer.")}${sec("Coming up", upcoming, "No confirmed jobs coming up.")}${sec("Past and declined", past, "Nothing yet.")}`;
}
function portalJob(main, v, id) {
  const l = myJobs(v).find((x) => x.id === id);
  if (!l) { main.innerHTML = `<div class="pt-card"><p>Job not found. <a href="#/portal/jobs">All jobs</a></p></div>`; return; }
  A.setTitle(lineName(l));
  const h = hoursUntil(l.starts_at);
  main.innerHTML = `<div class="small" style="margin-bottom:8px"><a href="#/portal/jobs">← Jobs</a></div>
    <div class="pt-head"><div><h1>${esc(lineName(l))}</h1><p>${esc(projectTitle(l))} · <span class="mono">${l.project_id}</span></p></div><div>${tag(L_STATUS, l.status)}</div></div>
    <div class="job-grid">
      <section class="pt-card"><dl class="job-dl">
        <dt>When</dt><dd>${when(l)}${l.status === "accepted" && h > 0 ? `<div class="muted small">Starts in ${h < 48 ? Math.round(h) + " hours" : Math.round(h / 24) + " days"}</div>` : ""}</dd>
        <dt>Where</dt><dd>${esc(l.address || "One Click will send the address")}${l.map_url ? `<div><a href="${esc(l.map_url)}" target="_blank" rel="noopener">Open map ↗</a></div>` : ""}</dd>
        ${l.qty > 1 ? `<dt>Quantity</dt><dd>${l.qty}</dd>` : ""}
        ${l.description && l.vendor_id ? `<dt>What's needed</dt><dd>${esc(l.description)}</dd>` : ""}
        <dt>Instructions</dt><dd>${esc(l.instructions || "—").replace(/\n/g, "<br>")}</dd>
        <dt>Your pay</dt><dd class="mono">${A.fmtSAR(l.supplier_cost)}</dd>
      </dl>
      ${l.status === "offered" ? `<form class="job-answer" id="jobAns"><button class="pt-btn pt-btn-acc" type="button" data-ans="1">${MARKET.UI.check} Accept job</button><input name="reason" maxlength="300" placeholder="Reason, if you decline (optional)"><button class="pt-btn" type="button" data-ans="0">${MARKET.UI.x} Decline</button></form>` : ""}
      ${l.status === "declined" ? `<p class="muted small">You declined${l.decline_reason ? `: ${esc(l.decline_reason)}` : "."}</p>` : ""}
      </section>
      <div class="job-side">${jobPanels.map((x) => x.render(l, v)).join("")}</div>
    </div>`;
  const redraw = () => portalJob(main, v, id);
  const form = main.querySelector("#jobAns");
  if (form) form.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ans]"); if (!b) return;
    const accept = b.dataset.ans === "1"; const reason = txt(form.reason.value);
    const r = await respond(l.id, accept, reason);
    if (r && r.error) return;
    A.toast(accept ? "Accepted — it's on your calendar" : "Declined — thanks for telling us quickly");
    redraw();
  });
  jobPanels.forEach((x) => x.wire && x.wire(main, l, v, redraw));
}
/* Same rules as public.respond_job(). */
function respond(lineId, accept, reason) {
  return DB.call("respond_job", { p_line: lineId, p_accept: accept, p_reason: reason }, () => {
    const l = DB.get("project_lines", lineId);
    if (!l || l.status !== "offered") { A.toast("This job is no longer waiting for your answer"); return { error: "not offered" }; }
    if (accept) { const why = cannotBook(l, "accepted") || acceptChecks.map((f) => f(l)).find(Boolean); if (why) { A.toast(why, 5000); return { error: why }; } }
    DB.update("project_lines", lineId, { status: accept ? "accepted" : "declined", responded_at: nowISO(), decline_reason: accept ? null : reason });
    return true;
  }, ["project_lines"]);
}

function init(api) {
  A = api;
  A.opsTabs.push({ key: "projects", label: "Projects", count: () => (DB.isStaff() ? DB.all("project_lines", (l) => l.status === "declined" && projectOf(l.project_id)?.status === "confirmed").length + DB.all("projects", (p) => p.status === "quoted").length || null : null), render: opsPage });
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>`;
  MARKET.hooks.portalTabs.unshift({ key: "jobs", label: "Jobs", icon, count: (v) => myJobs(v).filter((l) => l.status === "offered").length || null, render: portalJobs });
  if (window.CALENDAR) CALENDAR.bookingSources.push(booked);
}
return { init, respond, newProject, linePanels, jobPanels, projectPanels, prefetch, views, extrasOf, confirmChecks, acceptChecks, extras, offerChecks, lineName, lineKind, lineVendor, projectTitle, myJobs, linesOf, totals, when, fmtTime, hoursUntil, riyDay, L_STATUS, P_STATUS, tag, itemOf };
})();
