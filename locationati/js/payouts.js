/* Supplier settlement: payouts, handover holds, supplier invoices and statements (brief §09).
   What a supplier is owed for a job = agreed supplier cost + approved extras (worked out).
   Default: pay promptly once the client has paid and the job is done, with no monthly batch.
   Where the handover matters (a One Click location, set construction, cleaning/restoration, or a
   job Ops holds by hand) the payout waits until Ops accepts the handover and every open damage
   report or dispute on that job is resolved. An admin can still pay with a written reason.
   Money is sent outside this app (bank transfer or a licensed payout provider); a payout records
   that it was sent. Ops: a panel under each job and a section in Finance. Supplier studio →
   Earnings: what's owed, why it's waiting, invoices sent, a statement to print or download.
   Tables: supabase/payouts.sql (payout_block() is the same rule as block() below). */

window.PAYOUTS = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const sar = (n) => INVOICES.sar(n);
const METHOD = { bank_transfer: "Bank transfer", payout_provider: "Payout provider", cash: "Cash", other: "Other" };
const STATE = {
  ready: ["Ready to pay", "amber"], paid: ["Paid", "green"], not_done: ["Job not done yet", ""], client: ["Waiting for the client's payment", ""],
  handover: ["Held until handover is accepted", "amber"], dispute: ["Held: open damage or dispute", "red"], nothing: ["Nothing due", ""]
};
const tag = (k) => `<span class="tag ${STATE[k][1]}">${STATE[k][0]}</span>`;
const SUP_SAY = { ready: "Being paid now", client: "When the client has paid", not_done: "After the job", handover: "After One Click accepts the handover", dispute: "After the damage report is resolved", paid: "Paid", nothing: "Nothing due" };
const supTag = (k) => `<span class="tag ${STATE[k][1]}">${SUP_SAY[k]}</span>`;   // the supplier's wording
const HOLD_SUBTYPES = ["Set construction", "Cleaning & waste"];

/* ---------- Demo rows ---------- */
const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
DB.define("supplier_invoices", { own: true, lazy: true, seed: () => [
  { id: "SI-1", line_id: "PL-7", invoice_no: "DLV-2611-08", amount: 747.5, vat_amount: 97.5, file_path: null, submitted_at: ago(8) }
] });
DB.define("payouts", { own: true, lazy: true, seed: [] });
DB.define("supplier_earnings", { key: "line_id", own: "supplier_earnings", lazy: true, seed: [] });   // live suppliers only

/* ---------- Worked-out amounts and rules (same as supplier_due(), payout_block()) ---------- */
const approvedExtras = (id) => DB.all("addon_requests", (a) => a.line_id === id && a.status === "approved");
const due = (l) => r2((+l.supplier_cost || 0) + approvedExtras(l.id).reduce((s, a) => s + (+a.supplier_price || 0), 0));
const payoutsOf = (id) => DB.all("payouts", (x) => x.line_id === id).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const paid = (id) => r2(payoutsOf(id).reduce((s, x) => s + +x.amount, 0));
const invoiceOf = (id) => DB.all("supplier_invoices", (x) => x.line_id === id)[0] || null;
const autoHold = (l) => !!l.location_id || HOLD_SUBTYPES.includes((PROJECTS.itemOf(l.item_id) || {}).subtype);
const holds = (l) => (l.payout_hold == null ? autoHold(l) : !!l.payout_hold);
const openDispute = (id) => DB.all("damage_reports", (d) => d.line_id === id && ["open", "disputed"].includes(d.status)).length > 0;
/* The facts the state is worked out from. A live supplier reads them from the supplier_earnings view
   (they can't see client invoices); staff and the demo work them out here. */
