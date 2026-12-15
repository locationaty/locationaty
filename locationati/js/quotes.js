/* Quote versions and the client's approval (QA checklist OC-303).
   Every quote sent to a client is saved as a numbered version with its services, prices, total
   and expiry date. The client's approval is recorded against one version: who approved, how,
   when, and which staff member recorded it. A project is confirmed only by approving the latest
   version, before it expires, while it still matches the services and prices.
   Table: supabase/bookings.sql (project_quotes, send_quote, record_quote_approval). In demo mode
   this file applies the same rules itself. */

window.QUOTES = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 864e5;
const nowISO = () => new Date().toISOString();
const METHODS = { email: "Email", whatsapp: "WhatsApp", signed_pdf: "Signed PDF", in_person: "In person", phone: "Phone" };
const Q_STATUS = { sent: ["Sent", "amber"], approved: ["Approved", "green"], superseded: ["Replaced", ""], expired: ["Expired", "red"] };

DB.define("project_quotes", { seed: [] });

const versions = (pid) => DB.all("project_quotes", (q) => q.project_id === pid).sort((a, b) => b.version - a.version);
const latest = (pid) => versions(pid)[0] || null;
const isExpired = (q) => q.status === "expired" || (q.status === "sent" && Date.parse(q.valid_until) <= Date.now());
const statusOf = (q) => (isExpired(q) ? "expired" : q.status);

/* What the client would be quoted right now (same as public.quote_snapshot). */
function snapshot(pid) {
  const ls = DB.all("project_lines", (l) => l.project_id === pid && !["cancelled", "declined"].includes(l.status))
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || String(a.id).localeCompare(String(b.id)));
  const xs = PROJECTS.extras.flatMap((f) => f(pid)).filter((x) => ls.some((l) => l.id === x.line.id));
  const lines = ls.map((l) => ({ line_id: l.id, name: PROJECTS.lineName(l), qty: l.qty, starts_at: l.starts_at, ends_at: l.ends_at, sell_price: l.sell_price == null ? null : +l.sell_price }));
  const extras = xs.map((x) => ({ line_id: x.line.id, name: x.label, sell_price: +x.sell || 0 }));
  const total = lines.reduce((a, l) => a + (l.sell_price || 0), 0) + extras.reduce((a, x) => a + x.sell_price, 0);
  return { lines, extras, unpriced: lines.filter((l) => l.sell_price == null).length, total };
}
/* Compare a saved version with now, ignoring names and how the database spells times. */
const fp = (s) => JSON.stringify({
  l: (s.lines || []).map((l) => [l.line_id, +l.qty, Date.parse(l.starts_at), Date.parse(l.ends_at), l.sell_price == null ? null : +l.sell_price]),
  x: (s.extras || []).map((x) => [x.line_id, +x.sell_price]).sort(),
  t: +s.total
});
const matches = (q) => !!q && fp({ ...q.lines, total: q.total }) === fp(snapshot(q.project_id));

/* ---------- Send a version (public.send_quote) ---------- */
function send(pid, days) {
  return DB.call("send_quote", { p_project: pid, p_valid_days: days }, () => {
    const p = DB.get("projects", pid);
    if (!p || !["draft", "quoted", "confirmed"].includes(p.status)) return fail(`A ${p ? p.status : "missing"} project can't be quoted.`);
    if (!(days >= 1 && days <= 90)) return fail("A quote is valid for 1 to 90 days.");
    const s = snapshot(pid);
    if (!s.lines.length) return fail("Add at least one service first.");
    if (s.unpriced) return fail("Give every service a client price before sending the quote.");
    expireDemo(pid);
    const last = latest(pid);
    if (last && last.status === "sent" && matches(last)) { if (p.status === "draft") DB.update("projects", pid, { status: "quoted" }); return last.id; }
    versions(pid).filter((q) => q.status === "sent").forEach((q) => DB.update("project_quotes", q.id, { status: "superseded" }));
    const q = DB.insert("project_quotes", { project_id: pid, version: (last ? last.version : 0) + 1, currency: "SAR", total: s.total, lines: { lines: s.lines, extras: s.extras },
      valid_until: new Date(Date.now() + days * DAY).toISOString(), status: "sent", sent_by: (DB.me() || {}).id || null, sent_at: nowISO(),
      approved_by_name: null, approval_method: null, approval_note: null, approved_at: null, recorded_by: null });
    if (p.status === "draft") DB.update("projects", pid, { status: "quoted" });
    return q.id;
  }, ["project_quotes", "projects"]);
}
function fail(msg) { A.toast(msg, 5000); return { error: msg }; }
function expireDemo(pid) { versions(pid).filter((q) => q.status === "sent" && isExpired(q)).forEach((q) => DB.update("project_quotes", q.id, { status: "expired" })); }

