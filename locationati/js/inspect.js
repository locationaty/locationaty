/* Location manager workspace (brief §08). Each One Click location on a project has an assigned
   location manager. At first entry they walk the location and record a "before" condition report
   (every room, the walls, floors, furniture and any existing damage, each with a photo or video);
   at wrap they repeat the same areas. Anything worse afterwards becomes a damage report (new
   damage, missing item, cleaning or restoration) with who is responsible and its status, attached
   to the project's closeout. Phone view: #/crew/site. Ops: on each location line of a project.
   Tables: supabase/inspections.sql. Photos: js/evidence.js. */

window.INSPECT = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M = 60e3;
const nowISO = () => new Date().toISOString();
const COND = { good: ["Good", "green"], dirty: ["Needs cleaning", "amber"], worn: ["Worn", "amber"], damaged: ["Damaged", "red"], missing: ["Missing", "red"] };
const RANK = { good: 0, dirty: 1, worn: 2, damaged: 3, missing: 4 };
const KIND = { new_damage: "New damage", missing_item: "Missing item", cleaning: "Cleaning", restoration: "Restoration" };
const KIND_OF = { damaged: "new_damage", missing: "missing_item", dirty: "cleaning", worn: "restoration" };
const WHO = { undetermined: "Not decided", client: "Client", supplier: "A supplier", one_click: "One Click", owner: "Owner (existing)" };
const DSTATUS = { open: ["Open", "red"], agreed: ["Agreed", "amber"], disputed: ["Disputed", "red"], resolved: ["Resolved", "green"] };
const DEFAULT_AREAS = ["Entrance and access", "Floors", "Walls and ceilings", "Furniture and fixtures", "Bathrooms", "Parking and outside", "Existing damage"];
const ctag = (k) => `<span class="tag ${COND[k][1]}">${COND[k][0]}</span>`;

/* ---------- Demo: the warehouse on today's shoot has its "before" report done ---------- */
(() => { if (typeof PROJECTS_SEED === "undefined") return; const l = PROJECTS_SEED.project_lines.find((x) => x.id === "PL-36"); if (l) l.site_manager = "ST-abdullah"; })();
const seedAt = (min) => { const l = (typeof PROJECTS_SEED !== "undefined" ? PROJECTS_SEED.project_lines : []).find((x) => x.id === "PL-36"); return new Date((l ? Date.parse(l.starts_at) : Date.now()) + min * M).toISOString(); };
const photo = (id) => `img/800/${id}.webp`;
DB.define("inspections", { lazy: true, seed: () => [{ id: "IN-1", line_id: "PL-36", phase: "before", staff_id: "ST-abdullah", notes: "Owner's site manager walked it with me. Scuff on the loading bay door was already there.", signoff_name: "Khalid (owner's site manager)", started_at: seedAt(-40), submitted_at: seedAt(-10) }] });
DB.define("inspection_items", { lazy: true, seed: () => [
  { id: "II-1", inspection_id: "IN-1", area: "Entrance and access", condition: "good", note: null, media_path: photo("photo-1652047567284-66229598070d"), created_at: seedAt(-38) },
  { id: "II-2", inspection_id: "IN-1", area: "Floors", condition: "worn", note: "Forklift marks along the main aisle.", media_path: photo("photo-1644079446600-219068676743"), created_at: seedAt(-33) },
  { id: "II-3", inspection_id: "IN-1", area: "Walls and ceilings", condition: "good", note: null, media_path: photo("photo-1546102741-936b7dcc25af"), created_at: seedAt(-28) },
  { id: "II-4", inspection_id: "IN-1", area: "Existing damage", condition: "damaged", note: "Dent and scuff on loading bay door 2 (before we arrived).", media_path: photo("photo-1652047567284-66229598070d"), created_at: seedAt(-20) }
] });
DB.define("damage_reports", { lazy: true, seed: [] });