function facts(l) {
  const r = DB.mode === "live" && !DB.isStaff() ? DB.get("supplier_earnings", l.id) : null;
  if (r) return { due: +r.due, paid: +r.paid, done: l.status === "completed", clientPaid: !!r.client_paid, holds: !!r.holds, accepted: !!r.handover_accepted_at, dispute: !!r.open_dispute };
  return { due: due(l), paid: paid(l.id), done: l.status === "completed", clientPaid: INVOICES.money(l.project_id).clientPaid, holds: holds(l), accepted: !!l.handover_accepted_at, dispute: openDispute(l.id) };
}
function state(l) {
  const f = facts(l);
  if (f.due <= 0) return "nothing";
  if (f.paid >= f.due - 0.005) return "paid";
  if (!f.done) return "not_done";
  if (!f.clientPaid) return "client";
  if (f.holds && !f.accepted) return "handover";
  if (f.dispute) return "dispute";
  return "ready";
}
/* Why a job can't be paid yet, or "" (same order as payout_block()). */
function block(l) {
  const f = facts(l);
  if (!f.done) return "The job isn't marked done yet.";
  if (!f.clientPaid) return "The client hasn't paid everything invoiced yet.";
  if (f.holds && !f.accepted) return "Held until Ops accepts the handover.";
  if (f.dispute) return "Held: a damage report or dispute on this job is still open.";
  if (f.paid >= f.due) return "Already paid in full.";
  return "";
}
const isAdmin = () => DB.mode === "demo" || (window.LIVE && LIVE.isAdmin());
const payable = (l) => !["cancelled", "declined", "draft"].includes(l.status) && !!(l.location_id || PROJECTS.lineVendor(l));   // location owners are paid too

/* ---------- Load (live: on demand) ---------- */
function loadLines(ids, fresh) {
  if (DB.mode !== "live") return Promise.resolve();
  const both = [DB.fetch("payouts", "line_id", ids, { fresh }), DB.fetch("supplier_invoices", "line_id", ids, { fresh })];
  return Promise.all(DB.isStaff() ? [...both, DB.fetch("damage_reports", "line_id", ids)] : [...both, DB.need("supplier_earnings")]);
}
const loadAll = () => DB.need("payouts", "supplier_invoices", "damage_reports", "addon_requests");

/* ---------- Writes ---------- */
async function recordPayout(l, d) {
  const why = block(l), f = facts(l);
  if (why === "Already paid in full.") return A.toast(why);
  if (why && (!isAdmin() || String(d.override_reason || "").trim().length < 5)) return A.toast(`${why} An admin can pay anyway with a written reason.`, 5000);
  if (f.paid + d.amount > f.due + 0.005) return A.toast(`That is more than the supplier is owed for this job (${sar(f.due - f.paid)} left).`, 5000);
  const row = { line_id: l.id, amount: r2(d.amount), method: d.method, reference: d.reference || null, paid_on: d.paid_on || today(), override_reason: why ? String(d.override_reason).trim() : null, recorded_by: (DB.me() || {}).id || null, created_at: nowISO() };
  const r = await DB.insert("payouts", row);
  if (r && r.error) return;
  if (DB.mode === "demo") {
    const v = PROJECTS.lineVendor(l);
    if (v) DB.insert("notifications", { vendor_id: v, line_id: l.id, kind: "payout", hours_before: null, body: `Payment sent: ${sar(row.amount)}${row.reference ? ` (ref ${row.reference})` : ""}. See Earnings for your statement.`, created_at: nowISO(), read_at: null });
  }
  return true;
}