/* ---------- Record the client's approval (public.record_quote_approval) ---------- */
function approve(qid, who, method, note) {
  return DB.call("record_quote_approval", { p_quote: qid, p_approver: who, p_method: method, p_note: note }, () => {
    const q = DB.get("project_quotes", qid);
    if (!q) return fail("Quote not found.");
    if (q.status === "approved") return true;
    const last = latest(q.project_id);
    if (last.id !== q.id || q.status === "superseded") return fail(`Version ${q.version} has been replaced. Record the approval on the latest version.`);
    if (isExpired(q)) { expireDemo(q.project_id); return fail(`Version ${q.version} expired on ${A.fmtDate(q.valid_until.slice(0, 10))}. Send a new version.`); }
    if (!matches(q)) return fail(`The services or prices changed after version ${q.version} was sent. Send a new version first.`);
    if (!String(who || "").trim()) return fail("Say who approved the quote.");
    if (!METHODS[method]) return fail("Say how the client approved it.");
    DB.update("project_quotes", qid, { status: "approved", approved_by_name: who.trim(), approval_method: method, approval_note: String(note || "").trim() || null, approved_at: nowISO(), recorded_by: (DB.me() || {}).id || null });
    const p = DB.get("projects", q.project_id);
    if (p.status === "quoted") DB.update("projects", p.id, { status: "confirmed" });
    return true;
  }, ["project_quotes", "projects"]);
}

/* ---------- Screens ---------- */
function openSend(p, redraw) {
  const last = latest(p.id);
  const { md, close } = SOURCING.modal(`<header><h2>${last ? `Send version ${last.version + (last.status === "sent" && matches(last) ? 0 : 1)}` : "Send the quote"}</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <form class="mb form" id="sqF" novalidate style="max-width:none;gap:14px">
      <p class="muted" style="margin:0">The quote is saved as it is now: every service, price and the total of ${A.fmtSAR(snapshot(p.id).total)}. Send it to the client, then record their approval here.</p>
      <div class="field"><label for="sqD">Valid for (days)</label><input id="sqD" name="days" type="number" min="1" max="90" value="14" required><span class="err">1 to 90 days.</span></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="submit">Save and mark as sent</button></div>
    </form>`);
  const f = md.querySelector("#sqF");
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const days = +f.days.value; const bad = !(days >= 1 && days <= 90);
    f.days.closest(".field").classList.toggle("invalid", bad); if (bad) return;
    const btn = f.querySelector('[type="submit"]'); if (btn.disabled) return; btn.disabled = true;   // one press, one version
    const r = await send(p.id, days);
    if (r && r.error) { btn.disabled = false; return; }
    close(); A.toast(`Quote version ${(latest(p.id) || {}).version || ""} saved — send it to the client`); redraw();
  });
}
function openApprove(p, redraw) {
  const q = latest(p.id);
  if (!q || q.status !== "sent") return A.toast("Send the quote first, then record the client's approval");
  if (isExpired(q)) { expireDemo(p.id); A.toast(`Version ${q.version} expired. Send a new version.`, 5000); return redraw(); }
  if (!matches(q)) return A.toast(`The services or prices changed after version ${q.version} was sent. Send a new version first.`, 5000);
  const { md, close } = SOURCING.modal(`<header><h2>Client approved version ${q.version}</h2><button class="btn btn-sm" type="button" data-close>Close</button></header>
    <form class="mb form" id="qaF" novalidate style="max-width:none;gap:14px">
      <p class="muted" style="margin:0">Total ${A.fmtSAR(q.total)} · valid until ${A.fmtDate(q.valid_until.slice(0, 10))}. This is kept as the approval record.</p>
      <div class="row2"><div class="field"><label for="qaN">Who approved it</label><input id="qaN" name="who" required maxlength="120" value="${esc(p.client_name)}"><span class="err">Required.</span></div>
        <div class="field"><label for="qaM">How</label><select id="qaM" name="method" required><option value="">Choose…</option>${Object.entries(METHODS).map(([k, lb]) => `<option value="${k}">${lb}</option>`).join("")}</select><span class="err">Required.</span></div></div>
      <div class="field"><label for="qaX">Note <span class="opt">(optional, e.g. the email's date and time)</span></label><input id="qaX" name="note" maxlength="500"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-sm" type="button" data-close>Cancel</button><button class="btn btn-sm btn-ink" type="submit">Record approval</button></div>
    </form>`);
  const f = md.querySelector("#qaF");
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const bad = [["who", !f.who.value.trim()], ["method", !f.method.value]];
    bad.forEach(([k, b]) => f[k].closest(".field").classList.toggle("invalid", b));
    if (bad.some(([, b]) => b)) return;
    const btn = f.querySelector('[type="submit"]'); if (btn.disabled) return; btn.disabled = true;
    const r = await approve(q.id, f.who.value, f.method.value, f.note.value);
    if (r && r.error) { btn.disabled = false; return; }
    close(); A.toast(p.status === "quoted" ? "Approval recorded — the project is confirmed. Now offer each supplier their job" : "Approval recorded"); redraw();
  });
}

