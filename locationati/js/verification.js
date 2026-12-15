/* Supplier verification (QA checklist OC-401). Suppliers upload their identity and licence documents
   as real files (live: the private "supplier-documents" bucket, one folder per supplier); each
   upload is kept as a numbered version that can't be changed or deleted. They submit their account
   for review; an admin approves it, asks for changes or rejects it with a note, and can revoke an
   approval later. Every decision is recorded with who, when and why, and sets the supplier's
   "verified" mark. Approval needs the category's required documents on file (an admin can record a
   document seen offline, with a note). Only active, verified, not suspended suppliers can be offered
   or accept a job (checked here and in the database).
   Supplier studio → Verification (#/portal/verification), Ops → Verification (#/ops/verification).
   Tables: supabase/section04.sql (supplier_documents, vendor_reviews, vendor_review_status). */

window.VERIFICATION = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const BUCKET = "supplier-documents";
const MAX = 10 * 1024 * 1024;
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

DB.define("supplier_documents", { own: true, order: "created_at", seed: [] });
DB.define("vendor_reviews", { own: true, order: "created_at", seed: [] });

const M = () => MARKET.api;
const STATUS = {
  not_submitted: ["Not submitted", ""], submitted: ["Waiting for review", "amber"], changes_requested: ["Changes requested", "amber"],
  approved: ["Verified", "green"], rejected: ["Not approved", "red"], revoked: ["Verification removed", "red"]
};
const DECIDE = { approved: "Approve", changes_requested: "Ask for changes", rejected: "Reject", revoked: "Revoke verification" };
const tag = (k) => `<span class="tag ${STATUS[k][1]}">${STATUS[k][0]}</span>`;
const stamp = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });

/* ---------- Lookups (same rules as supabase/section04.sql) ---------- */
const docList = (v) => (MARKET_ONBOARD[v.cat] || { docs: [] }).docs;
/* Required documents: vehicles need registration and insurance, every other category its first document. */
const requiredIdx = (cat) => (cat === "vehicles" ? [0, 1] : [0]);
const docsOf = (vid) => DB.all("supplier_documents", (d) => d.vendor_id === vid).sort((a, b) => a.doc_index - b.doc_index || b.version - a.version);
const reviewsOf = (vid) => DB.all("vendor_reviews", (r) => r.vendor_id === vid).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
function missing(v) {
  const have = new Set(docsOf(v.id).map((d) => d.doc_index));
  if (v.individual) return have.size ? [] : ["an ID document"];
  return requiredIdx(v.cat).filter((i) => !have.has(i)).map((i) => (docList(v)[i] || ["document " + (i + 1)])[0]);
}
function status(v) {
  const r = reviewsOf(v.id)[0];
  return r ? r.decision : v.verified ? "approved" : "not_submitted";
}
/* Why a supplier can't be offered a job ("offer") or accept one ("accept"), or "". */
function ineligible(vid) {
  const v = vid && M().vendorOf(vid); if (!v) return "";
  if ((v.status || "Active") !== "Active") return "This supplier is paused (not active), so they can't be booked.";
  if (!v.verified) return "This supplier isn't verified yet. Check their documents in Ops → Verification first.";
  return "";
}

