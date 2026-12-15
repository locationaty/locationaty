/* Client invoices, VAT, deposits, payments, refunds and credit notes (brief §09). From a confirmed
   project Ops issues a deposit invoice and later the final invoice (services and approved extras,
   less the deposit), records each payment, and gives money back with a credit note and a refund.
   An issued invoice never changes: it is voided with a reason (only before any payment) or
   reduced with a credit note. Net, VAT, total, paid and overdue are worked out, never stored.
   Printable invoice and client statement for the client. Ops → Finance lists what is owed.
   Tables: supabase/invoices.sql (issue_invoice() writes an invoice and its lines together). */

window.INVOICES = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const KIND = { deposit: "Deposit invoice", final: "Final invoice", credit_note: "Credit note" };
const METHOD = { bank_transfer: "Bank transfer", card: "Card", payment_link: "Payment link", cash: "Cash", other: "Other" };
const STATUS = { unpaid: ["Unpaid", "amber"], partly: ["Partly paid", "amber"], paid: ["Paid", "green"], overdue: ["Overdue", "red"], void: ["Void", ""], to_refund: ["To refund", "amber"], refunded: ["Refunded", "green"] };
const tag = (k) => `<span class="tag ${STATUS[k][1]}">${STATUS[k][0]}</span>`;
const sar = (n) => { const v = r2(n), s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); return A.fmtSAR(0).replace("0", (v < 0 ? "−" : "") + s); };

/* ---------- Demo rows ---------- */
const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
const dago = (d) => ago(d).slice(0, 10);
DB.define("finance_settings", { seed: [{ id: 1, company_name: "One Click", vat_number: "300000000000003", cr_number: "1010000000", address: "King Fahd Rd, Al Olaya, Riyadh", bank_details: "Demo Bank · IBAN SA00 0000 0000 0000 0000 0000", vat_rate: 15, deposit_pct: 50, due_days: 7 }] });
DB.define("invoices", { lazy: true, seed: () => [
  { id: "INV-1001", project_id: "PRJ-100", kind: "deposit", credit_for: null, vat_rate: 15, issued_on: dago(20), due_on: dago(13), note: null, voided_at: null, void_reason: null, created_by: "ST-abdullah", created_at: ago(20) },
  { id: "INV-1002", project_id: "PRJ-100", kind: "final", credit_for: null, vat_rate: 15, issued_on: dago(9), due_on: dago(2), note: null, voided_at: null, void_reason: null, created_by: "ST-abdullah", created_at: ago(9) },
  { id: "INV-1003", project_id: "PRJ-101", kind: "deposit", credit_for: null, vat_rate: 15, issued_on: dago(10), due_on: dago(3), note: "50% to secure the booking", voided_at: null, void_reason: null, created_by: "ST-noura", created_at: ago(10) },
  { id: "INV-1004", project_id: "PRJ-103", kind: "deposit", credit_for: null, vat_rate: 15, issued_on: dago(12), due_on: dago(5), note: null, voided_at: null, void_reason: null, created_by: "ST-noura", created_at: ago(12) }
] });
DB.define("invoice_lines", { lazy: true, seed: () => [
  { id: "IL-1", invoice_id: "INV-1001", description: "Deposit — 50% of quote PRJ-100", amount: 400, line_id: null, sort: 0 },
  { id: "IL-2", invoice_id: "INV-1002", description: "Toyota Hiace crew van (14 seats)", amount: 800, line_id: "PL-7", sort: 0 },
  { id: "IL-3", invoice_id: "INV-1002", description: "Less deposit INV-1001", amount: -400, line_id: null, sort: 1 },
  { id: "IL-4", invoice_id: "INV-1003", description: "Deposit — 50% of quote PRJ-101", amount: 11850, line_id: null, sort: 0 },
  { id: "IL-5", invoice_id: "INV-1004", description: "Deposit — 50% of quote PRJ-103", amount: 10475, line_id: null, sort: 0 }
] });
DB.define("payments", { lazy: true, seed: () => [
  { id: "PAY-1", invoice_id: "INV-1001", amount: 460, method: "bank_transfer", provider: null, reference: "TRX 88412", received_on: dago(18), note: null, recorded_by: "ST-abdullah", created_at: ago(18) },
  { id: "PAY-2", invoice_id: "INV-1002", amount: 460, method: "bank_transfer", provider: null, reference: "TRX 90127", received_on: dago(4), note: null, recorded_by: "ST-abdullah", created_at: ago(4) },
  { id: "PAY-3", invoice_id: "INV-1004", amount: 12046.25, method: "payment_link", provider: null, reference: "PL-7781", received_on: dago(11), note: null, recorded_by: "ST-noura", created_at: ago(11) }
] });

