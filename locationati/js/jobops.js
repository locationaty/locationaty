/* Job operations (QA checklist OC-403 to OC-408): reassigning a job, the job's history, and the
   files a supplier delivers for a job.
   - Reassign: Ops moves an offered, accepted or declined job to another listing or supplier, with a
     reason. The original job is cancelled and kept with its messages, check-ins, files and history;
     the replacement is a linked draft to offer. The original supplier is told.
   - History: every state change, reassignment and change to a confirmed job's cost, time or place,
     with who did it and when (live: public.job_events, written by the database).
   - Files: the supplier uploads deliverables (e.g. a set drawing) to the job's private folder; each
     upload is a new version. One Click asks for a revision with a note, or gives final approval.
     Nothing can be overwritten or deleted.
   - Declines and supplier messages reach the project's owner as alerts on the Field board.
   Shown under each project line (Ops) and each job (Supplier studio). Tables: supabase/section04.sql. */

window.JOBOPS = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const P = () => PROJECTS;

DB.define("job_events", { own: true, lazy: true, order: "at", seed: [] });
DB.define("job_files", { own: true, lazy: true, order: "created_at", seed: [] });

const stamp = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const staffName = (id) => (DB.get("staff", id) || {}).name || id;
const vendorName = (id) => ((id && MARKET.api.vendorOf(id)) || {}).company || id || "";
const FIELDS = { starts_at: "start", ends_at: "end", qty: "quantity", supplier_cost: "supplier cost", sell_price: "client price", address: "address", map_url: "map link", instructions: "instructions", description: "description" };
const EVENT = { created: "Added", offered: "Offered to the supplier", accepted: "Accepted", declined: "Declined", cancelled: "Cancelled", completed: "Completed", reassigned: "Reassigned", changed: "Changed" };
const FILE = { submitted: ["Waiting for review", "amber"], changes_requested: ["Revision requested", "red"], approved: ["Final — approved", "green"], superseded: ["Replaced by a newer version", ""] };