/* ---------- Writes (live: database functions and the private bucket; demo: the same rules here) ---------- */
async function upload(v, idx, file) {
  if (!file) return { error: "Choose a file" };
  if (file.size > MAX) { A.toast("Documents can be up to 10 MB"); return { error: "too big" }; }
  if (file.type && !TYPES.includes(file.type)) { A.toast("Upload a PDF or a photo (JPEG, PNG or WebP)"); return { error: "type" }; }
  const label = (docList(v)[idx] || ["Document"])[0];
  let path = file.name;
  if (DB.mode === "live") {
    const ext = (file.name.match(/\.(pdf|jpe?g|png|webp)$/i) || [, file.type === "application/pdf" ? "pdf" : "jpg"])[1].toLowerCase();
    path = `${v.id}/doc${idx}-${Date.now()}-${Math.floor(Math.random() * 1e6)}.${ext}`;
    const { error } = await LIVE.client.storage.from(BUCKET).upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
    if (error) { A.toast(`Upload failed: ${error.message}`, 5000); return { error: error.message }; }
  }
  return record(v, idx, label, path, null);
}
/* An admin records a document seen offline (no file), with a note saying where it was seen. */
function record(v, idx, label, path, note) {
  const prev = docsOf(v.id).filter((d) => d.doc_index === idx);
  const row = { vendor_id: v.id, doc_index: idx, label, file_path: path || null, note: note || null };
  if (DB.mode === "live") {
    return LIVE.client.from("supplier_documents").insert(row).select().maybeSingle().then(({ error }) => {
      if (error) { A.toast(error.message, 5000); return { error: error.message }; }
      return DB.reload(["supplier_documents"]).then(() => true);
    });
  }
  DB.insert("supplier_documents", { ...row, version: (prev[0] ? prev[0].version : 0) + 1, recorded_by: path ? null : (DB.me() || {}).id || null, created_at: nowISO() });
  return Promise.resolve(true);
}
function submit(v, note) {
  return DB.call("submit_for_review", { p_note: note || null }, () => {
    DB.insert("vendor_reviews", { vendor_id: v.id, decision: "submitted", note: note || null, reviewed_by: null, created_at: nowISO() });
    return true;
  }, ["vendor_reviews"]);
}
function decide(v, decision, note) {
  note = String(note || "").trim();
  if (decision !== "approved" && note.length < 3) { A.toast("Add a note for the supplier saying why"); return Promise.resolve({ error: "note" }); }
  if (decision === "approved") { const m = missing(v); if (m.length) { A.toast(`Upload or record the required documents first (missing: ${m.join(", ")}).`, 5000); return Promise.resolve({ error: "docs" }); } }
  return DB.call("review_supplier", { p_vendor: v.id, p_decision: decision, p_note: note || null }, () => {
    DB.insert("vendor_reviews", { vendor_id: v.id, decision, note: note || null, reviewed_by: (DB.me() || {}).id || null, created_at: nowISO() });
    const vs = M().getVendors(); const x = vs.find((y) => y.id === v.id); x.verified = decision === "approved"; M().saveVendors(vs);
    DB.insert("notifications", { vendor_id: v.id, line_id: null, kind: "review", hours_before: null, created_at: nowISO(), read_at: null,
      body: decision === "approved" ? "Your account is verified. You can now be booked for jobs." : `${{ changes_requested: "One Click asks for changes before verifying your account", rejected: "Your account was not approved", revoked: "Your verification was removed" }[decision]}: ${note}` });
    return true;
  }, ["vendor_reviews", "supplier_documents"]).then(async (r) => {
    // The database set "verified"; read the suppliers again so every screen agrees.
    if (DB.mode === "live" && !(r && r.error) && LIVE.reload) await LIVE.reload();
    return r;
  });
}
/* A one-hour link to open a private document (live), or the file name (demo). */
async function openLink(path) {
  if (DB.mode !== "live") return null;
  const { data, error } = await LIVE.client.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) { A.toast(error.message, 5000); return null; }
  return data.signedUrl;
}

/* ---------- Shared: the document list ---------- */
function docsHTML(v, opts = {}) {
  const ds = docsOf(v.id); const req = new Set(requiredIdx(v.cat));
  return `<div class="ver-docs">${docList(v).map(([name, hint], i) => {
    const vers = ds.filter((d) => d.doc_index === i); const cur = vers[0];
    return `<div class="ver-doc ${cur ? "ok" : ""}"><div><b>${esc(name)}</b> <small class="${req.has(i) ? "req" : "muted"}">${req.has(i) ? "Required" : esc(hint)}</small>
      ${cur ? `<div class="small">${cur.file_path ? `<a href="#" data-open="${esc(cur.file_path)}">Version ${cur.version}</a>` : `Version ${cur.version}: seen offline`}${cur.note ? ` · ${esc(cur.note)}` : ""} · ${stamp(cur.created_at)}${vers.length > 1 ? ` · ${vers.length - 1} earlier version${vers.length > 2 ? "s" : ""} kept` : ""}</div>` : `<div class="small muted">Not uploaded</div>`}</div>
      <div class="ver-act">${opts.upload ? `<label class="${opts.btn || "btn btn-sm"}">${cur ? "Upload new version" : "Upload"}<input type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" data-up="${i}"></label>` : ""}
        ${opts.offline ? `<button class="btn btn-sm" type="button" data-offline="${i}">Seen offline</button>` : ""}</div></div>`;
  }).join("")}</div>`;
}
function historyHTML(v) {
  const rs = reviewsOf(v.id);
  return rs.length ? `<ul class="ver-hist">${rs.map((r) => `<li>${tag(r.decision)} <span class="small">${stamp(r.created_at)}${r.reviewed_by ? " · " + esc((DB.get("staff", r.reviewed_by) || {}).name || r.reviewed_by) : r.decision === "submitted" ? " · by the supplier" : ""}</span>${r.note ? `<div class="small">${esc(r.note)}</div>` : ""}</li>`).join("")}</ul>` : `<p class="muted small">No review yet.</p>`;
}
/* Opens a private document from a link in the list; returns true if the click was one. */
async function openClick(e) {
  const a = e.target.closest("[data-open]"); if (!a) return false;
  e.preventDefault();
  if (DB.mode !== "live") { A.toast(`Demo: ${a.dataset.open}`); return true; }
  const url = await openLink(a.dataset.open); if (url) window.open(url, "_blank", "noopener");
  return true;
}