/* ---------- Worked-out amounts (same as invoice_total(), invoice_paid(), project_paid()) ---------- */
const settings = () => DB.get("finance_settings", 1) || { company_name: "One Click", vat_rate: 15, deposit_pct: 50, due_days: 7 };
const invoicesOf = (pid) => DB.all("invoices", (i) => i.project_id === pid).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const linesOf = (id) => DB.all("invoice_lines", (x) => x.invoice_id === id).sort((a, b) => a.sort - b.sort);
const paymentsOf = (id) => DB.all("payments", (x) => x.invoice_id === id).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const net = (inv) => r2(linesOf(inv.id).reduce((a, x) => a + +x.amount, 0));
const total = (inv) => r2(net(inv) * (1 + inv.vat_rate / 100));
const vat = (inv) => r2(total(inv) - net(inv));
const paid = (inv) => r2(paymentsOf(inv.id).reduce((a, x) => a + +x.amount, 0));
const balance = (inv) => r2(total(inv) - paid(inv));
function status(inv) {
  if (inv.voided_at) return "void";
  const t = total(inv), p = paid(inv);
  if (t < 0) return p <= t + 0.005 ? "refunded" : "to_refund";
  if (p >= t - 0.005) return "paid";
  if (inv.due_on < today()) return "overdue";
  return p > 0 ? "partly" : "unpaid";
}
function money(pid) {
  const xs = invoicesOf(pid).filter((i) => !i.voided_at);
  const invoiced = r2(xs.reduce((a, i) => a + total(i), 0)), got = r2(xs.reduce((a, i) => a + paid(i), 0));
  return { invoiced, paid: got, outstanding: r2(invoiced - got), clientPaid: invoiced > 0 && got >= invoiced - 0.005, overdue: xs.some((i) => status(i) === "overdue") };
}
/* The quote: live services + approved extras (net). */
const quoteNet = (pid) => PROJECTS.totals(pid).sell;

/* ---------- Load (live: on demand) ---------- */
async function loadProjects(pids, fresh) {
  if (DB.mode !== "live") return;
  await DB.fetch("invoices", "project_id", pids, { fresh });
  const ids = DB.all("invoices", (i) => pids.includes(i.project_id)).map((i) => i.id);
  await Promise.all([DB.fetch("invoice_lines", "invoice_id", ids, { fresh }), DB.fetch("payments", "invoice_id", ids, { fresh })]);
}
const loadAll = () => DB.need("invoices", "invoice_lines", "payments");

/* ---------- Writes ---------- */
async function issue(p, kind, lines, note, creditFor) {
  const r = await DB.call("issue_invoice", { p_project: p.id, p_kind: kind, p_lines: lines, p_due: null, p_note: note || null, p_credit_for: creditFor || null }, () => {
    if (kind !== "credit_note" && !["confirmed", "completed"].includes(p.status)) { A.toast("Invoice the client after they confirm the quote."); return { error: true }; }
    const s = settings();
    const id = "INV-" + (Math.max(1000, ...DB.all("invoices").map((i) => +String(i.id).split("-")[1] || 0)) + 1);
    DB.insert("invoices", { id, project_id: p.id, kind, credit_for: creditFor || null, vat_rate: s.vat_rate, issued_on: today(), due_on: kind === "credit_note" ? today() : addDays(today(), s.due_days), note: note || null, voided_at: null, void_reason: null, created_by: (DB.me() || {}).id || null, created_at: nowISO() });
    lines.forEach((x, i) => DB.insert("invoice_lines", { invoice_id: id, description: x.description, amount: r2(x.amount), line_id: x.line_id || null, sort: i }));
    return id;
  }, []);
  if (r && !r.error) await loadProjects([p.id], true);
  return r;
}
function depositLines(p) {
  const pct = settings().deposit_pct;
  return [{ description: `Deposit — ${pct}% of quote ${p.id}`, amount: r2(quoteNet(p.id) * pct / 100), line_id: null }];
}
function finalLines(p) {
  const ls = PROJECTS.linesOf(p.id).filter((l) => !["cancelled", "declined"].includes(l.status));
  const out = ls.filter((l) => l.sell_price != null).map((l) => ({ description: PROJECTS.lineName(l) + (l.qty > 1 ? ` ×${l.qty}` : ""), amount: +l.sell_price, line_id: l.id }));
  PROJECTS.extrasOf(p.id).forEach((x) => out.push({ description: `Extra: ${x.label}`, amount: +x.sell || 0, line_id: x.line.id }));
  invoicesOf(p.id).filter((i) => i.kind === "deposit" && !i.voided_at).forEach((i) => out.push({ description: `Less deposit ${i.id}`, amount: -net(i), line_id: null }));
  return out;
}
/* Same checks as public.guard_payment(). */
function cannotPay(inv, amount, method, reference) {
  if (inv.voided_at) return "This invoice is void.";
  const ref = String(reference || "").trim().toLowerCase();
  if (["card", "payment_link"].includes(method) && !ref) return "Add the provider's payment reference so this can be matched to their statement.";
  if (ref && paymentsOf(inv.id).some((x) => String(x.reference || "").trim().toLowerCase() === ref)) return `Payment ${String(reference).trim()} is already recorded on this invoice.`;
  const t = total(inv), p = paid(inv);
  if (t >= 0 && (p + amount > t + 0.005 || p + amount < -0.005)) return `That is more than the balance of this invoice (paid ${p} of ${t}).`;
  if (t < 0 && (p + amount < t - 0.005 || p + amount > 0.005)) return `A credit note is settled by refunding up to its total (${p} so far of ${t}).`;
  return "";
}