/* ---------- History ---------- */
/* Live: the database's log. Demo: the same story told from the job's own fields. */
function history(l) {
  if (DB.mode === "live") return DB.all("job_events", (e) => e.line_id === l.id).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const ev = [{ event: "created", at: l.created_at, changes: l.replaces_line ? { replaces: l.replaces_line } : null }];
  if (l.offered_at) ev.push({ event: "offered", at: l.offered_at, vendor_id: P().lineVendor(l) });
  if (l.responded_at && ["accepted", "declined", "completed"].includes(l.status)) ev.push({ event: l.status === "declined" ? "declined" : "accepted", at: l.responded_at, reason: l.decline_reason, actor_vendor: P().lineVendor(l) });
  DB.all("job_events", (e) => e.line_id === l.id).forEach((e) => ev.push(e));
  return ev.sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
function fmtVal(f, v) {
  if (v == null || v === "") return "—";
  if (f === "starts_at" || f === "ends_at") return stamp(v);
  if (f === "supplier_cost" || f === "sell_price") return A.fmtSAR(v);
  return esc(String(v).slice(0, 80));
}
function historyHTML(l, forSupplier) {
  const ev = history(l);
  return `<ul class="job-hist">${ev.map((e) => {
    const who = e.actor_staff ? ` · ${forSupplier ? "One Click" : esc(staffName(e.actor_staff))}` : e.actor_vendor ? ` · ${esc(vendorName(e.actor_vendor))}` : "";
    const ch = e.event === "changed" && e.changes ? Object.entries(e.changes).filter(([f]) => FIELDS[f] && !(forSupplier && f === "sell_price")).map(([f, x]) => `${FIELDS[f]}: ${fmtVal(f, x.from)} → ${fmtVal(f, x.to)}`).join("; ") : "";
    const rep = e.changes && e.changes.replaces ? ` (replaces an earlier job)` : "";
    return `<li><b>${EVENT[e.event] || esc(e.event)}</b>${rep}${e.vendor_id && ["offered", "reassigned"].includes(e.event) && !forSupplier ? ` · ${esc(vendorName(e.vendor_id))}` : ""}<span class="muted small"> · ${stamp(e.at)}${who}</span>${e.reason ? `<div class="small">${esc(e.reason)}</div>` : ""}${ch ? `<div class="small">${ch}</div>` : ""}</li>`;
  }).join("")}</ul>`;
}

/* ---------- Reassign ---------- */
function reassign(lineId, target, reason, description, cost) {
  const args = { p_line: lineId, p_item: target.item_id || null, p_vendor: target.vendor_id || null, p_reason: reason, p_description: description || null };
  return DB.call("reassign_job", args, () => {
    // Same rules as public.reassign_job().
    const l = DB.get("project_lines", lineId);
    if (!l || !["offered", "accepted", "declined"].includes(l.status)) { A.toast("Only an offered, accepted or declined job can be reassigned."); return { error: "status" }; }
    if (String(reason || "").trim().length < 3) { A.toast("Say why the job is being reassigned; the reason stays on record."); return { error: "reason" }; }
    if (target.item_id && target.item_id === l.item_id) { A.toast("That is the same listing. Pick another one."); return { error: "same" }; }
    if (target.vendor_id && target.vendor_id === l.vendor_id) { A.toast("That is the same supplier. Pick another one."); return { error: "same" }; }
    const to = target.item_id ? (P().itemOf(target.item_id) || {}).vendor : target.vendor_id;
    const n = DB.insert("project_lines", { project_id: l.project_id, item_id: target.item_id || null, location_id: null, vendor_id: target.vendor_id || null,
      description: target.vendor_id ? (description || l.description || P().lineName(l)) : null, qty: l.qty, starts_at: l.starts_at, ends_at: l.ends_at, address: l.address, map_url: l.map_url, instructions: l.instructions,
      supplier_cost: to === P().lineVendor(l) ? l.supplier_cost : null, sell_price: l.sell_price, status: "draft", offered_at: null, responded_at: null, decline_reason: null, replaces_line: l.id, created_at: nowISO() });
    DB.update("project_lines", l.id, { status: "cancelled", cancel_reason: reason.trim().slice(0, 300), reassigned_to: n.id });
    DB.insert("job_events", { line_id: l.id, project_id: l.project_id, event: "reassigned", from_status: l.status, to_status: "cancelled", vendor_id: P().lineVendor(l), reason: reason.trim(), actor_staff: (DB.me() || {}).id || null, at: nowISO() });
    if (["offered", "accepted"].includes(l.status) && P().lineVendor(l)) DB.insert("notifications", { vendor_id: P().lineVendor(l), line_id: l.id, kind: "job_update", hours_before: null, body: `Job cancelled: ${P().lineName(l)} on ${P().fmtTime(l.starts_at)}. Reason: ${reason.trim()}`.slice(0, 500), created_at: nowISO(), read_at: null });
    return n.id;
  }, ["project_lines", "job_events", "notifications"]).then((id) => {
    if (id && !id.error && cost != null && DB.get("project_lines", id)) DB.update("project_lines", id, { supplier_cost: cost });
    return id;
  });
}
function reassignModal(l, redraw) {
  const its = MARKET.api.getItems().filter((i) => i.status === "live" && i.id !== l.item_id).sort((a, b) => a.title.localeCompare(b.title));
  const vs = MARKET.api.getVendors().filter((v) => v.id !== P().lineVendor(l));
  const ok = (vid) => !(window.VERIFICATION && VERIFICATION.ineligible(vid));
  const { md, close } = SOURCING.modal(`<header><h2>Reassign: ${esc(P().lineName(l))}</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <form class="mb form" id="raF" novalidate style="max-width:none;gap:12px">
      <p class="muted small" style="margin:0">The job with ${esc(vendorName(P().lineVendor(l)) || "the current supplier")} is cancelled and kept on record with its messages and history. A new draft with the same dates is added for the new supplier; offer it from the project.</p>
      <div class="field"><label for="raK">Replace with</label><select id="raK" name="kind"><option value="item">Another listing</option><option value="custom">A custom service from another supplier</option></select></div>
      <div class="field" data-k="item"><label for="raI">Listing</label><select id="raI" name="item_id">${its.map((i) => `<option value="${i.id}">${esc(i.title)} — ${esc(vendorName(i.vendor))}${ok(i.vendor) ? "" : " (not bookable)"}</option>`).join("")}</select></div>
      <div class="field" data-k="custom" hidden><label for="raV">Supplier</label><select id="raV" name="vendor_id">${vs.map((v) => `<option value="${v.id}">${esc(v.company)}${ok(v.id) ? "" : " (not bookable)"}</option>`).join("")}</select></div>
      <div class="field" data-k="custom" hidden><label for="raD">What they provide</label><input id="raD" name="description" maxlength="500" value="${esc(l.description || P().lineName(l))}"></div>
      <div class="field"><label for="raC">Agreed cost with the new supplier (SAR) <span class="opt">(optional, needed before offering)</span></label><input id="raC" name="cost" type="number" min="0" step="1"></div>
      <div class="field"><label for="raR">Reason</label><input id="raR" name="reason" maxlength="300" required placeholder="e.g. Supplier absent on the day"><span class="err">Say why, at least 3 characters.</span></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="submit">Reassign</button></div>
    </form>`);
  const f = md.querySelector("#raF");
  const sync = () => f.querySelectorAll("[data-k]").forEach((x) => { x.hidden = x.dataset.k !== f.kind.value; });
  f.kind.addEventListener("change", sync);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const reason = String(f.reason.value || "").trim();
    f.reason.closest(".field").classList.toggle("invalid", reason.length < 3);
    if (reason.length < 3) return;
    const target = f.kind.value === "item" ? { item_id: f.item_id.value } : { vendor_id: f.vendor_id.value };
    if (!target.item_id && !target.vendor_id) return A.toast("Pick the replacement first");
    const cost = f.cost.value === "" ? null : Math.max(0, +f.cost.value);
    const id = await reassign(l.id, target, reason, f.kind.value === "custom" ? String(f.description.value || "").trim() : null, cost);
    if (!id || id.error) return;
    close(); A.toast("Reassigned — offer the new job when ready", 4000);
    A.go(`#/ops/projects/${l.project_id}?line=${id}`);
    redraw && redraw();
  });
}