/* ---------- Ops: under a job ---------- */
const linePanel = {
  render(l) {
    if (!payable(l)) return "";
    const st = state(l), f = facts(l), ps = payoutsOf(l.id), si = invoiceOf(l.id);
    const auto = autoHold(l), hold = l.payout_hold == null ? "" : l.payout_hold ? "1" : "0";
    const why = block(l);
    return `<div class="prj-sub" id="poOps"><h3>Supplier payment ${tag(st)}</h3>
      <div class="po-grid"><div><span class="muted small">Owed</span><b class="mono">${sar(f.due)}</b></div><div><span class="muted small">Paid</span><b class="mono">${sar(f.paid)}</b></div><div><span class="muted small">Left</span><b class="mono">${sar(f.due - f.paid)}</b></div>
        <div><span class="muted small">Their invoice</span>${si ? `<b class="small">${esc(si.invoice_no)} · ${sar(si.amount)}</b>${si.file_path ? EVIDENCE.media(si.file_path, "Open invoice", "small") : ""}` : `<span class="small muted">Not sent yet</span>`}</div></div>
      <div class="po-row"><label class="small">Payment rule <select id="poHold"><option value="" ${hold === "" ? "selected" : ""}>Default (${auto ? "hold until handover" : "pay once done and paid"})</option><option value="1" ${hold === "1" ? "selected" : ""}>Hold until handover accepted</option><option value="0" ${hold === "0" ? "selected" : ""}>Pay once done and client paid</option></select></label>
        ${holds(l) ? (l.handover_accepted_at ? `<span class="small">Handover accepted ${PROJECTS.fmtTime(l.handover_accepted_at)}${l.handover_accepted_by ? ` by ${esc((DB.get("staff", l.handover_accepted_by) || {}).name || "")}` : ""} <button class="link small" type="button" id="poUnaccept">Undo</button></span>`
          : `<button class="btn btn-sm" type="button" id="poAccept" ${l.status === "completed" ? "" : "disabled title=\"Mark the job done first\""}>Accept handover</button>`) : ""}</div>
      ${ps.length ? `<table class="dtable" style="margin-top:8px"><tbody>${ps.map((x) => `<tr><td class="small">${A.fmtDate(x.paid_on)}</td><td class="small">${METHOD[x.method]}${x.reference ? ` · ${esc(x.reference)}` : ""}${x.override_reason ? `<div class="muted small">Paid early: ${esc(x.override_reason)}</div>` : ""}</td><td class="mono" style="text-align:end">${sar(x.amount)}</td></tr>`).join("")}</tbody></table>` : ""}
      ${st === "paid" || st === "nothing" ? "" : `${why && st !== "ready" ? `<p class="small muted" style="margin:8px 0 0">${esc(why)}</p>` : ""}
        <form class="po-form" id="poPay"><input name="amount" type="number" step="0.01" min="0.01" max="${r2(f.due - f.paid)}" value="${r2(f.due - f.paid)}" required aria-label="Amount (SAR)">
          <select name="method">${Object.entries(METHOD).map(([k, lb]) => `<option value="${k}">${lb}</option>`).join("")}</select>
          <input name="reference" maxlength="120" placeholder="Transfer reference"><input name="paid_on" type="date" value="${today()}" aria-label="Sent on">
          ${why ? (isAdmin() ? `<input name="override_reason" maxlength="300" required placeholder="Admin: why pay before the rules allow (required)" class="wide">` : "") : ""}
          <button class="btn btn-sm ${why ? "" : "btn-ink"}" type="submit" ${why && !isAdmin() ? "disabled" : ""}>Record payment sent</button></form>`}</div>`;
  },
  wire(main, l, redraw) {
    EVIDENCE.hydrate(main);
    const box = main.querySelector("#poOps"); if (!box) return;
    box.querySelector("#poHold").addEventListener("change", (e) => { const v = e.target.value; DB.update("project_lines", l.id, { payout_hold: v === "" ? null : v === "1" }); A.toast("Payment rule saved"); redraw(); });
    const acc = box.querySelector("#poAccept");
    if (acc) acc.addEventListener("click", () => { if (!A.armed(acc, "Accept the handover — the supplier can be paid?")) return; DB.update("project_lines", l.id, { handover_accepted_at: nowISO(), handover_accepted_by: (DB.me() || {}).id || null }); A.toast("Handover accepted"); redraw(); });
    const un = box.querySelector("#poUnaccept");
    if (un) un.addEventListener("click", () => { DB.update("project_lines", l.id, { handover_accepted_at: null, handover_accepted_by: null }); redraw(); });
    const f = box.querySelector("#poPay");
    if (f) f.addEventListener("submit", async (e) => {
      e.preventDefault(); e.stopPropagation();
      const btn = f.querySelector("[type=submit]"); if (!A.armed(btn, `Record ${sar(+f.amount.value)} sent?`)) return;
      const ok = await recordPayout(l, { amount: +f.amount.value, method: f.method.value, reference: f.reference.value.trim(), paid_on: f.paid_on.value, override_reason: f.override_reason ? f.override_reason.value : null });
      if (ok) { A.toast("Payment recorded — the supplier has been told"); await loadLines([l.id], true); redraw(); }
    });
  }
};