/* ---------- Ops: on a project ---------- */
const projectPanel = {
  render(p) {
    if (!["confirmed", "completed", "cancelled"].includes(p.status) && !invoicesOf(p.id).length) return "";
    const m = money(p.id), xs = invoicesOf(p.id);
    const live = xs.filter((i) => !i.voided_at);
    const canDeposit = ["confirmed", "completed"].includes(p.status) && !live.some((i) => i.kind === "deposit" || i.kind === "final");
    const canFinal = ["confirmed", "completed"].includes(p.status) && !live.some((i) => i.kind === "final");
    const q = quoteNet(p.id), vr = settings().vat_rate;
    return `<section class="box" id="invPrj" style="margin-top:16px"><div class="box-h"><h2>Invoices and payments</h2><span>${m.invoiced ? (m.clientPaid ? `<span class="tag green">Client has paid</span>` : m.overdue ? `<span class="tag red">Overdue</span>` : `<span class="tag amber">${sar(m.outstanding)} outstanding</span>`) : `<span class="tag">Not invoiced</span>`}</span></div>
      <div class="stats" style="grid-template-columns:repeat(4,1fr);padding:12px 14px 0;margin:0">
        <div class="stat"><b>${sar(q * (1 + vr / 100))}</b><span>Quote incl. ${vr}% VAT</span></div><div class="stat"><b>${sar(m.invoiced)}</b><span>Invoiced</span></div><div class="stat"><b>${sar(m.paid)}</b><span>Received (less refunds)</span></div><div class="stat ${m.outstanding > 0 ? "warn" : ""}"><b>${sar(m.outstanding)}</b><span>Outstanding</span></div></div>
      <div style="overflow-x:auto;padding:12px 14px 0"><table class="dtable"><thead><tr><th>Invoice</th><th>Issued</th><th>Due</th><th style="text-align:end">Total</th><th style="text-align:end">Paid</th><th>Status</th><th></th></tr></thead><tbody>
        ${xs.map((i) => `<tr><td><a href="#/ops/projects/${p.id}?view=invoice&inv=${i.id}" class="mono">${i.id}</a><div class="muted small">${KIND[i.kind]}${i.credit_for ? " for " + i.credit_for : ""}</div></td><td class="small">${A.fmtDate(i.issued_on)}</td><td class="small">${i.kind === "credit_note" ? "—" : A.fmtDate(i.due_on)}</td>
          <td class="mono" style="text-align:end">${sar(total(i))}</td><td class="mono" style="text-align:end">${sar(paid(i))}</td><td>${tag(status(i))}${i.voided_at ? `<div class="muted small">${esc(i.void_reason)}</div>` : ""}</td>
          <td style="white-space:nowrap;text-align:end">${i.voided_at ? "" : `${Math.abs(balance(i)) > 0.005 ? `<button class="btn btn-sm" type="button" data-pay="${i.id}">${total(i) < 0 ? "Record refund" : "Record payment"}</button>` : ""} ${i.kind !== "credit_note" ? `<button class="btn btn-sm" type="button" data-cn="${i.id}">Credit note</button>` : ""} ${paid(i) === 0 ? `<button class="btn btn-sm" type="button" data-void="${i.id}">Void</button>` : ""}`}</td></tr>`).join("") || `<tr><td colspan="7" class="muted">No invoices yet.</td></tr>`}
      </tbody></table></div>
      <div id="invForm"></div>
      <div style="padding:12px 14px 14px;display:flex;gap:8px;flex-wrap:wrap">
        ${canDeposit ? `<button class="btn btn-sm btn-ink" type="button" data-issue="deposit">Invoice the ${settings().deposit_pct}% deposit</button>` : ""}
        ${canFinal ? `<button class="btn btn-sm ${canDeposit ? "" : "btn-ink"}" type="button" data-issue="final">Invoice the balance</button>` : ""}
        <a class="btn btn-sm" href="#/ops/projects/${p.id}?view=statement">Client statement</a></div></section>`;
  },
  wire(main, p, redraw) {
    const box = main.querySelector("#invPrj"); if (!box) return;
    const slot = box.querySelector("#invForm");
    const form = (html, onSubmit) => {
      slot.innerHTML = `<form class="inv-form">${html}<div style="display:flex;gap:8px"><button class="btn btn-sm btn-ink" type="submit">Save</button><button class="btn btn-sm" type="button" data-cancel>Cancel</button></div></form>`;
      const f = slot.querySelector("form");
      f.querySelector("[data-cancel]").addEventListener("click", (e) => { e.stopPropagation(); slot.innerHTML = ""; });
      f.addEventListener("submit", (e) => { e.preventDefault(); e.stopPropagation(); onSubmit(f); });
      const first = f.querySelector("input,select"); if (first) first.focus();
    };
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b || !box.contains(b)) return;
      if (b.dataset.issue) {
        e.stopPropagation();
        const lines = b.dataset.issue === "deposit" ? depositLines(p) : finalLines(p);
        const n = r2(lines.reduce((a, x) => a + x.amount, 0));
        if (n <= 0) return A.toast("Nothing left to invoice");
        if (!A.armed(b, `Issue ${b.dataset.issue === "deposit" ? "deposit" : "final"} invoice: ${sar(n)} + VAT?`)) return;
        const r = await issue(p, b.dataset.issue, lines, null, null); if (r && r.error) return;
        A.toast(`Invoice ${typeof r === "string" ? r : ""} issued`); return redraw();
      }
      const inv = DB.get("invoices", b.dataset.pay || b.dataset.cn || b.dataset.void || "");
      if (!inv) return;
      e.stopPropagation();
      if (b.dataset.pay) {
        const refund = total(inv) < 0;
        form(`<div class="prj-grid"><label>${refund ? "Refund (SAR)" : "Amount received (SAR)"} <input name="amount" type="number" step="0.01" min="0.01" required value="${Math.abs(balance(inv))}"></label>
          <label>Method <select name="method">${Object.entries(METHOD).map(([k, lb]) => `<option value="${k}">${lb}</option>`).join("")}</select></label>
          <label>Date <input name="received_on" type="date" required value="${today()}"></label><label>Reference <input name="reference" maxlength="120" placeholder="Bank or provider reference"></label>
          <label>Provider <input name="provider" maxlength="60" placeholder="e.g. Moyasar (optional)"></label><label class="wide">Note <input name="note" maxlength="300"></label></div>`, (f) => {
          const amt = r2(f.amount.value) * (refund ? -1 : 1); if (!amt) return A.toast("Enter the amount");
          const why = cannotPay(inv, amt, f.method.value, f.reference.value); if (why) return A.toast(why, 5000);
          DB.insert("payments", { invoice_id: inv.id, amount: amt, method: f.method.value, provider: f.provider.value.trim() || null, reference: f.reference.value.trim() || null, received_on: f.received_on.value || today(), note: f.note.value.trim() || null, recorded_by: (DB.me() || {}).id || null, created_at: nowISO() });
          A.toast(refund ? "Refund recorded" : "Payment recorded"); redraw();
        });
      } else if (b.dataset.cn) {
        const left = r2(net(inv) + DB.all("invoices", (c) => c.credit_for === inv.id && !c.voided_at).reduce((a, c) => a + net(c), 0));
        form(`<p class="small" style="margin:0">Gives money back on ${inv.id} (up to ${sar(left)} before VAT is left on it). Then record the refund on the credit note.</p><div class="prj-grid"><label>Amount before VAT (SAR) <input name="amount" type="number" step="0.01" min="0.01" max="${left}" required></label>
          <label class="wide">Reason (printed on the credit note) <input name="reason" maxlength="300" required placeholder="e.g. Cancellation of day 2 — 50% refund under the booking terms"></label></div>`, async (f) => {
          const amt = r2(f.amount.value), reason = f.reason.value.trim();
          if (!amt || amt <= 0) return A.toast("Enter the amount"); if (amt > left + 0.005) return A.toast("That is more than is left on the invoice."); if (reason.length < 3) return A.toast("Give the reason");
          const r = await issue(p, "credit_note", [{ description: reason, amount: -amt, line_id: null }], null, inv.id); if (r && r.error) return;
          A.toast("Credit note issued — record the refund when it's sent"); redraw();
        });
      } else if (b.dataset.void) {
        form(`<div class="prj-grid"><label class="wide">Why is ${inv.id} void? <input name="reason" maxlength="300" required placeholder="e.g. Issued to the wrong company name"></label></div>`, (f) => {
          const reason = f.reason.value.trim(); if (reason.length < 3) return A.toast("Give the reason");
          if (DB.all("invoices", (c) => c.credit_for === inv.id && !c.voided_at).length) return A.toast("Void its credit notes first.");
          DB.update("invoices", inv.id, { voided_at: nowISO(), void_reason: reason }); A.toast(`${inv.id} is void`); redraw();
        });
      }
    });
  }
};