/* ---------- Supplier studio → Verification ---------- */
function portalPage(main, v) {
  A.setTitle("Verification");
  const st = status(v), miss = missing(v);
  main.innerHTML = `<div class="pt-head"><div><h1>Verification</h1><p>One Click checks your documents once before your first booking. Files are private: only you and One Click's team can open them.</p></div><div>${tag(st)}</div></div>
    <section class="pt-card" style="margin-bottom:16px"><div class="pt-card-h"><div><h2>Documents</h2><span>${miss.length ? "Still needed: " + esc(miss.join(", ")) : "Required documents are uploaded"}</span></div></div>${docsHTML(v, { upload: true, btn: "pt-btn" })}</section>
    <section class="pt-card"><div class="pt-card-h"><div><h2>Review</h2><span>${st === "approved" ? "You can be booked for jobs" : st === "submitted" ? "One Click is checking your documents" : "Submit once your documents are uploaded"}</span></div></div>
      ${["not_submitted", "changes_requested", "rejected", "revoked"].includes(st) ? `<form class="msg-form" id="verSub"><textarea name="note" rows="2" maxlength="1000" placeholder="Anything One Click should know (optional)"></textarea><button class="pt-btn pt-btn-acc" type="submit" ${miss.length ? "disabled" : ""}>Submit for review</button></form>` : ""}
      ${historyHTML(v)}</section>`;
  const redraw = () => portalPage(main, M().me() || v);
  main.onclick = (e) => { openClick(e); };
  main.onchange = async (e) => {
    const inp = e.target.closest("[data-up]"); if (!inp || !inp.files[0]) return;
    const r = await upload(v, +inp.dataset.up, inp.files[0]);
    if (r && r.error) return;
    A.toast("Uploaded — kept as a new version"); redraw();
  };
  const f = main.querySelector("#verSub");
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const r = await submit(v, String(f.note.value || "").trim());
    if (r && r.error) return;
    A.toast("Submitted — One Click will review your documents"); redraw();
  });
}