/* ---------- Ops → Finance: supplier settlements ---------- */
const lines = () => DB.all("project_lines", (l) => payable(l) && ["accepted", "completed"].includes(l.status));
const vendorName = (l) => { const v = PROJECTS.lineVendor(l) && MARKET.api.vendorOf(PROJECTS.lineVendor(l)); return v ? v.company : l.location_id ? "Location owner" : ""; };
const section = {
  load: loadAll,
  stat() {
    const ready = lines().filter((l) => state(l) === "ready");
    return `<div class="stat ${ready.length ? "warn" : ""}"><b>${sar(ready.reduce((s, l) => s + facts(l).due - facts(l).paid, 0))}</b><span>Ready to pay suppliers (${ready.length})</span></div>`;
  },
  render() {
    const rank = { ready: 0, dispute: 1, handover: 2, client: 3, not_done: 4 };
    const xs = lines().map((l) => ({ l, st: state(l), f: facts(l) })).filter((x) => x.st in rank).sort((a, b) => rank[a.st] - rank[b.st] || a.l.ends_at.localeCompare(b.l.ends_at));
    const sent = DB.all("payouts").sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 20);
    return `<section class="box" style="margin-top:16px;overflow-x:auto"><div class="box-h"><h2>Supplier settlements</h2><span class="muted small">${xs.filter((x) => x.st === "ready").length} ready · ${xs.filter((x) => ["handover", "dispute"].includes(x.st)).length} held</span></div><table class="dtable"><thead><tr><th>Job</th><th>Supplier</th><th>Ended</th><th>Invoice</th><th style="text-align:end">Left to pay</th><th>Status</th></tr></thead><tbody>
      ${xs.map(({ l, st, f }) => { const si = invoiceOf(l.id); return `<tr><td><a href="#/ops/projects/${l.project_id}?line=${l.id}">${esc(PROJECTS.lineName(l))}</a><div class="muted small">${esc(PROJECTS.projectTitle(l))}</div></td><td>${esc(vendorName(l))}</td><td class="small">${A.fmtDate(l.ends_at.slice(0, 10))}</td><td class="small">${si ? esc(si.invoice_no) : `<span class="muted">—</span>`}</td><td class="mono" style="text-align:end">${sar(f.due - f.paid)}</td><td>${tag(st)}</td></tr>`; }).join("") || `<tr><td colspan="6" class="muted">Nothing owed to suppliers.</td></tr>`}
    </tbody></table>
    ${sent.length ? `<div class="box-h" style="border-top:1px solid var(--line)"><h2>Recent payouts</h2></div><table class="dtable"><tbody>${sent.map((x) => { const l = DB.get("project_lines", x.line_id) || { id: x.line_id }; return `<tr><td class="small">${A.fmtDate(x.paid_on)}</td><td>${l.project_id ? esc(PROJECTS.lineName(l)) : esc(x.line_id)}<div class="muted small">${l.project_id ? esc(vendorName(l)) : ""}</div></td><td class="small">${METHOD[x.method]}${x.reference ? ` · ${esc(x.reference)}` : ""}${x.override_reason ? ` · <span class="tag amber">Paid early</span>` : ""}</td><td class="mono" style="text-align:end">${sar(x.amount)}</td></tr>`; }).join("")}</tbody></table>` : ""}</section>`;
  }
};

