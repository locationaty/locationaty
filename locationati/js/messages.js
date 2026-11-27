/* Job messages (brief §07): one conversation per job between One Click and the supplier, so
   confirmations and changes are on record. Phone numbers, emails and messaging links are removed
   before a message is saved (the database does it too) and the message is marked so Ops can see it
   happened. Nothing can be edited or deleted. Shown on each job (Supplier studio) and each project
   line (Ops). Table: supabase/messages.sql. */

window.MESSAGES = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const HIDDEN = "[hidden by One Click]";

DB.define("job_messages", { own: true, order: "created_at", seed: () => [
  { id: "JM-1", line_id: "PL-1", sender: "one_click", staff_id: "ST-noura", body: "Hi Saad, the client asked for the caravan to be on site an hour before call time. Is that fine?", masked: false, created_at: new Date(Date.now() - 25 * 36e5).toISOString() },
  { id: "JM-2", line_id: "PL-1", sender: "supplier", staff_id: null, body: `Yes, no problem. If the driver gets lost he will call ${HIDDEN}.`, masked: true, created_at: new Date(Date.now() - 24.5 * 36e5).toISOString() }
] });

/* Same patterns as public.mask_contacts() in messages.sql — keep them in step. */
function maskContacts(t) {
  return String(t)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, HIDDEN)
    .replace(/(https?:\/\/)?(www\.)?(wa\.me|api\.whatsapp\.com|t\.me|instagram\.com|snapchat\.com|tiktok\.com)\/\S*/gi, HIDDEN)
    .replace(/\+?[0-9٠-٩](?:[ ().-]{0,2}[0-9٠-٩]){8,}/g, HIDDEN);
}

const thread = (lineId) => DB.all("job_messages", (m) => m.line_id === lineId).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const stamp = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });

function send(lineId, body, asStaff) {
  const clean = maskContacts(body);
  DB.insert("job_messages", { line_id: lineId, sender: asStaff ? "one_click" : "supplier", staff_id: asStaff ? (DB.me() || {}).id || null : null, body: clean, masked: clean !== body, created_at: nowISO() });
  if (asStaff && DB.mode === "demo") {   // the database trigger does this in live mode
    const l = DB.get("project_lines", lineId); const v = l && PROJECTS.lineVendor(l);
    if (v) DB.insert("notifications", { vendor_id: v, line_id: lineId, kind: "message", hours_before: null, body: `Message from One Click: ${clean}`.slice(0, 500), created_at: nowISO(), read_at: null });
  }
  return clean !== body;
}

function threadHTML(lineId, me) {
  const ms = thread(lineId);
  return `<div class="msg-list">${ms.map((m) => `<div class="msg ${m.sender === me ? "me" : ""}"><div class="msg-b">${esc(m.body).replace(/\n/g, "<br>")}</div><div class="msg-m">${m.sender === "one_click" ? `One Click${m.staff_id ? " · " + esc((DB.get("staff", m.staff_id) || {}).name || "") : ""}` : "Supplier"} · ${stamp(m.created_at)}${m.masked ? ` · <span title="Contact details were removed">contact details hidden</span>` : ""}</div></div>`).join("") || `<p class="muted small">No messages yet.</p>`}</div>`;
}
function wireForm(form, lineId, asStaff, redraw) {
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault(); e.stopPropagation();
    const body = String(form.body.value || "").trim(); if (!body) return;
    const masked = send(lineId, body, asStaff);
    A.toast(masked ? "Sent — phone numbers and emails were removed. Keep contact through One Click." : "Sent", masked ? 5000 : 2000);
    redraw();
  });
}

const jobPanel = {
  render: (l) => `<section class="pt-card" id="msgJob"><div class="pt-card-h"><div><h2>Messages with One Click</h2><span>Changes and questions about this job</span></div></div>
    ${threadHTML(l.id, "supplier")}
    <form class="msg-form" id="msgJobF"><textarea name="body" rows="2" maxlength="2000" placeholder="Write to One Click…" required></textarea><button class="pt-btn pt-btn-acc" type="submit">Send</button></form>
    <p class="muted small" style="margin:6px 0 0">Phone numbers and emails are hidden. All contact with clients goes through One Click.</p></section>`,
  wire: (main, l, v, redraw) => wireForm(main.querySelector("#msgJobF"), l.id, false, redraw)
};
const linePanel = {
  render: (l) => (PROJECTS.lineVendor(l) && l.status !== "draft" ? `<div class="prj-sub" id="msgOps"><h3>Messages with the supplier</h3>${threadHTML(l.id, "one_click")}
    <form class="msg-form" id="msgOpsF"><textarea name="body" rows="2" maxlength="2000" placeholder="Write to the supplier…" required></textarea><button class="btn btn-sm btn-ink" type="submit">Send</button></form></div>` : ""),
  wire: (main, l, redraw) => wireForm(main.querySelector("#msgOpsF"), l.id, true, redraw)
};

function init(api) {
  A = api;
  PROJECTS.jobPanels.push(jobPanel);
  PROJECTS.linePanels.push(linePanel);
}
return { init, maskContacts, thread };
})();