/* A banner when the services no longer match the version the client has. */
function banner(p) {
  const q = latest(p.id);
  if (!q || ["completed", "cancelled"].includes(p.status)) return "";
  if (isExpired(q) && p.status === "quoted") return `<div class="banner" data-quote-banner>Quote version ${q.version} expired on ${A.fmtDate(q.valid_until.slice(0, 10))}. Send a new version before the client approves.</div>`;
  if (!matches(q)) return `<div class="banner" data-quote-banner>The services or prices changed after version ${q.version} (${A.fmtSAR(q.total)}) was ${q.status === "approved" ? "approved" : "sent"}. Now ${A.fmtSAR(snapshot(p.id).total)}. Send ${q.status === "approved" ? "a revised quote" : "a new version"} so the client approves what they'll pay.</div>`;
  return "";
}
const needsResend = (p) => { const q = latest(p.id); return !!q && (!matches(q) || isExpired(q)); };
const canApprove = (p) => { const q = latest(p.id); return !!q && q.status === "sent" && !isExpired(q); };

function panel(p) {
  const vs = versions(p.id);
  if (!vs.length) return "";
  return `<section class="box" style="margin-top:16px" id="quoteVersions"><div class="box-h"><h2>Quote versions</h2><span class="muted small">Each version is kept as sent</span></div>
    <div style="overflow-x:auto"><table class="dtable"><thead><tr><th>Version</th><th>Sent</th><th>Valid until</th><th>Total</th><th>Status</th><th>Approval</th><th></th></tr></thead><tbody>
    ${vs.map((q) => { const st = statusOf(q); return `<tr><td class="mono">v${q.version}</td><td class="small">${PROJECTS.fmtTime(q.sent_at)}</td><td class="small">${A.fmtDate(q.valid_until.slice(0, 10))}</td><td class="mono">${A.fmtSAR(q.total)}</td>
      <td><span class="tag ${Q_STATUS[st][1]}">${Q_STATUS[st][0]}</span></td>
      <td class="small">${q.status === "approved" ? `${esc(q.approved_by_name)} · ${METHODS[q.approval_method] || esc(q.approval_method)} · ${PROJECTS.fmtTime(q.approved_at)}${q.recorded_by ? ` · recorded by ${esc((DB.get("staff", q.recorded_by) || {}).name || q.recorded_by)}` : ""}${q.approval_note ? `<div class="muted">${esc(q.approval_note)}</div>` : ""}` : "—"}</td>
      <td><a class="small" href="#/ops/projects/${p.id}?view=quote&v=${q.version}">View</a></td></tr>`; }).join("")}
    </tbody></table></div></section>`;
}

function init(api) { A = api; }
return { init, snapshot, versions, latest, matches, isExpired, statusOf, send, approve, openSend, openApprove, banner, panel, needsResend, canApprove, METHODS };
})();