/* ---------- Job files ---------- */
const filesOf = (lineId) => DB.all("job_files", (f) => f.line_id === lineId).sort((a, b) => a.title.localeCompare(b.title) || b.version - a.version);
const grouped = (lineId) => { const m = new Map(); filesOf(lineId).forEach((f) => { const k = f.title.toLowerCase(); if (!m.has(k)) m.set(k, []); m.get(k).push(f); }); return [...m.values()]; };

function submitFile(l, title, path, note, asStaff) {
  return DB.call("submit_job_file", { p_line: l.id, p_title: title, p_path: path, p_note: note || null }, () => {
    const vers = filesOf(l.id).filter((f) => f.title.toLowerCase() === title.toLowerCase());
    const last = vers[0];
    if (!["accepted", "completed"].includes(l.status)) { A.toast("Files can be added once the job is accepted."); return { error: "status" }; }
    if (last && last.status === "approved") { A.toast("The final version was approved. Ask One Click if it needs to change."); return { error: "final" }; }
    if (last && last.status === "submitted") DB.update("job_files", last.id, { status: "superseded" });
    return DB.insert("job_files", { line_id: l.id, title: last ? last.title : title, version: (last ? last.version : 0) + 1, path, note: note || null, status: "submitted",
      uploaded_by_vendor: asStaff ? null : P().lineVendor(l), uploaded_by_staff: asStaff ? (DB.me() || {}).id || null : null, created_at: nowISO(), reviewed_by: null, reviewed_at: null, review_note: null }).id;
  }, ["job_files"]);
}
function reviewFile(id, approve, note) {
  note = String(note || "").trim();
  if (!approve && note.length < 3) { A.toast("Say what needs to change; the supplier sees this note."); return Promise.resolve({ error: "note" }); }
  return DB.call("review_job_file", { p_id: id, p_approve: approve, p_note: note || null }, () => {
    const f = DB.get("job_files", id);
    if (!f || f.status !== "submitted") { A.toast("This version has already been reviewed."); return { error: "done" }; }
    DB.update("job_files", id, { status: approve ? "approved" : "changes_requested", reviewed_by: (DB.me() || {}).id || null, reviewed_at: nowISO(), review_note: note || null });
    const l = DB.get("project_lines", f.line_id); const v = l && P().lineVendor(l);
    if (v) DB.insert("notifications", { vendor_id: v, line_id: f.line_id, kind: "job_update", hours_before: null, created_at: nowISO(), read_at: null,
      body: (approve ? `Final version approved: ${f.title} (version ${f.version}).` : `Revision requested on ${f.title} (version ${f.version}): ${note}`).slice(0, 500) });
    return true;
  }, ["job_files", "notifications"]);
}
function filesHTML(l, forSupplier) {
  const gs = grouped(l.id);
  return gs.map((vers) => `<div class="job-file"><b>${esc(vers[0].title)}</b>${vers.map((f, i) => `<div class="small" style="margin-top:4px">${EVIDENCE.media(f.path, `Version ${f.version}`, "ev-link")} <span class="tag ${FILE[f.status][1]}">${FILE[f.status][0]}</span> <span class="muted">${stamp(f.created_at)}</span>${f.note ? ` · ${esc(f.note)}` : ""}${f.review_note ? `<div>${f.status === "approved" ? "Approved" : "One Click"}: ${esc(f.review_note)}${f.reviewed_by && !forSupplier ? " · " + esc(staffName(f.reviewed_by)) : ""}</div>` : ""}
      ${!forSupplier && i === 0 && f.status === "submitted" ? `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><input data-fnote="${f.id}" maxlength="1000" placeholder="What needs to change (for a revision)" style="flex:1;min-width:160px"><button class="btn btn-sm" type="button" data-frev="${f.id}">Ask for revision</button><button class="btn btn-sm btn-ink" type="button" data-fok="${f.id}">Approve as final</button></div>` : ""}</div>`).join("")}</div>`).join("") || `<p class="muted small">No files yet.</p>`;
}
const uploadForm = (id, btn) => `<form class="job-file-form" id="${id}"><input name="title" maxlength="120" placeholder="What it is, e.g. Set drawing" required><input type="file" name="file" accept="application/pdf,image/*" required><input name="note" maxlength="500" placeholder="Note (optional)"><button class="${btn}" type="submit">Upload</button></form>`;
function wireUpload(form, l, asStaff, redraw) {
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); e.stopPropagation();
    const title = String(form.title.value || "").trim(); const file = form.file.files[0];
    if (title.length < 2) return A.toast("Say what the file is");
    if (!file) return A.toast("Choose the file");
    let path;
    try { path = await EVIDENCE.upload(file, l.id, "deliverables"); } catch (err) { return A.toast(`Upload failed: ${err.message || err}`, 5000); }
    const r = await submitFile(l, title, path, String(form.note.value || "").trim(), asStaff);
    if (r && r.error) return;
    A.toast("Uploaded — One Click will review it"); redraw();
  });
}