/* ---------- Printable invoice and client statement ---------- */
function letterhead(title, p, right) {
  const s = settings();
  return `<header><div style="text-align:start"><img src="img/brand/logo.svg" alt="" height="22" onerror="this.remove()"><div class="small" style="margin-top:8px">${esc(s.company_name)}${s.address ? `<br>${esc(s.address)}` : ""}${s.vat_number ? `<br>VAT no. ${esc(s.vat_number)}` : ""}${s.cr_number ? ` · CR ${esc(s.cr_number)}` : ""}</div></div><div><b>${title}</b>${right}</div></header>
    <p><b>${esc(p.client_name)}</b>${p.client_company ? `<br>${esc(p.client_company)}` : ""}</p>`;
}
function invoiceView(main, p, q) {
  const inv = DB.get("invoices", q.get("inv"));
  if (!inv || inv.project_id !== p.id) { main.innerHTML = `<p>Invoice not found. <a href="#/ops/projects/${p.id}">Back</a></p>`; return; }
  A.setTitle(`${inv.id} — ${p.title}`);
  const s = settings(), ps = paymentsOf(inv.id);
  main.innerHTML = `<div class="small muted no-print"><a href="#/ops/projects/${p.id}">← ${esc(p.title)}</a> · <button class="link" type="button" onclick="window.print()">Print or save as PDF</button></div>
    <article class="prj-quote">${inv.voided_at ? `<div class="banner">VOID — ${esc(inv.void_reason)}</div>` : ""}
      ${letterhead(inv.kind === "credit_note" ? "Tax credit note" : "Tax invoice", p, `<div class="mono">${inv.id}</div><div class="muted small">Issued ${A.fmtDate(inv.issued_on)}</div>${inv.kind === "credit_note" ? `<div class="muted small">For invoice ${inv.credit_for}</div>` : `<div class="muted small">Due ${A.fmtDate(inv.due_on)}</div>`}`)}
      <h1>${esc(p.title)}</h1><p class="muted small">Project ${p.id}${inv.note ? ` · ${esc(inv.note)}` : ""}</p>
      <table class="dtable"><thead><tr><th>Description</th><th style="text-align:end">Amount (SAR)</th></tr></thead><tbody>
        ${linesOf(inv.id).map((x) => `<tr><td style="white-space:normal">${esc(x.description)}</td><td class="mono" style="text-align:end">${sar(x.amount)}</td></tr>`).join("")}
      </tbody><tfoot><tr><th>Total before VAT</th><th class="mono" style="text-align:end">${sar(net(inv))}</th></tr><tr><th>VAT ${inv.vat_rate}%</th><th class="mono" style="text-align:end">${sar(vat(inv))}</th></tr><tr><th>Total</th><th class="mono" style="text-align:end">${sar(total(inv))}</th></tr>
        ${ps.length ? `<tr><th>${total(inv) < 0 ? "Refunded" : "Paid"}</th><th class="mono" style="text-align:end">${sar(paid(inv))}</th></tr><tr><th>Balance</th><th class="mono" style="text-align:end">${sar(balance(inv))}</th></tr>` : ""}</tfoot></table>
      ${inv.kind !== "credit_note" && s.bank_details ? `<p class="small">Pay by bank transfer to: ${esc(s.bank_details)}. Please quote ${inv.id}.</p>` : ""}
      <p class="muted small">Prices are set by One Click. Booking terms apply.</p></article>`;
}
function statementView(main, p) {
  A.setTitle(`Statement — ${p.title}`);
  const xs = invoicesOf(p.id).filter((i) => !i.voided_at), m = money(p.id);
  const rows = xs.flatMap((i) => [{ d: i.issued_on, t: `${KIND[i.kind]} ${i.id}`, amt: total(i) }, ...paymentsOf(i.id).map((x) => ({ d: x.received_on, t: `${x.amount < 0 ? "Refund" : "Payment"} — ${METHOD[x.method]}${x.reference ? " " + x.reference : ""} (${i.id})`, amt: -x.amount }))]).sort((a, b) => a.d.localeCompare(b.d));
  let run = 0;
  main.innerHTML = `<div class="small muted no-print"><a href="#/ops/projects/${p.id}">← ${esc(p.title)}</a> · <button class="link" type="button" onclick="window.print()">Print or save as PDF</button></div>
    <article class="prj-quote">${letterhead("Statement", p, `<div class="mono">${p.id}</div><div class="muted small">${A.fmtDate(today())}</div>`)}
      <h1>${esc(p.title)}</h1>
      <h3 style="margin:0 0 6px">Quote</h3><table class="dtable"><tbody>${PROJECTS.linesOf(p.id).filter((l) => !["cancelled", "declined"].includes(l.status)).map((l) => `<tr><td style="white-space:normal">${esc(PROJECTS.lineName(l))}</td><td class="mono" style="text-align:end">${sar(l.sell_price)}</td></tr>`).join("")}
        ${PROJECTS.extrasOf(p.id).map((x) => `<tr><td>Approved extra: ${esc(x.label)}</td><td class="mono" style="text-align:end">${sar(x.sell)}</td></tr>`).join("")}</tbody></table>
      <h3 style="margin:18px 0 6px">Invoices, payments and refunds</h3><table class="dtable"><thead><tr><th>Date</th><th>Item</th><th style="text-align:end">Amount</th><th style="text-align:end">Balance</th></tr></thead><tbody>
        ${rows.map((r) => { run = r2(run + r.amt); return `<tr><td class="small">${A.fmtDate(r.d)}</td><td style="white-space:normal">${esc(r.t)}</td><td class="mono" style="text-align:end">${sar(r.amt)}</td><td class="mono" style="text-align:end">${sar(run)}</td></tr>`; }).join("") || `<tr><td colspan="4" class="muted">Nothing invoiced yet.</td></tr>`}
      </tbody><tfoot><tr><th colspan="3">Balance due</th><th class="mono" style="text-align:end">${sar(m.outstanding)}</th></tr></tfoot></table>
      <p class="muted small">All amounts include VAT. Thank you for booking with One Click.</p></article>`;
}