/* ---------- Lookups ---------- */
const reportOf = (lineId, phase) => DB.all("inspections", (i) => i.line_id === lineId && i.phase === phase)[0] || null;
const itemsOf = (insp) => (insp ? DB.all("inspection_items", (x) => x.inspection_id === insp.id).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))) : []);
const damagesOf = (lineId) => DB.all("damage_reports", (d) => d.line_id === lineId).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const isSite = (l) => !!l.location_id && ["accepted", "completed"].includes(l.status);
const staffName = (id) => (DB.get("staff", id) || {}).name || "—";
function areasFor(l) {
  const before = itemsOf(reportOf(l.id, "before"));
  const spaces = DB.all("location_spaces", (s) => s.location_id === l.location_id).sort((a, b) => (a.sort || 0) - (b.sort || 0)).map((s) => s.name);
  return [...new Set([...spaces, ...DEFAULT_AREAS, ...before.map((x) => x.area)])];
}
/* Areas worse after than before (worked out, never stored). */
function worse(l) {
  const b = itemsOf(reportOf(l.id, "before")), a = itemsOf(reportOf(l.id, "after"));
  return a.map((x) => ({ after: x, before: b.find((y) => y.area === x.area) || null }))
    .filter(({ after, before }) => RANK[after.condition] > (before ? RANK[before.condition] : 0));
}
/* For the closeout and the payout rules. */
function summary(l) {
  const b = reportOf(l.id, "before"), a = reportOf(l.id, "after"), ds = damagesOf(l.id);
  return { before: b, after: a, beforeDone: !!(b && b.submitted_at), afterDone: !!(a && a.submitted_at), worse: worse(l).length, damages: ds, openDamage: ds.filter((d) => ["open", "disputed"].includes(d.status)).length };
}
/* A report that should exist by now but doesn't. */
function due(l, now = Date.now()) {
  if (!isSite(l)) return null;
  const s = summary(l);
  if (!s.beforeDone && now >= Date.parse(l.starts_at)) return "before";
  if (!s.afterDone && now >= Date.parse(l.ends_at)) return "after";
  return null;
}

/* Same rules as public.guard_inspection(). */
function cannotStart(l, phase) {
  if (!l || !l.location_id) return "Condition reports are for One Click locations.";
  if (!["accepted", "completed"].includes(l.status)) return "The location isn't confirmed for this project.";
  if (phase === "after" && !summary(l).beforeDone) return 'Submit the "before" report first.';
  return "";
}
function cannotSubmit(l, insp) {
  const xs = itemsOf(insp);
  if (!xs.length) return "Add at least one area.";
  if (xs.some((x) => !x.media_path)) return "Every area needs a photo or video.";
  if (insp.phase === "after") {
    const missing = [...new Set(itemsOf(reportOf(l.id, "before")).map((x) => x.area))].filter((ar) => !xs.some((x) => x.area === ar));
    if (missing.length) return "Photograph the same areas as before: " + missing.join(", ");
  }
  return "";
}
function ensureReport(l, phase) {
  let r = reportOf(l.id, phase);
  if (r) return r;
  const why = cannotStart(l, phase); if (why) { A.toast(why, 5000); return null; }
  return DB.insert("inspections", { line_id: l.id, phase, staff_id: (DB.me() || {}).id || null, notes: null, signoff_name: null, started_at: nowISO(), submitted_at: null });
}
/* After the "after" report: one damage report per area that got worse. */
function flagWorse(l) {
  const have = damagesOf(l.id);
  let n = 0;
  worse(l).forEach(({ after, before }) => {
    if (have.some((d) => d.after_item_id === after.id)) return;
    DB.insert("damage_reports", { line_id: l.id, area: after.area, kind: KIND_OF[after.condition], description: after.note || `${COND[after.condition][0]} at wrap${before ? `, ${COND[before.condition][0].toLowerCase()} before` : ""}.`,
      before_item_id: before ? before.id : null, after_item_id: after.id, responsible: "undetermined", responsible_vendor_id: null, estimate: null, status: "open", resolution: null,
      created_by: (DB.me() || {}).id || null, created_at: nowISO(), resolved_by: null, resolved_at: null });
    if (DB.mode === "demo") { const p = DB.get("projects", l.project_id) || {}; DB.insert("ops_alerts", { line_id: l.id, kind: "damage", staff_id: p.owner || null, body: `Damage reported: ${after.area} — ${after.note || COND[after.condition][0]}`.slice(0, 500), created_at: nowISO(), handled_at: null, handled_by: null }); }
    n++;
  });
  return n;
}

/* Load what a set of location lines needs (live). */
async function load(lineIds) {
  if (DB.mode !== "live") return;
  await Promise.all([DB.fetch("inspections", "line_id", lineIds), DB.fetch("damage_reports", "line_id", lineIds)]);
  await DB.fetch("inspection_items", "inspection_id", DB.all("inspections", (i) => lineIds.includes(i.line_id)).map((i) => i.id));
}