/* ---------- Declines and supplier messages → Ops alerts (demo; the database does this live) ---------- */
function demoAlerts() {
  if (DB.mode !== "demo") return;
  const al = DB.all("ops_alerts");
  const open = (lineId, kind) => al.some((a) => a.line_id === lineId && a.kind === kind && !a.handled_at);
  const latest = (lineId, kind) => al.filter((a) => a.line_id === lineId && a.kind === kind).map((a) => a.created_at).sort().pop() || "";
  DB.all("project_lines", (l) => l.status === "declined").forEach((l) => {
    if (open(l.id, "declined") || latest(l.id, "declined") >= (l.responded_at || "")) return;
    const p = DB.get("projects", l.project_id) || {};
    DB.insert("ops_alerts", { line_id: l.id, kind: "declined", staff_id: p.owner || null, body: `Declined: ${P().lineName(l)}${l.decline_reason ? " — " + l.decline_reason : ""}. Offer it again or reassign it.`.slice(0, 500), created_at: nowISO(), handled_at: null, handled_by: null });
  });
  const last = new Map();
  DB.all("job_messages", (m) => m.sender === "supplier").forEach((m) => { const x = last.get(m.line_id); if (!x || m.created_at > x.created_at) last.set(m.line_id, m); });
  last.forEach((m, lineId) => {
    if (open(lineId, "message") || latest(lineId, "message") >= m.created_at) return;
    const l = DB.get("project_lines", lineId); if (!l) return;
    const p = DB.get("projects", l.project_id) || {};
    DB.insert("ops_alerts", { line_id: lineId, kind: "message", staff_id: p.owner || null, body: `Message from ${vendorName(P().lineVendor(l)) || "the supplier"}: ${m.body}`.slice(0, 500), created_at: nowISO(), handled_at: null, handled_by: null });
  });
}