/* ---------- Revenue, cost and margin report (same as finance_report() in supabase/finance_audit.sql) ----------
   Projects whose first job falls in the dates. Staff see it; only admins download it, and each
   download is written to the audit log by the database. */
const csvCell = (v) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
function demoReport(from, to) {
  const lineDay = (l) => new Date(Date.parse(l.starts_at) + 3 * 36e5).toISOString().slice(0, 10);
  return DB.all("projects", (p) => p.status !== "cancelled").map((p) => {
    const ls = DB.all("project_lines", (l) => l.project_id === p.id && l.status !== "cancelled");
    const first = ls.map(lineDay).sort()[0] || null;
    const xs = DB.all("invoices", (i) => i.project_id === p.id && !i.voided_at);
    const nets = r2(xs.reduce((a, i) => a + net(i), 0)), gross = r2(xs.reduce((a, i) => a + total(i), 0));
    const ps = xs.flatMap((i) => paymentsOf(i.id));
    const done = ls.filter((l) => ["accepted", "completed"].includes(l.status));
    const f = (l) => (window.PAYOUTS && PAYOUTS.facts ? PAYOUTS.facts(l) : { due: +l.supplier_cost || 0, paid: 0 });
    const cost = r2(done.reduce((a, l) => a + f(l).due, 0)), out = r2(done.reduce((a, l) => a + f(l).paid, 0));
    return { project_id: p.id, title: p.title, client: p.client_company || p.client_name, first_day: first, invoiced_net: nets, vat: r2(gross - nets), invoiced_total: gross,
      collected: r2(ps.filter((x) => x.amount > 0).reduce((a, x) => a + +x.amount, 0)), refunded: r2(-ps.filter((x) => x.amount < 0).reduce((a, x) => a + +x.amount, 0)),
      supplier_cost: cost, paid_to_suppliers: out, margin: r2(nets - cost), margin_pct: nets > 0 ? Math.round(1000 * (nets - cost) / nets) / 10 : null };
  }).filter((r) => r.first_day && r.first_day >= from && r.first_day <= to).sort((a, b) => a.first_day.localeCompare(b.first_day) || a.project_id.localeCompare(b.project_id));
}
async function report(from, to, exp) {
  if (DB.mode === "demo") return demoReport(from, to);
  const { data, error } = await LIVE.client.rpc("finance_report", { p_from: from, p_to: to, p_export: !!exp });
  if (error) { A.toast(error.message, 5000); return null; }
  return data || [];
}
const RCOLS = [["project_id", "Project"], ["title", "Title"], ["client", "Client"], ["first_day", "First day"], ["invoiced_net", "Invoiced (net)"], ["vat", "VAT"], ["collected", "Collected"], ["refunded", "Refunded"], ["supplier_cost", "Supplier cost"], ["paid_to_suppliers", "Paid to suppliers"], ["margin", "Margin"], ["margin_pct", "Margin %"]];
const reportSection = {
  from: null, to: null, rows: null,
  render() {
    const t = today(); this.from = this.from || t.slice(0, 8) + "01"; this.to = this.to || t;
    const rs = this.rows || [], sum = (k) => r2(rs.reduce((a, r) => a + (+r[k] || 0), 0));
    const admin = DB.mode === "demo" || (window.LIVE && LIVE.isAdmin());
    const totalNet = sum("invoiced_net"), totalMargin = sum("margin");
    return `<section class="box" id="finRep" style="margin-top:16px;overflow-x:auto"><div class="box-h"><h2>Revenue, cost and margin</h2><span class="muted small">Projects whose first job falls in the dates · before VAT</span></div>
      <form id="repF" style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;padding:10px 14px"><label class="small">From <input name="from" type="date" required value="${this.from}"></label><label class="small">To <input name="to" type="date" required value="${this.to}"></label><button class="btn btn-sm" type="submit">Show</button>${admin ? `<button class="btn btn-sm" type="button" id="repCsv">Download CSV</button>` : `<span class="muted small">Only admins can download this report.</span>`}</form>
      <table class="dtable"><thead><tr><th>Project</th><th>First day</th><th style="text-align:end">Invoiced</th><th style="text-align:end">Collected</th><th style="text-align:end">Supplier cost</th><th style="text-align:end">Margin</th></tr></thead><tbody>
      ${rs.map((r) => `<tr><td><a href="#/ops/projects/${esc(r.project_id)}">${esc(r.title)}</a><div class="muted small">${esc(r.client || "")}</div></td><td class="small">${r.first_day ? A.fmtDate(r.first_day) : ""}</td><td class="mono" style="text-align:end">${sar(r.invoiced_net)}</td><td class="mono" style="text-align:end">${sar(r2(r.collected - r.refunded))}</td><td class="mono" style="text-align:end">${sar(r.supplier_cost)}</td><td class="mono" style="text-align:end">${sar(r.margin)}${r.margin_pct != null ? ` <span class="muted small">${r.margin_pct}%</span>` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">${this.rows ? "No projects in these dates." : "Loading…"}</td></tr>`}
      </tbody>${rs.length ? `<tfoot><tr><th colspan="2">Total</th><th class="mono" style="text-align:end">${sar(totalNet)}</th><th class="mono" style="text-align:end">${sar(r2(sum("collected") - sum("refunded")))}</th><th class="mono" style="text-align:end">${sar(sum("supplier_cost"))}</th><th class="mono" style="text-align:end">${sar(totalMargin)}${totalNet > 0 ? ` <span class="muted small">${Math.round(1000 * totalMargin / totalNet) / 10}%</span>` : ""}</th></tr></tfoot>` : ""}</table></section>`;
  },
  wire(main, redraw) {
    const me = this, f = main.querySelector("#repF");
    if (!f) return;
    if (!me.rows) report(me.from, me.to).then((rs) => { me.rows = rs || []; if (main.isConnected) redraw(); });
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); if (f.to.value < f.from.value) return A.toast("Pick an end date after the start date.");
      me.from = f.from.value; me.to = f.to.value; const rs = await report(me.from, me.to); if (rs) { me.rows = rs; redraw(); }
    });
    const c = main.querySelector("#repCsv");
    if (c) c.addEventListener("click", async () => {
      const rs = await report(me.from, me.to, true); if (!rs) return;
      const body = [RCOLS.map((x) => x[1]), ...rs.map((r) => RCOLS.map(([k]) => r[k] ?? ""))].map((r) => r.map(csvCell).join(",")).join("\r\n");
      const blob = new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `finance-${me.from}-to-${me.to}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      A.toast(DB.mode === "demo" ? "Report downloaded" : "Report downloaded — the download is recorded in the audit log", 4000);
    });
  }
};