/* ---------- Location manager: phone view ---------- */
function shell(title, sub, body, back) {
  return `<div class="crew-shell"><div class="crew-top"><div class="row"><span>${back ? `<a href="${back}" style="color:#fff">‹ Back</a>` : "LOCATIONATY · Location manager"}</span><span>${esc((DB.me() || {}).name || "")}</span></div><h1>${title}</h1><div class="sub">${sub}</div></div><div class="crew-body">${body}</div></div>`;
}
function siteList(view, q) {
  A.setTitle("Location manager");
  if (!DB.isStaff()) { view.innerHTML = shell("Location manager", "One Click staff only", `<p>Sign in with your One Click staff login to see your locations.</p><a class="btn" href="#/ops">Go to Ops</a>`); return; }
  const me = (DB.me() || {}).id;
  const all = q.get("all") === "1";
  const ls = DB.all("project_lines", (l) => isSite(l) && (all || l.site_manager === me) && Date.parse(l.ends_at) > Date.now() - 7 * 864e5).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const draw = () => {
    view.innerHTML = shell("Your locations", "Before and after condition reports", `
      <div class="ops-filters"><a class="btn btn-sm ${all ? "" : "btn-ink"}" href="#/crew/site">Assigned to me</a><a class="btn btn-sm ${all ? "btn-ink" : ""}" href="#/crew/site?all=1">All locations</a></div>
      ${ls.map((l) => { const s = summary(l); const d = due(l);
        return `<a class="ins-card" href="#/crew/site/${l.id}"><b>${esc(PROJECTS.lineName(l))}</b><span class="muted small">${esc(PROJECTS.projectTitle(l))} · ${PROJECTS.when(l)}</span>
          <span>${s.beforeDone ? `<span class="tag green">Before done</span>` : `<span class="tag ${d === "before" ? "red" : ""}">Before ${d === "before" ? "due now" : "to do"}</span>`} ${s.afterDone ? `<span class="tag green">After done</span>` : `<span class="tag ${d === "after" ? "red" : ""}">After ${d === "after" ? "due now" : "at wrap"}</span>`}${s.openDamage ? ` <span class="tag red">${s.openDamage} damage</span>` : ""}</span></a>`; }).join("") || `<p class="muted">No locations ${all ? "in the last week or coming up" : "assigned to you. Ops assigns a location manager on each project's location"}.</p>`}`);
  };
  view.innerHTML = shell("Your locations", "Loading…", "");
  load(ls.map((l) => l.id)).then(() => { if (location.hash.startsWith("#/crew/site")) draw(); });
}
const extra = new Map();   // areas the manager added that have no photo yet (this visit only)
function siteReport(view, q, lineId) {
  const l = DB.get("project_lines", lineId);
  if (!l || !isSite(l)) { view.innerHTML = shell("Not found", "", `<p>This location isn't on a confirmed project. <a href="#/crew/site">Your locations</a></p>`); return; }
  A.setTitle("Condition report");
  const draw = () => {
    if (!location.hash.startsWith("#/crew/site/" + lineId)) return;
    const s = summary(l);
    const phase = q.get("p") || (s.beforeDone ? "after" : "before");
    const r = reportOf(l.id, phase), xs = itemsOf(r), done = !!(r && r.submitted_at);
    const before = itemsOf(reportOf(l.id, "before"));
    const areas = phase === "after" ? [...new Set(before.map((x) => x.area))] : [...new Set([...areasFor(l), ...(extra.get(l.id) || [])])];
    const others = [...new Set(xs.filter((x) => !areas.includes(x.area)).map((x) => x.area))];
    const blocked = cannotStart(l, phase);
    const loc = DB.get("locations", l.location_id) || {};
    const row = (area) => {
      const got = xs.filter((x) => x.area === area), b = before.find((x) => x.area === area);
      return `<div class="ins-area ${got.length ? "on" : ""}"><div class="ins-area-h"><b>${esc(area)}</b>${got.length ? ctag(got[got.length - 1].condition) : `<span class="muted small">To do</span>`}</div>
        ${phase === "after" && b ? `<div class="ins-cmp"><div>${EVIDENCE.media(b.media_path, "Before: " + area)}<span class="small muted">Before · ${COND[b.condition][0]}</span></div>${got.length ? `<div>${EVIDENCE.media(got[got.length - 1].media_path, "After: " + area)}<span class="small muted">After · ${COND[got[got.length - 1].condition][0]}</span></div>` : ""}</div>` : ""}
        ${phase === "before" ? got.map((x) => `<div class="ins-got">${EVIDENCE.media(x.media_path, area)}<div class="small">${ctag(x.condition)} ${esc(x.note || "")}${done ? "" : ` <button class="link small" type="button" data-rm="${x.id}">Remove</button>`}</div></div>`).join("") : ""}
        ${done || blocked ? "" : `<form class="ins-add" data-area="${esc(area)}">${EVIDENCE.picker("media", { label: got.length ? "Add another photo or video" : "Photo or video", video: true })}
          <select name="condition" aria-label="Condition">${Object.entries(COND).map(([k, [lb]]) => `<option value="${k}">${lb}</option>`).join("")}</select>
          <input name="note" maxlength="500" placeholder="Note (what you see, existing marks…)"><button class="btn btn-sm btn-ink" type="submit">Save area</button></form>`}</div>`;
    };
    const covered = areas.filter((ar) => xs.some((x) => x.area === ar)).length;
    view.innerHTML = shell(esc(loc.name || PROJECTS.lineName(l)), `${esc(PROJECTS.projectTitle(l))} · ${PROJECTS.when(l)}`, `
      <div class="crew-tabs" role="group" style="margin:-14px -16px 14px">${["before", "after"].map((p) => `<button type="button" data-ph="${p}" aria-pressed="${phase === p}">${p === "before" ? "Before (first entry)" : "After (wrap)"}${reportOf(l.id, p) && reportOf(l.id, p).submitted_at ? " ✓" : ""}</button>`).join("")}</div>
      ${blocked ? `<div class="banner">${esc(blocked)}</div>` : done ? `<div class="banner green">Submitted ${PROJECTS.fmtTime(r.submitted_at)} by ${esc(staffName(r.staff_id))}${r.signoff_name ? ` · agreed with ${esc(r.signoff_name)}` : ""}.</div>` : `<p class="small">${phase === "before" ? "Walk every area before anything is moved. Photograph each one and note any marks or damage that are already there." : "Photograph the same areas again. Anything worse than before becomes a damage report for Ops."} <b>${covered} of ${areas.length}</b> done.</p>`}
      ${areas.map(row).join("")}${others.map(row).join("")}
      ${done || blocked || phase === "after" ? "" : `<form class="ins-new" id="insNew"><input name="area" maxlength="120" placeholder="Another area, e.g. Kitchen — counter" required><button class="btn btn-sm" type="submit">Add area</button></form>`}
      ${done || blocked ? "" : `<form class="ins-submit" id="insSubmit"><input name="signoff" maxlength="120" placeholder="Walked with (owner's or client's representative, optional)" value="${esc((r && r.signoff_name) || "")}"><textarea name="notes" rows="2" maxlength="2000" placeholder="Notes for Ops (optional)">${esc((r && r.notes) || "")}</textarea><button class="btn btn-ink" type="submit">Submit ${phase} report</button></form>`}`, "#/crew/site");
    EVIDENCE.hydrate(view);
  };
  view.onclick = (e) => {
    const t = e.target.closest("[data-ph]"); if (t) { location.hash = `#/crew/site/${lineId}?p=${t.dataset.ph}`; return; }
    const rm = e.target.closest("[data-rm]"); if (rm) { DB.remove("inspection_items", rm.dataset.rm); A.toast("Removed"); return draw(); }
  };
  view.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target; const s = summary(l); const phase = q.get("p") || (s.beforeDone ? "after" : "before");
    if (f.id === "insNew") {
      const ar = String(f.area.value || "").trim(); if (!ar) return;
      extra.set(l.id, [...new Set([...(extra.get(l.id) || []), ar])]);
      A.toast("Area added — photograph it"); return draw();
    }
    if (f.classList.contains("ins-add")) {
      const file = f.media.files[0]; if (!file) return A.toast("Take a photo or video of this area");
      const r = ensureReport(l, phase); if (!r) return;
      const btn = f.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Saving…";
      try {
        const path = await EVIDENCE.upload(file, l.id, phase);
        DB.insert("inspection_items", { inspection_id: r.id, area: f.dataset.area, condition: f.condition.value, note: String(f.note.value || "").trim() || null, media_path: path, created_at: nowISO() });
        A.toast("Saved"); draw();
      } catch (err) { btn.disabled = false; btn.textContent = "Save area"; A.toast(`Couldn't save: ${LIVE.safeError(err)}`, 5000); }
      return;
    }
    if (f.id === "insSubmit") {
      const r = reportOf(l.id, phase); if (!r) return A.toast("Add at least one area.");
      const why = cannotSubmit(l, r); if (why) return A.toast(why, 6000);
      DB.update("inspections", r.id, { signoff_name: String(f.signoff.value || "").trim() || null, notes: String(f.notes.value || "").trim() || null, submitted_at: nowISO() });
      const n = phase === "after" ? flagWorse(l) : 0;
      A.toast(phase === "before" ? "Before report submitted" : n ? `After report submitted — ${n} damage report${n === 1 ? "" : "s"} sent to Ops` : "After report submitted — nothing worse than before", 5000);
      draw();
    }
  };
  view.innerHTML = shell("Condition report", "Loading…", "");
  load([l.id]).then(draw);
}