/* ---------- Panels ---------- */
const linePanel = {
  render: (l) => {
    const files = ["accepted", "completed"].includes(l.status) || filesOf(l.id).length;
    const link = l.reassigned_to ? DB.get("project_lines", l.reassigned_to) : null, prev = l.replaces_line ? DB.get("project_lines", l.replaces_line) : null;
    return `${l.status === "cancelled" && l.cancel_reason ? `<div class="banner" style="margin:10px 0">Cancelled: ${esc(l.cancel_reason)}${link ? ` · <a href="#/ops/projects/${l.project_id}?line=${link.id}">Open the replacement</a>` : ""}</div>` : ""}
      ${prev ? `<div class="banner" style="margin:10px 0">Replaces the job with ${esc(vendorName(P().lineVendor(prev)) || "another supplier")} · <a href="#/ops/projects/${l.project_id}?line=${prev.id}">Open the original</a></div>` : ""}
      ${files ? `<div class="prj-sub" id="jobFilesOps"><h3>Files</h3>${filesHTML(l, false)}${["accepted", "completed"].includes(l.status) ? uploadForm("jobFileOpsF", "btn btn-sm") : ""}</div>` : ""}
      ${l.status !== "draft" || l.replaces_line ? `<div class="prj-sub" id="jobHistOps"><h3>History</h3>${historyHTML(l, false)}</div>` : ""}`;
  },
  wire: (main, l, redraw) => { wireUpload(main.querySelector("#jobFileOpsF"), l, true, redraw); EVIDENCE.hydrate(main); },
  click: (b, open, redraw) => {
    if (b.dataset.reassign) { const l = DB.get("project_lines", b.dataset.reassign); if (l) reassignModal(l, redraw); return; }
    if (b.dataset.fok || b.dataset.frev) {
      const id = b.dataset.fok || b.dataset.frev; const note = (document.querySelector(`[data-fnote="${id}"]`) || {}).value;
      reviewFile(id, !!b.dataset.fok, note).then((r) => { if (r && r.error) return; A.toast(b.dataset.fok ? "Approved as the final version" : "Revision requested — the supplier has been told"); redraw(); });
    }
  }
};
const jobPanel = {
  render: (l) => {
    const files = ["accepted", "completed"].includes(l.status) || filesOf(l.id).length;
    return `${l.status === "cancelled" ? `<section class="pt-card" id="jobCancelled"><div class="pt-card-h"><div><h2>This job was cancelled</h2><span>${l.reassigned_to ? "One Click moved it to another supplier" : "One Click cancelled it"}</span></div></div>${l.cancel_reason ? `<p class="small">Reason: ${esc(l.cancel_reason)}</p>` : ""}<p class="muted small">Your messages and history for this job stay here.</p></section>` : ""}
      ${files ? `<section class="pt-card" id="jobFiles"><div class="pt-card-h"><div><h2>Files for One Click</h2><span>Each upload is kept as a new version</span></div></div>${filesHTML(l, true)}${["accepted", "completed"].includes(l.status) ? uploadForm("jobFileF", "pt-btn pt-btn-acc") : ""}</section>` : ""}
      <section class="pt-card" id="jobHist"><div class="pt-card-h"><div><h2>History</h2><span>Every change to this job</span></div></div>${historyHTML(l, true)}</section>`;
  },
  wire: (main, l, v, redraw) => {
    wireUpload(main.querySelector("#jobFileF"), l, false, redraw);
    const mf = main.querySelector("#msgJobF"); if (mf) mf.addEventListener("submit", () => setTimeout(demoAlerts, 0));
    EVIDENCE.hydrate(main);
  }
};

function init(api) {
  A = api;
  P().linePanels.push(linePanel);
  P().jobPanels.push(jobPanel);
  P().prefetch.push((lineIds) => Promise.all([DB.fetch("job_events", "line_id", lineIds), DB.fetch("job_files", "line_id", lineIds)]));
  DB.onChange(demoAlerts);
}
return { init, reassign, reviewFile, submitFile, history, demoAlerts };
})();