/* ---------- Scheduled jobs (job_health / run_job in supabase/job_runs.sql) ---------- */
const jobsSection = {
  health: null,
  load() {
    if (DB.mode === "demo" || !window.LIVE || !LIVE.client) return null;
    return LIVE.client.from("job_health").select("*").then(({ data, error }) => { jobsSection.health = error ? null : (data || []); });
  },
  banner() {
    const bad = (this.health || []).filter((j) => j.failing);
    return bad.length ? `<div class="banner" id="jobBanner">Reminders and field alerts are not being sent: ${esc(bad[0].last_error || "no successful run in the last 30 minutes")}. Check below and run them again.</div>` : "";
  },
  render() {
    if (DB.mode === "demo") return "";
    const h = this.health;
    const row = (j) => `<tr><td>Reminders and field alerts</td><td class="small">${j.last_success ? A.fmtDate(j.last_success.slice(0, 10)) + " " + new Date(j.last_success).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "—"}</td><td class="small">${j.failing ? `<span class="tag red">Failing${j.consecutive_failures ? ` · ${j.consecutive_failures} in a row` : ""}</span><div class="muted small">${esc(j.last_error || "")}</div>` : `<span class="tag green">OK</span>`}</td><td><button class="btn btn-sm" type="button" data-rerun="${esc(j.job)}">Run now</button></td></tr>`;
    return `<section class="box" style="margin-top:16px;overflow-x:auto"><div class="box-h"><h2>Scheduled jobs</h2><span class="muted small">Every 5 minutes with pg_cron, and when someone opens the site</span></div>
      <table class="dtable"><thead><tr><th>Job</th><th>Last success</th><th>Status</th><th></th></tr></thead><tbody>${h ? h.map(row).join("") || `<tr><td colspan="4" class="muted">No runs yet.</td></tr>` : `<tr><td colspan="4" class="muted">Run supabase/job_runs.sql to see job status.</td></tr>`}</tbody></table></section>`;
  },
  wire(main, redraw) {
    main.querySelectorAll("[data-rerun]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      const { data, error } = await LIVE.client.rpc("run_job", { p_job: b.dataset.rerun, p_trigger: "manual" });
      if (error) A.toast(error.message, 5000); else A.toast(data < 0 ? "The job failed again — the error is shown" : `Done — ${data} sent`, 4000);
      await jobsSection.load(); redraw();
    }));
  }
};