/* ---------- Ops: on a location line ---------- */
const linePanel = {
  render(l) {
    if (!isSite(l)) return "";
    const s = summary(l);
    const b = itemsOf(s.before), a = itemsOf(s.after);
    const areas = [...new Set([...b.map((x) => x.area), ...a.map((x) => x.area)])];
    const st = (r) => (r && r.submitted_at ? `<span class="tag green">Submitted ${PROJECTS.fmtTime(r.submitted_at)}</span>` : r ? `<span class="tag amber">In progress</span>` : `<span class="tag">Not started</span>`);
    const vendors = [...new Set(DB.all("project_lines", (x) => x.project_id === l.project_id).map(PROJECTS.lineVendor).filter(Boolean))].map((id) => MARKET.api.vendorOf(id)).filter(Boolean);
    return `<div class="prj-sub" id="insOps"><h3>Location manager and condition reports</h3>
      <div class="ins-head"><label class="small">Location manager <select id="insMgr"><option value="">— assign —</option>${DB.all("staff").map((x) => `<option value="${x.id}" ${l.site_manager === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
        <span class="small">Before ${st(s.before)}</span><span class="small">After ${st(s.after)}</span><a class="small" href="#/crew/site/${l.id}">Open the phone view ↗</a></div>
      ${areas.length ? `<div class="ins-grid">${areas.map((ar) => { const x = b.find((i) => i.area === ar), y = a.find((i) => i.area === ar); const bad = y && RANK[y.condition] > (x ? RANK[x.condition] : 0);
        return `<div class="ins-cell ${bad ? "bad" : ""}"><b class="small">${esc(ar)}</b><div class="ins-cmp"><div>${x ? EVIDENCE.media(x.media_path, "Before: " + ar) : `<span class="ev ev-none">—</span>`}<span class="small">${x ? ctag(x.condition) : "Before"}</span></div><div>${y ? EVIDENCE.media(y.media_path, "After: " + ar) : `<span class="ev ev-none">After</span>`}<span class="small">${y ? ctag(y.condition) : ""}</span></div></div>${(y && y.note) || (x && x.note) ? `<div class="muted small">${esc((y && y.note) || x.note)}</div>` : ""}</div>`; }).join("")}</div>` : ""}
      ${[s.before, s.after].filter((r) => r && (r.notes || r.signoff_name)).map((r) => `<p class="small">${r.phase === "before" ? "Before" : "After"}: ${r.signoff_name ? `walked with ${esc(r.signoff_name)}. ` : ""}${esc(r.notes || "")}</p>`).join("")}
      <h3 style="margin-top:14px">Damage, missing items and cleaning</h3>
      ${s.damages.map((d) => `<form class="dmg" data-dmg="${d.id}"><div><b>${esc(d.area)}</b> · ${KIND[d.kind]} ${`<span class="tag ${DSTATUS[d.status][1]}">${DSTATUS[d.status][0]}</span>`}<div class="small">${esc(d.description)}</div>${d.resolved_at ? `<div class="muted small">Resolved ${PROJECTS.fmtTime(d.resolved_at)}: ${esc(d.resolution || "")}</div>` : ""}</div>
        <div class="prj-grid"><label>Responsible <select name="responsible">${Object.entries(WHO).map(([k, lb]) => `<option value="${k}" ${d.responsible === k ? "selected" : ""}>${lb}</option>`).join("")}</select></label>
          <label>Which supplier <select name="responsible_vendor_id"><option value="">—</option>${vendors.map((v) => `<option value="${v.id}" ${d.responsible_vendor_id === v.id ? "selected" : ""}>${esc(v.company)}</option>`).join("")}</select></label>
          <label>Estimate (SAR) <input name="estimate" type="number" min="0" step="1" value="${d.estimate ?? ""}"></label>
          <label>Status <select name="status">${Object.entries(DSTATUS).map(([k, [lb]]) => `<option value="${k}" ${d.status === k ? "selected" : ""}>${lb}</option>`).join("")}</select></label>
          <label class="wide">How it was resolved <input name="resolution" maxlength="1000" value="${esc(d.resolution || "")}" placeholder="Needed to resolve, e.g. client paid SAR 800 for repainting"></label></div>
        <div><button class="btn btn-sm" type="submit">Save</button></div></form>`).join("") || `<p class="muted small">Nothing reported.</p>`}
      <form class="dmg-new" id="dmgNew"><select name="area" aria-label="Area">${areasFor(l).map((ar) => `<option>${esc(ar)}</option>`).join("")}</select><select name="kind" aria-label="Type">${Object.entries(KIND).map(([k, lb]) => `<option value="${k}">${lb}</option>`).join("")}</select><input name="description" maxlength="1000" placeholder="What's wrong" required><button class="btn btn-sm" type="submit">Report</button></form>
    </div>`;
  },
  wire(main, l, redraw) {
    const box = main.querySelector("#insOps"); if (!box) return;
    EVIDENCE.hydrate(box);
    box.querySelector("#insMgr").addEventListener("change", (e) => { DB.update("project_lines", l.id, { site_manager: e.target.value || null }); A.toast(e.target.value ? `${staffName(e.target.value)} is the location manager` : "Unassigned"); redraw(); });
    box.addEventListener("submit", (e) => {
      e.preventDefault(); e.stopPropagation();
      const f = e.target;
      if (f.id === "dmgNew") {
        const d = String(f.description.value || "").trim(); if (d.length < 3) return A.toast("Describe what's wrong");
        DB.insert("damage_reports", { line_id: l.id, area: f.area.value, kind: f.kind.value, description: d, before_item_id: null, after_item_id: null, responsible: "undetermined", responsible_vendor_id: null, estimate: null, status: "open", resolution: null, created_by: (DB.me() || {}).id || null, created_at: nowISO(), resolved_by: null, resolved_at: null });
        A.toast("Reported"); return redraw();
      }
      if (f.dataset.dmg) {
        const old = DB.get("damage_reports", f.dataset.dmg);
        const x = Object.fromEntries(new FormData(f).entries());
        if (x.status === "resolved" && String(x.resolution || "").trim().length < 3) return A.toast("Say how it was resolved");
        if (old.status === "resolved" && x.status === "resolved") return A.toast("This damage report is resolved. Reopen it first.");
        const patch = { responsible: x.responsible, responsible_vendor_id: x.responsible === "supplier" ? x.responsible_vendor_id || null : null, estimate: x.estimate === "" ? null : +x.estimate, status: x.status, resolution: String(x.resolution || "").trim() || null };
        if (x.status === "resolved") Object.assign(patch, { resolved_at: nowISO(), resolved_by: (DB.me() || {}).id || null }); else Object.assign(patch, { resolved_at: null, resolved_by: null });
        DB.update("damage_reports", old.id, patch); A.toast("Saved"); redraw();
      }
    });
  }
};

function init(api) {
  A = api;
  PROJECTS.prefetch.push((lineIds) => load(lineIds));
  PROJECTS.linePanels.splice(1, 0, linePanel);
  A.routes.unshift([/^\/crew\/site(?:\/([\w-]+))?$/, (m, q) => (m[1] ? siteReport(A.view, q, m[1]) : siteList(A.view, q))]);
  if (window.FIELD) FIELD.boardStats.push({ label: "Location reports due", href: "#/crew/site?all=1", count: (lines) => DB.all("project_lines", (l) => isSite(l) && Date.parse(l.ends_at) > Date.now() - 864e5 && due(l)).length });
}
return { init, summary, due, worse, isSite, COND, KIND, DSTATUS, WHO, load };
})();