/* ---------- Ops → Verification ---------- */
const ORDER = ["submitted", "changes_requested", "not_submitted", "revoked", "rejected", "approved"];
function opsPage(main, q) {
  A.setTitle("Verification — Ops");
  const vs = M().getVendors();
  const open = vs.find((v) => v.id === q.get("v"));
  if (open) return opsSupplier(main, open);
  const f = q.get("s") || "todo";
  const rows = vs.map((v) => ({ v, st: status(v), miss: missing(v) })).filter((r) => f === "all" || (f === "todo" ? r.st !== "approved" : r.st === f))
    .sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st) || a.v.company.localeCompare(b.v.company));
  const n = (k) => vs.filter((v) => status(v) === k).length;
  main.innerHTML = `<div class="ops-top"><div><h1>Verification</h1><div class="muted">Supplier documents and review decisions · only verified, active suppliers can be booked</div></div></div>
    <div class="stats">
      <a class="stat ${n("submitted") ? "warn" : ""}" href="#/ops/verification?s=submitted"><b>${n("submitted")}</b><span>Waiting for review</span></a>
      <a class="stat" href="#/ops/verification?s=changes_requested"><b>${n("changes_requested")}</b><span>Changes requested</span></a>
      <a class="stat" href="#/ops/verification?s=not_submitted"><b>${n("not_submitted")}</b><span>Not submitted</span></a>
      <a class="stat" href="#/ops/verification?s=approved"><b>${n("approved")}</b><span>Verified</span></a>
    </div>
    <div class="ops-filters">${[["todo", "To do"], ["all", "All"]].map(([k, lb]) => `<a class="btn btn-sm ${f === k ? "btn-ink" : ""}" href="#/ops/verification?s=${k}">${lb}</a>`).join(" ")}</div>
    <div class="box" style="overflow-x:auto;margin-top:12px"><table class="dtable"><thead><tr><th>Supplier</th><th>Category</th><th>Status</th><th>Required documents</th><th></th></tr></thead><tbody>
      ${rows.map(({ v, st, miss }) => `<tr><td><a href="#/ops/verification?v=${v.id}" style="font-weight:500">${esc(v.company)}</a><div class="muted small mono">${v.id}${(v.status || "Active") !== "Active" ? " · paused" : ""}</div></td><td>${esc((MARKET_CATS[v.cat] || {}).label || v.cat)}</td><td>${tag(st)}</td><td class="small">${miss.length ? "Missing: " + esc(miss.join(", ")) : "On file"}</td><td style="text-align:end"><a class="btn btn-sm" href="#/ops/verification?v=${v.id}">Review</a></td></tr>`).join("") || `<tr><td colspan="5" class="muted">Nothing here.</td></tr>`}
    </tbody></table></div>`;
}
function opsSupplier(main, v) {
  A.setTitle(`${v.company} — Verification`);
  const st = status(v), miss = missing(v);
  const can = DB.mode === "demo" || (LIVE.isAdmin ? LIVE.isAdmin() : true);
  main.innerHTML = `<div class="small muted"><a href="#/ops/verification">Verification</a> / <span class="mono">${v.id}</span></div>
    <div class="ops-top" style="margin-top:8px"><div><h1>${esc(v.company)}</h1><div class="muted">${esc((MARKET_CATS[v.cat] || {}).label || v.cat)} · ${esc(v.contact || "")}</div></div><div>${tag(st)}</div></div>
    <div class="ops-cols">
      <section class="box"><div class="box-h"><h2>Documents</h2><span class="muted small">${miss.length ? "Missing: " + esc(miss.join(", ")) : "Required documents on file"}</span></div><div style="padding:0 14px 14px">${docsHTML(v, { offline: true })}</div></section>
      <section class="box"><div class="box-h"><h2>Decision</h2><span class="muted small">The supplier sees your note</span></div>
        <form class="src-form" id="verDec" style="padding:0 14px 14px"><textarea name="note" rows="3" maxlength="1000" placeholder="Note for the supplier (needed to ask for changes, reject or revoke)" style="width:100%"></textarea>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${(st === "approved" ? ["revoked"] : ["approved", "changes_requested", "rejected"]).map((k) => `<button class="btn btn-sm ${k === "approved" ? "btn-ink" : ""}" type="button" data-dec="${k}" ${can ? "" : "disabled"}>${DECIDE[k]}</button>`).join("")}</div>
          ${can ? "" : `<p class="muted small">Only an admin can decide.</p>`}</form>
        <div style="padding:0 14px 14px"><h3 class="small">History</h3>${historyHTML(v)}</div></section>
    </div>`;
  const redraw = () => opsSupplier(main, M().vendorOf(v.id) || v);
  main.onchange = null;
  main.onclick = async (e) => {
    if (e.target.closest("[data-open]")) return openClick(e);
    const off = e.target.closest("[data-offline]");
    if (off) {
      const note = (main.querySelector("#verDec").note.value || "").trim();
      if (note.length < 3) return A.toast("Write in the note where you saw it, e.g. “Original seen at the office, 15 Dec”");
      const i = +off.dataset.offline; const r = await record(v, i, (docList(v)[i] || ["Document"])[0], null, note);
      if (r && r.error) return;
      A.toast("Recorded as seen offline"); return redraw();
    }
    const d = e.target.closest("[data-dec]"); if (!d) return;
    const r = await decide(v, d.dataset.dec, main.querySelector("#verDec").note.value);
    if (r && r.error) return;
    A.toast({ approved: "Supplier verified", changes_requested: "Changes requested — the supplier has been told", rejected: "Not approved — the supplier has been told", revoked: "Verification removed" }[d.dataset.dec]);
    redraw();
  };
}

function init(api) {
  A = api;
  A.opsTabs.push({ key: "verification", label: "Verification", count: () => (DB.isStaff() ? M().getVendors().filter((v) => status(v) === "submitted").length || null : null), render: (main, q, sub) => opsPage(main, q, sub) });
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>`;
  MARKET.hooks.portalTabs.push({ key: "verification", label: "Verification", icon, count: (v) => (["changes_requested", "revoked"].includes(status(v)) ? 1 : null), render: (main, v) => portalPage(main, v) });
  PROJECTS.offerChecks.push((l) => ineligible(PROJECTS.lineVendor(l)));
  PROJECTS.acceptChecks.push((l) => ineligible(PROJECTS.lineVendor(l)));
}
return { init, status, missing, ineligible, upload, record, submit, decide, docsOf, reviewsOf };
})();