/* ---------- Ops → Finance ---------- */
const sections = [];   // other modules add { render(), wire(main, redraw) } (supplier settlements…)
function financePage(main, q) {
  A.setTitle("Finance — Ops");
  main.innerHTML = `<p class="muted">Loading…</p>`;
  Promise.all([loadAll(), jobsSection.load(), ...sections.map((s) => s.load && s.load())]).then(() => { if (main.isConnected) draw(); });
  const draw = () => {
    const xs = DB.all("invoices", (i) => !i.voided_at);
    const open = xs.filter((i) => ["unpaid", "partly", "overdue", "to_refund"].includes(status(i))).sort((a, b) => a.due_on.localeCompare(b.due_on));
    const owed = r2(open.filter((i) => total(i) > 0).reduce((a, i) => a + balance(i), 0));
    const overdue = open.filter((i) => status(i) === "overdue");
    const month = today().slice(0, 7);
    const ps = DB.all("payments").sort((a, b) => String(b.received_on).localeCompare(String(a.received_on)));
    const inMonth = r2(ps.filter((x) => String(x.received_on).startsWith(month)).reduce((a, x) => a + +x.amount, 0));
    const s = settings(), admin = DB.mode === "demo" || (window.LIVE && LIVE.isAdmin());
    main.innerHTML = `<div class="ops-top"><div><h1>Finance</h1><div class="muted">What clients owe, what suppliers are owed · amounts include VAT</div></div></div>${jobsSection.banner()}
      <div class="stats" style="grid-template-columns:repeat(4,1fr)"><div class="stat"><b>${sar(owed)}</b><span>Owed by clients</span></div><div class="stat ${overdue.length ? "warn" : ""}"><b>${overdue.length}</b><span>Overdue invoices</span></div><div class="stat"><b>${sar(inMonth)}</b><span>Received this month</span></div>${sections.map((x) => x.stat ? x.stat() : "").join("")}</div>
      <section class="box" style="overflow-x:auto"><div class="box-h"><h2>Unpaid invoices and refunds to send</h2><span class="muted small">${open.length}</span></div><table class="dtable"><thead><tr><th>Invoice</th><th>Project</th><th>Client</th><th>Due</th><th style="text-align:end">Balance</th><th>Status</th></tr></thead><tbody>
        ${open.map((i) => { const p = DB.get("projects", i.project_id) || {}; return `<tr><td><a class="mono" href="#/ops/projects/${i.project_id}?view=invoice&inv=${i.id}">${i.id}</a></td><td><a href="#/ops/projects/${i.project_id}">${esc(p.title || i.project_id)}</a></td><td>${esc(p.client_company || p.client_name || "")}</td><td class="small">${A.fmtDate(i.due_on)}</td><td class="mono" style="text-align:end">${sar(balance(i))}</td><td>${tag(status(i))}</td></tr>`; }).join("") || `<tr><td colspan="6" class="muted">Nothing outstanding.</td></tr>`}
      </tbody></table></section>
      ${sections.map((x) => x.render()).join("")}
      ${reportSection.render()}
      <section class="box" style="margin-top:16px;overflow-x:auto"><div class="box-h"><h2>Recent payments and refunds</h2></div><table class="dtable"><thead><tr><th>Date</th><th>Invoice</th><th>Method</th><th>Reference</th><th style="text-align:end">Amount</th></tr></thead><tbody>
        ${ps.slice(0, 30).map((x) => { const i = DB.get("invoices", x.invoice_id) || {}; return `<tr><td class="small">${A.fmtDate(x.received_on)}</td><td><a class="mono" href="#/ops/projects/${i.project_id}?view=invoice&inv=${x.invoice_id}">${x.invoice_id}</a></td><td class="small">${METHOD[x.method]}${x.provider ? " · " + esc(x.provider) : ""}</td><td class="small">${esc(x.reference || "")}</td><td class="mono" style="text-align:end">${sar(x.amount)}</td></tr>`; }).join("") || `<tr><td colspan="5" class="muted">None yet.</td></tr>`}
      </tbody></table></section>
      <form class="box" id="finSet" style="margin-top:16px"><div class="box-h"><h2>Invoice settings</h2><span class="muted small">${admin ? "Admins only" : "Ask an admin to change these"}</span></div>
        <div class="prj-grid" style="padding:12px 14px 0">
          <label>Company name <input name="company_name" maxlength="120" value="${esc(s.company_name || "")}"></label><label>VAT number <input name="vat_number" maxlength="20" value="${esc(s.vat_number || "")}"></label><label>CR number <input name="cr_number" maxlength="20" value="${esc(s.cr_number || "")}"></label>
          <label>VAT % <input name="vat_rate" type="number" min="0" max="100" step="0.01" value="${s.vat_rate}"></label><label>Deposit % <input name="deposit_pct" type="number" min="0" max="100" value="${s.deposit_pct}"></label><label>Days to pay <input name="due_days" type="number" min="0" max="120" value="${s.due_days}"></label>
          <label class="wide">Address <input name="address" maxlength="300" value="${esc(s.address || "")}"></label><label class="wide">Bank details printed on invoices <input name="bank_details" maxlength="500" value="${esc(s.bank_details || "")}"></label></div>
        <div style="padding:10px 14px 14px">${admin ? `<button class="btn btn-sm" type="submit">Save settings</button>` : ""} <span class="muted small">Changes apply to new invoices only. Every change is kept in the audit log.</span></div></form>
      ${jobsSection.render()}`;
    const f = main.querySelector("#finSet");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f).entries());
      DB.update("finance_settings", 1, { company_name: d.company_name.trim() || "One Click", vat_number: d.vat_number.trim() || null, cr_number: d.cr_number.trim() || null, address: d.address.trim() || null, bank_details: d.bank_details.trim() || null, vat_rate: +d.vat_rate || 0, deposit_pct: +d.deposit_pct || 0, due_days: +d.due_days || 0 });
      A.toast("Saved"); draw();
    });
    sections.forEach((x) => x.wire && x.wire(main, draw));
    reportSection.wire(main, draw); jobsSection.wire(main, draw);
  };
}

function init(api) {
  A = api;
  PROJECTS.prefetch.push((lineIds, pids) => loadProjects(pids));
  PROJECTS.projectPanels.push(projectPanel);
  PROJECTS.views.invoice = invoiceView;
  PROJECTS.views.statement = statementView;
  A.opsTabs.push({ key: "finance", label: "Finance", count: () => (DB.isStaff() && DB.mode === "demo" ? DB.all("invoices", (i) => !i.voided_at && status(i) === "overdue").length || null : null), render: financePage });
}
return { init, money, invoicesOf, status, total, paid, loadProjects, loadAll, sections, sar, STATUS, tag, cannotPay, demoReport, csvCell };
})();