/* ---------- Supplier studio → Earnings ---------- */
const myLines = (v) => PROJECTS.myJobs(v).filter((l) => ["accepted", "completed"].includes(l.status));
async function loadMine(v) {
  if (DB.mode !== "live") return;
  await loadLines(myLines(v).map((l) => l.id));
}
function statementRows(v) {
  return myLines(v).flatMap((l) => [{ d: l.ends_at.slice(0, 10), t: `Job: ${PROJECTS.lineName(l)} (${l.project_id})`, owed: facts(l).due, sent: 0 }, ...payoutsOf(l.id).map((x) => ({ d: x.paid_on, t: `Payment — ${METHOD[x.method]}${x.reference ? " " + x.reference : ""}`, owed: 0, sent: +x.amount }))])
    .sort((a, b) => a.d.localeCompare(b.d));
}
function downloadCSV(v) {
  // A cell starting with = + - @ would run as a formula in Excel; prefix it so it stays text.
  const q = (s) => { let t = String(s); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const rows = [["Date", "Item", "Owed (SAR)", "Paid (SAR)"], ...statementRows(v).map((r) => [r.d, r.t, r.owed || "", r.sent || ""])];
  const blob = new Blob(["﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `statement-${v.id}-${today()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function portalPage(main, v, q, sub) {
  A.setTitle("Earnings");
  if (DB.mode === "live") { main.innerHTML = `<p class="muted">Loading…</p>`; loadMine(v).then(() => { if (main.isConnected) draw(); }); } else draw();
  function draw() {
    if (sub === "statement") return statement(main, v);
    const js = myLines(v).map((l) => ({ l, st: state(l), f: facts(l) })).sort((a, b) => b.l.ends_at.localeCompare(a.l.ends_at));
    const owed = r2(js.filter((x) => x.st !== "paid").reduce((s, x) => s + x.f.due - x.f.paid, 0));
    const got = r2(js.reduce((s, x) => s + x.f.paid, 0));
    main.innerHTML = `<div class="pt-head"><div><h1>Earnings</h1><p>One Click pays you once the client has paid and your job is done. Location, set construction and cleaning jobs are paid after One Click accepts the handover.</p></div>
      <div style="display:flex;gap:8px"><a class="pt-btn" href="#/portal/earnings/statement">Statement</a><button class="pt-btn" type="button" id="poCsv">Download CSV</button></div></div>
      <div class="po-sum"><div class="pt-card"><span>Still to come</span><b class="mono">${sar(owed)}</b></div><div class="pt-card"><span>Paid to you</span><b class="mono">${sar(got)}</b></div><div class="pt-card"><span>Being paid now</span><b class="mono">${sar(js.filter((x) => x.st === "ready").reduce((s, x) => s + x.f.due - x.f.paid, 0))}</b></div></div>
      <section class="pt-card" style="margin-top:16px"><div class="pt-card-h"><div><h2>Your jobs</h2><span>${js.length}</span></div></div><div class="pt-table-wrap"><table class="pt-table"><thead><tr><th>Job</th><th>Ended</th><th style="text-align:end">Owed</th><th style="text-align:end">Paid</th><th>When you're paid</th><th>Your invoice</th></tr></thead><tbody>
        ${js.map(({ l, st, f }) => { const si = invoiceOf(l.id); return `<tr><td><a href="#/portal/jobs/${l.id}">${esc(PROJECTS.lineName(l))}</a><div class="muted small">${esc(PROJECTS.projectTitle(l))}</div></td><td class="small">${A.fmtDate(l.ends_at.slice(0, 10))}</td><td class="mono" style="text-align:end">${sar(f.due)}</td><td class="mono" style="text-align:end">${sar(f.paid)}</td><td>${supTag(st)}</td>
          <td class="small">${si ? `${esc(si.invoice_no)} · ${sar(si.amount)}` : l.status === "completed" ? `<button class="link" type="button" data-inv="${l.id}">Send invoice</button>` : `<span class="muted">After the job</span>`}</td></tr>`; }).join("") || `<tr><td colspan="6" class="muted">No jobs yet.</td></tr>`}
      </tbody></table></div><div id="poInvSlot"></div></section>`;
    main.querySelector("#poCsv").addEventListener("click", () => downloadCSV(v));
    main.onclick = (e) => {
      const b = e.target.closest("[data-inv]"); if (!b) return;
      const l = DB.get("project_lines", b.dataset.inv);
      main.querySelector("#poInvSlot").innerHTML = invoiceForm(l);
      wireInvoiceForm(main, l, draw);
    };
  }
}
const invoiceForm = (l) => `<form class="po-form po-inv" id="poInv"><b class="wide">Invoice for ${esc(PROJECTS.lineName(l))} (${sar(facts(l).due)} + VAT if you're registered)</b>
  <input name="invoice_no" maxlength="60" required placeholder="Your invoice number"><input name="amount" type="number" step="0.01" min="0.01" required placeholder="Total incl. VAT (SAR)"><input name="vat_amount" type="number" step="0.01" min="0" placeholder="VAT (SAR, if any)">
  <label class="ev-pick"><input type="file" name="file" accept="application/pdf,image/*"><span>Attach PDF or photo</span></label>
  <button class="pt-btn pt-btn-acc" type="submit">Send invoice</button></form>`;
function wireInvoiceForm(main, l, redraw) {
  const f = main.querySelector("#poInv"); if (!f) return;
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Sending…";
    try {
      const file = f.file.files[0];
      const path = file ? await EVIDENCE.upload(file, l.id, "invoice") : null;
      const r = await DB.insert("supplier_invoices", { line_id: l.id, invoice_no: f.invoice_no.value.trim(), amount: r2(f.amount.value), vat_amount: f.vat_amount.value === "" ? null : r2(f.vat_amount.value), file_path: path, submitted_at: nowISO() });
      if (r && r.error) { btn.disabled = false; btn.textContent = "Send invoice"; return; }
      A.toast("Invoice sent to One Click"); redraw();
    } catch (err) { btn.disabled = false; btn.textContent = "Send invoice"; A.toast(`Couldn't send: ${LIVE.safeError(err)}`, 5000); }
  });
}
function statement(main, v) {
  A.setTitle("Statement");
  let run = 0;
  const rows = statementRows(v);
  main.innerHTML = `<div class="small no-print" style="margin-bottom:8px"><a href="#/portal/earnings">← Earnings</a> · <button class="link" type="button" onclick="window.print()">Print or save as PDF</button></div>
    <article class="prj-quote"><header><div style="text-align:start"><b>${esc(v.company)}</b><div class="small muted">Statement from One Click</div></div><div><b>Supplier statement</b><div class="muted small">${A.fmtDate(today())}</div></div></header>
      <table class="dtable"><thead><tr><th>Date</th><th>Item</th><th style="text-align:end">Owed</th><th style="text-align:end">Paid</th><th style="text-align:end">Balance</th></tr></thead><tbody>
      ${rows.map((r) => { run = r2(run + r.owed - r.sent); return `<tr><td class="small">${A.fmtDate(r.d)}</td><td style="white-space:normal">${esc(r.t)}</td><td class="mono" style="text-align:end">${r.owed ? sar(r.owed) : ""}</td><td class="mono" style="text-align:end">${r.sent ? sar(r.sent) : ""}</td><td class="mono" style="text-align:end">${sar(run)}</td></tr>`; }).join("") || `<tr><td colspan="5" class="muted">Nothing yet.</td></tr>`}
      </tbody><tfoot><tr><th colspan="4">Still owed to you</th><th class="mono" style="text-align:end">${sar(run)}</th></tr></tfoot></table>
      <p class="small muted">Amounts are before VAT. Jobs not yet done are included at the agreed amount.</p></article>`;
}

/* On a job in Supplier studio: when it's paid. */
const jobPanel = {
  render(l) {
    if (!["accepted", "completed"].includes(l.status)) return "";
    const st = state(l), f = facts(l), si = invoiceOf(l.id);
    return `<section class="pt-card"><div class="pt-card-h"><div><h2>Payment</h2><span>${supTag(st)}</span></div></div>
      <p class="small" style="margin:0">${sar(f.paid)} of ${sar(f.due)} paid.</p>
      ${si ? `<p class="small muted" style="margin:6px 0 0">Your invoice ${esc(si.invoice_no)} was received.</p>` : l.status === "completed" ? `<div id="poJobInv" style="margin-top:8px">${invoiceForm(l)}</div>` : ""}</section>`;
  },
  wire(main, l, v, redraw) { wireInvoiceForm(main, l, redraw); }
};

function init(api) {
  A = api;
  PROJECTS.prefetch.push((lineIds) => loadLines(lineIds));
  PROJECTS.linePanels.push(linePanel);
  PROJECTS.jobPanels.push(jobPanel);
  INVOICES.sections.push(section);
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/></svg>`;
  MARKET.hooks.portalTabs.push({ key: "earnings", label: "Earnings", icon, count: null, render: portalPage });
}
return { init, state, facts, block, due, paid, holds, STATE, tag, loadLines };
})();
