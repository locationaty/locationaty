/* Owner outreach (brief §02, §04): admin-approved templates in Saudi Arabic and English,
   one message history per location, an approval queue, follow-ups and the negotiation queue.
   Messages are sent by a team member (WhatsApp, SMS or email opens with the text ready);
   nothing is mass-sent. Ops → Outreach (#/ops/outreach), plus an "Outreach" panel on
   every location record. Tables: supabase/outreach.sql. Owner photo guide: #/photo-guide. */

window.OUTREACH = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const day = (s) => String(s || "").slice(0, 10);
const addDays = (iso, n) => { const d = new Date(day(iso) + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const PURPOSE = { intro: "Introduction", follow_up: "Follow-up", photo_request: "Photo request", negotiation: "Negotiation", other: "Other" };
const CHANNEL = { whatsapp: "WhatsApp", sms: "SMS", email: "Email", call: "Phone call" };
const STATUS = { pending_approval: ["Waiting for approval", "amber"], approved: ["Ready to send", "teal"], sent: ["Sent", ""], replied: ["Replied", "green"], cancelled: ["Cancelled", "red"] };

DB.define("outreach_templates", { seed: () => demoDates(OUTREACH_SEED.outreach_templates) });
DB.define("outreach_messages", { seed: () => demoDates(OUTREACH_SEED.outreach_messages) });
DB.define("company_documents", { key: "code", seed: () => demoDates(OUTREACH_SEED.company_documents()) });

const isAdmin = () => DB.mode === "demo" || (window.LIVE && LIVE.isAdmin());
const doc = (code) => (DB.get("company_documents", code) || {}).url || "";
const staffName = (id) => (DB.get("staff", id) || {}).name || "";
const meName = () => (DB.me() && DB.me().id ? DB.me().name : "One Click");

/* Same as public.render_template() in outreach.sql — keep them in step. */
function render(tpl, contactId, locId) {
  const c = DB.get("contacts", contactId) || {}, l = DB.get("locations", locId) || {};
  return tpl.body.split("{name}").join(c.name || "").split("{location}").join(l.name || "").split("{staff}").join(meName())
    .split("{profile}").join(doc("company_profile")).split("{guide}").join(doc("photo_guide"));
}
const approvedTemplates = () => DB.all("outreach_templates", (t) => t.active && t.approved_at);

/* Follow-ups due: sent, no reply, nothing newer to that location, and the template's wait has passed. */
function followUpsDue() {
  const msgs = DB.all("outreach_messages");
  return msgs.filter((m) => {
    if (m.status !== "sent" || !m.template_id) return false;
    const t = DB.get("outreach_templates", m.template_id); if (!t || !t.follow_up_days) return false;
    const l = DB.get("locations", m.location_id); if (!l || ["declined", "inactive", "published"].includes(l.stage)) return false;
    if (msgs.some((x) => x.location_id === m.location_id && x.id !== m.id && x.status !== "cancelled" && String(x.created_at) > String(m.sent_at || m.created_at))) return false;
    return addDays(m.sent_at, t.follow_up_days) <= A.TODAY;
  });
}

/* A link that opens the team member's own WhatsApp / SMS / email with the text ready. */
function sendLink(m) {
  const c = DB.get("contacts", m.contact_id) || {};
  const phone = String(c.phone || "").replace(/[^\d]/g, "");
  if (m.channel === "whatsapp") return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(m.body)}` : "";
  if (m.channel === "sms") return phone ? `sms:+${phone}?&body=${encodeURIComponent(m.body)}` : "";
  if (m.channel === "email") { const t = DB.get("outreach_templates", m.template_id); return c.email ? `mailto:${c.email}?subject=${encodeURIComponent((t && t.subject) || "One Click")}&body=${encodeURIComponent(m.body)}` : ""; }
  return phone ? `tel:+${phone}` : "";
}

function queueMessage({ location_id, contact_id, template_id, channel, body, send_on }) {
  const tpl = template_id ? DB.get("outreach_templates", template_id) : null;
  const unchanged = tpl && tpl.approved_at && tpl.active && tpl.channel === channel && body === render(tpl, contact_id, location_id);
  const status = unchanged || isAdmin() ? "approved" : "pending_approval";
  return DB.insert("outreach_messages", { location_id, contact_id, template_id: template_id || null, channel, body, status, send_on: send_on || A.TODAY,
    created_by: (DB.me() || {}).id || null, approved_by: status === "approved" && isAdmin() && !unchanged ? (DB.me() || {}).id || null : null,
    sent_at: null, reply: null, replied_at: null, created_at: nowISO() });
}
function markSent(m) {
  DB.update("outreach_messages", m.id, { status: "sent", sent_at: nowISO() });
  const l = DB.get("locations", m.location_id);
  const c = DB.get("contacts", m.contact_id) || {};
  SOURCING.logEvent(l.id, "note", `${CHANNEL[m.channel]} sent to ${c.name}`);
  if (["discovered", "deduplicated", "reviewed"].includes(l.stage)) SOURCING.setStage(l, "contacted");
  const t = m.template_id && DB.get("outreach_templates", m.template_id);
  if (t && t.follow_up_days) DB.update("locations", l.id, { next_action: `Follow up with ${c.name} if no reply`, next_action_due: addDays(nowISO(), t.follow_up_days) });
}

/* ---------- Panel on the location record ---------- */
const panel = {
  render(l) {
    const msgs = DB.all("outreach_messages", (m) => m.location_id === l.id).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const links = DB.all("location_contacts", (c) => c.location_id === l.id);
    const tpls = approvedTemplates();
    const dm = links.find((c) => c.decision_maker) || links[0];
    return `<section class="box" id="outreach"><div class="box-h"><h2>Outreach</h2><a class="small" href="#/ops/outreach">Queue</a></div>
      ${msgs.map((m) => { const c = DB.get("contacts", m.contact_id) || {}; const [lb, cls] = STATUS[m.status]; return `<div class="oc-msg">
        <div class="oc-msg-h"><span class="tag ${cls}">${lb}</span><span class="small muted">${CHANNEL[m.channel]} → ${esc(c.name)} · ${A.fmtDate(day(m.sent_at || m.created_at))}${m.created_by ? " · " + esc(staffName(m.created_by)) : ""}</span></div>
        <p class="oc-body" dir="auto">${esc(m.body)}</p>
        ${m.reply ? `<p class="oc-reply" dir="auto"><b>Reply:</b> ${esc(m.reply)}</p>` : ""}
        ${m.status === "approved" ? `<div class="src-row">${sendLink(m) ? `<a class="btn btn-sm btn-ink" href="${esc(sendLink(m))}" target="_blank" rel="noopener" data-sent="${m.id}">Send via ${CHANNEL[m.channel]}</a>` : `<span class="small muted">No ${m.channel === "email" ? "email" : "phone number"} for this contact.</span>`}<button class="link small" type="button" data-cancel="${m.id}">Cancel</button></div>` : ""}
        ${m.status === "sent" ? `<form class="src-row" data-form="reply" data-msg="${m.id}"><input name="reply" placeholder="Paste their reply" aria-label="Their reply" required dir="auto"><button class="btn btn-sm" type="submit">Save reply</button></form>` : ""}
      </div>`; }).join("") || `<p class="muted small" style="padding:12px 14px;margin:0">No messages yet.</p>`}
      ${links.length ? `<form class="src-form" data-form="compose">
        <div class="src-row"><select name="contact_id" aria-label="To">${links.map((lc) => `<option value="${lc.contact_id}" ${dm && dm.id === lc.id ? "selected" : ""}>${esc((DB.get("contacts", lc.contact_id) || {}).name)}</option>`).join("")}</select>
          <select name="template_id" aria-label="Template"><option value="">Write my own (needs approval)</option>${tpls.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></div>
        <div class="src-row"><select name="channel" aria-label="Channel">${Object.entries(CHANNEL).map(([k, lb]) => `<option value="${k}">${lb}</option>`).join("")}</select><input type="date" name="send_on" value="${A.TODAY}" aria-label="Send on"></div>
        <textarea name="body" rows="4" dir="auto" aria-label="Message" placeholder="Pick a template or write the message"></textarea>
        <div class="src-row"><span class="small muted" data-approval>Edited text or your own message goes to an admin first.</span><button class="btn btn-sm btn-ink" type="submit">Add to queue</button></div>
      </form>` : `<p class="small muted" style="padding:0 14px 14px;margin:0">Add the owner or manager above to start outreach.</p>`}
    </section>`;
  },
  wire(main, l) {
    const f = A.$('[data-form="compose"]', main); if (!f) return;
    const fill = () => {
      const t = f.template_id.value && DB.get("outreach_templates", f.template_id.value);
      if (t) { f.body.value = render(t, f.contact_id.value, l.id); f.channel.value = t.channel; f.body.dir = t.lang === "ar" ? "rtl" : "ltr"; }
      note();
    };
    const note = () => {
      const t = f.template_id.value && DB.get("outreach_templates", f.template_id.value);
      const ok = t && f.body.value === render(t, f.contact_id.value, l.id) && f.channel.value === t.channel;
      A.$("[data-approval]", f).textContent = ok ? "Approved template — ready to send straight away." : isAdmin() ? "You're an admin: this is approved when you add it." : "Edited text or your own message goes to an admin first.";
    };
    f.template_id.addEventListener("change", fill); f.contact_id.addEventListener("change", () => f.template_id.value && fill());
    f.body.addEventListener("input", note); f.channel.addEventListener("change", note);
  },
  click(b, l, redraw) {
    if (b.dataset.cancel) { DB.update("outreach_messages", b.dataset.cancel, { status: "cancelled" }); A.toast("Message cancelled"); redraw(); }
  }
};
// Sending happens in the team member's own app; the link click marks it sent.
function onSentClick(e, redraw) {
  const a = e.target.closest("a[data-sent]"); if (!a) return;
  const m = DB.get("outreach_messages", a.dataset.sent);
  if (m && m.status === "approved") { markSent(m); A.toast("Marked as sent"); setTimeout(redraw, 50); }
}
function onSubmit(e, l, redraw) {
  const f = e.target.closest("form[data-form]"); if (!f) return false;
  if (f.dataset.form === "compose") {
    e.preventDefault(); e.stopImmediatePropagation();
    const d = Object.fromEntries(new FormData(f).entries());
    if (!d.body.trim()) { A.toast("Write the message first"); return true; }
    const m = queueMessage({ location_id: l.id, contact_id: d.contact_id, template_id: d.template_id, channel: d.channel, body: d.body, send_on: d.send_on });
    A.toast(m.status === "approved" ? "Ready to send" : "Sent to an admin for approval"); redraw(); return true;
  }
  if (f.dataset.form === "reply") {
    e.preventDefault(); e.stopImmediatePropagation();
    const reply = f.reply.value.trim(); if (!reply) return true;
    DB.update("outreach_messages", f.dataset.msg, { status: "replied", reply, replied_at: nowISO() });
    SOURCING.logEvent(l.id, "note", "Owner replied");
    DB.update("locations", l.id, { next_action: "Read the reply and move the stage", next_action_due: A.TODAY });
    A.toast("Reply saved"); redraw(); return true;
  }
  return false;
}

/* ---------- Ops → Outreach ---------- */
function page(main, q, sub) {
  if (!DB.isStaff()) { main.innerHTML = DB.staffGate("Outreach: messages to property owners"); return; }
  if (sub === "templates") return templatesPage(main, q);
  A.setTitle("Outreach");
  const msgs = DB.all("outreach_messages");
  const pending = msgs.filter((m) => m.status === "pending_approval");
  const ready = msgs.filter((m) => m.status === "approved").sort((a, b) => String(a.send_on).localeCompare(String(b.send_on)));
  const due = followUpsDue();
  const neg = DB.all("locations", (l) => l.stage === "negotiation" && !l.duplicate_of).sort((a, b) => String(a.next_action_due || "9").localeCompare(String(b.next_action_due || "9")));
  const replies = msgs.filter((m) => m.status === "replied" && (DB.get("locations", m.location_id) || {}).next_action === "Read the reply and move the stage");
  const loc = (id) => DB.get("locations", id) || {};
  const who = (m) => (DB.get("contacts", m.contact_id) || {}).name;
  const row = (m, actions) => `<div class="qrow"><span class="pri ${m.status === "pending_approval" ? "med" : ""}"></span><div style="min-width:0"><div class="t"><a href="#/ops/sourcing/${m.location_id}" style="text-decoration:none">${esc(loc(m.location_id).name)}</a> <span class="mono muted">${m.location_id}</span></div>
    <div class="s">${CHANNEL[m.channel]} → ${esc(who(m))}${m.send_on ? " · send " + A.fmtDate(m.send_on) : ""}${m.created_by ? " · by " + esc(staffName(m.created_by)) : ""}</div><div class="oc-body small" dir="auto">${esc(m.body)}</div></div><div class="oc-act">${actions}</div></div>`;
  main.innerHTML = `
    <div class="ops-top"><div><h1>Outreach</h1><div class="muted">Owner messages go out one by one from here, only after approval</div>${A.opsGuide("outreach")}</div><a class="btn btn-sm" href="#/ops/outreach/templates">Templates &amp; company profile</a></div>
    <div class="stats"><a class="stat ${pending.length ? "warn" : ""}" href="#oc-pending"><b>${pending.length}</b><span>Waiting for approval</span></a><a class="stat" href="#oc-ready"><b>${ready.length}</b><span>Ready to send</span></a>
      <a class="stat ${due.length ? "warn" : ""}" href="#oc-due"><b>${due.length}</b><span>Follow-ups due</span></a><a class="stat" href="#oc-replies"><b>${replies.length}</b><span>New replies</span></a><a class="stat" href="#oc-neg"><b>${neg.length}</b><span>In negotiation</span></a></div>
    <div class="ops-cols">
      <div style="display:grid;gap:16px">
        <section class="box" id="oc-pending"><div class="box-h"><h2>Waiting for approval</h2><span class="muted small">${isAdmin() ? "Approve or send back" : "Only admins can approve"}</span></div>
          ${pending.map((m) => row(m, isAdmin() ? `<button class="btn btn-sm" type="button" data-back="${m.id}">Send back</button><button class="btn btn-sm btn-ink" type="button" data-ok="${m.id}">Approve</button>` : `<span class="tag amber">Pending</span>`)).join("") || `<div class="qrow"><span></span><div class="s">Nothing waiting.</div></div>`}</section>
        <section class="box" id="oc-ready"><div class="box-h"><h2>Ready to send</h2><span class="muted small">Opens your WhatsApp, SMS or email with the text ready</span></div>
          ${ready.map((m) => { const href = sendLink(m); return row(m, href ? `<a class="btn btn-sm btn-ink" href="${esc(href)}" target="_blank" rel="noopener" data-sent="${m.id}">Send via ${CHANNEL[m.channel]}</a>` : `<span class="small muted">No ${m.channel === "email" ? "email" : "number"}</span>`); }).join("") || `<div class="qrow"><span></span><div class="s">Nothing to send.</div></div>`}</section>
        <section class="box" id="oc-replies"><div class="box-h"><h2>New replies</h2><span class="muted small">Read, then move the location's stage</span></div>
          ${replies.map((m) => `<div class="qrow"><span class="pri"></span><div style="min-width:0"><div class="t">${esc(loc(m.location_id).name)}</div><div class="oc-reply small" dir="auto">${esc(m.reply)}</div></div><a class="btn btn-sm" href="#/ops/sourcing/${m.location_id}">Open</a></div>`).join("") || `<div class="qrow"><span></span><div class="s">No new replies.</div></div>`}</section>
      </div>
      <div style="display:grid;gap:16px">
        <section class="box" id="oc-due"><div class="box-h"><h2>Follow-ups due</h2><span class="muted small">Sent, no reply yet</span></div>
          ${due.map((m) => { const t = DB.get("outreach_templates", m.template_id); return `<div class="qrow"><span class="pri high"></span><div style="min-width:0"><div class="t">${esc(loc(m.location_id).name)}</div><div class="s">${esc(who(m))} · sent ${A.fmtDate(day(m.sent_at))} · ${t.follow_up_days} days, no reply</div></div><button class="btn btn-sm" type="button" data-fu="${m.id}">Draft follow-up</button></div>`; }).join("") || `<div class="qrow"><span></span><div class="s">No follow-ups due.</div></div>`}</section>
        <section class="box" id="oc-neg"><div class="box-h"><h2>Negotiation queue</h2><span class="muted small">Owner ask vs. our limit</span></div>
          ${neg.map((l) => { const dm = DB.all("location_contacts", (c) => c.location_id === l.id && c.decision_maker)[0]; return `<div class="qrow"><span class="pri ${l.next_action_due && l.next_action_due <= A.TODAY ? "high" : "med"}"></span><div style="min-width:0"><div class="t"><a href="#/ops/sourcing/${l.id}" style="text-decoration:none">${esc(l.name)}</a></div>
            <div class="s">Ask ${A.fmtSAR(l.owner_ask)} · limit ${A.fmtSAR(l.cost_limit)} · ${dm ? esc((DB.get("contacts", dm.contact_id) || {}).name) : "no decision-maker"} · ${esc(staffName(l.assigned_to) || "unassigned")}</div><div class="s">${esc(l.next_action || "")}</div></div><a class="btn btn-sm" href="#/ops/sourcing/${l.id}">Open</a></div>`; }).join("") || `<div class="qrow"><span></span><div class="s">No locations in negotiation.</div></div>`}</section>
      </div>
    </div>`;
  const redraw = () => { window.__keepScroll = true; page(main, q, sub); };
  main.onclick = (e) => {
    onSentClick(e, redraw);
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ok) { DB.update("outreach_messages", b.dataset.ok, { status: "approved", approved_by: (DB.me() || {}).id || null }); A.toast("Approved — ready to send"); redraw(); }
    if (b.dataset.back) { DB.update("outreach_messages", b.dataset.back, { status: "cancelled" }); A.toast("Sent back — the writer can draft it again"); redraw(); }
    if (b.dataset.fu) {
      const m = DB.get("outreach_messages", b.dataset.fu); const c = DB.get("contacts", m.contact_id) || {};
      const t = approvedTemplates().find((x) => x.purpose === "follow_up" && x.lang === (c.preferred_lang || "ar")) || approvedTemplates().find((x) => x.purpose === "follow_up");
      if (!t) return A.toast("No approved follow-up template yet");
      queueMessage({ location_id: m.location_id, contact_id: m.contact_id, template_id: t.id, channel: t.channel, body: render(t, m.contact_id, m.location_id), send_on: A.TODAY });
      A.toast("Follow-up ready to send"); redraw();
    }
  };
}

function templatesPage(main, q) {
  A.setTitle("Outreach templates");
  const tpls = DB.all("outreach_templates").sort((a, b) => a.purpose.localeCompare(b.purpose) || a.lang.localeCompare(b.lang));
  const edit = q.get("edit");
  const cur = edit === "new" ? { id: "", name: "", purpose: "intro", channel: "whatsapp", lang: "ar", subject: "", body: "", follow_up_days: 3, active: true } : edit ? DB.get("outreach_templates", edit) : null;
  main.innerHTML = `<a class="small" href="#/ops/outreach">← Outreach</a>
    <div class="ops-top" style="margin-top:8px"><div><h1>Templates</h1><div class="muted">Only approved, active templates can be used. Changing the wording takes the approval away.</div></div><a class="btn btn-sm btn-ink" href="#/ops/outreach/templates?edit=new">New template</a></div>
    <form class="box src-form" data-form="docs" style="margin-bottom:16px"><div class="box-h"><h2>Attachments</h2><span class="muted small">Used by {profile} and {guide} in templates</span></div>
      <div style="padding:12px 14px;display:grid;gap:10px"><div class="row2"><div class="field"><label for="dProf">Company profile link (PDF)</label><input id="dProf" name="company_profile" type="url" value="${esc(doc("company_profile"))}" placeholder="https://…/one-click-profile.pdf"></div>
      <div class="field"><label for="dGuide">Owner photo guide</label><input id="dGuide" name="photo_guide" type="url" value="${esc(doc("photo_guide"))}"><span class="hint"><a href="#/photo-guide" target="_blank">Preview the guide</a></span></div></div>
      <div><button class="btn btn-sm" type="submit">Save links</button></div></div></form>
    ${cur ? `<form class="box src-form" data-form="tpl" style="margin-bottom:16px"><div class="box-h"><h2>${cur.id ? "Edit template" : "New template"}</h2>${cur.approved_at ? `<span class="tag green">Approved</span>` : `<span class="tag amber">Not approved</span>`}</div>
      <div style="padding:12px 14px;display:grid;gap:10px">
        <div class="row2"><div class="field"><label for="tN">Name</label><input id="tN" name="name" value="${esc(cur.name)}" required></div>
          <div class="field"><label for="tP">Purpose</label><select id="tP" name="purpose">${Object.entries(PURPOSE).map(([k, lb]) => `<option value="${k}" ${cur.purpose === k ? "selected" : ""}>${lb}</option>`).join("")}</select></div></div>
        <div class="src-grid3"><div class="field"><label for="tC">Channel</label><select id="tC" name="channel">${["whatsapp", "sms", "email"].map((k) => `<option value="${k}" ${cur.channel === k ? "selected" : ""}>${CHANNEL[k]}</option>`).join("")}</select></div>
          <div class="field"><label for="tL">Language</label><select id="tL" name="lang"><option value="ar" ${cur.lang === "ar" ? "selected" : ""}>Arabic</option><option value="en" ${cur.lang === "en" ? "selected" : ""}>English</option></select></div>
          <div class="field"><label for="tF">Follow up after (days)</label><input id="tF" name="follow_up_days" type="number" min="1" max="60" value="${cur.follow_up_days ?? ""}" placeholder="No follow-up"></div></div>
        <div class="field"><label for="tS">Email subject <span class="opt">(email only)</span></label><input id="tS" name="subject" value="${esc(cur.subject || "")}"></div>
        <div class="field"><label for="tB">Message</label><textarea id="tB" name="body" rows="6" dir="auto" required>${esc(cur.body)}</textarea><span class="hint">Fills in: {name} contact · {location} location · {staff} your name · {profile} company profile link · {guide} photo guide link</span></div>
        <label class="check"><input type="checkbox" name="active" ${cur.active ? "checked" : ""}> Active</label>
        <div style="display:flex;gap:8px"><button class="btn btn-sm btn-ink" type="submit">Save</button>${cur.id && !cur.approved_at && isAdmin() ? `<button class="btn btn-sm btn-teal" type="button" data-approve-t="${cur.id}">Approve</button>` : ""}<a class="btn btn-sm" href="#/ops/outreach/templates">Close</a></div>
      </div></form>` : ""}
    <div class="box" style="overflow-x:auto"><table class="dtable"><thead><tr><th>Template</th><th>Purpose</th><th>Channel</th><th>Language</th><th>Follow-up</th><th>Status</th><th></th></tr></thead><tbody>
      ${tpls.map((t) => `<tr><td style="white-space:normal;min-width:220px"><b style="font-weight:500">${esc(t.name)}</b><div class="small muted oc-clip" dir="auto">${esc(t.body)}</div></td><td>${PURPOSE[t.purpose]}</td><td>${CHANNEL[t.channel]}</td><td>${t.lang === "ar" ? "Arabic" : "English"}</td><td>${t.follow_up_days ? t.follow_up_days + " days" : "—"}</td>
        <td>${!t.active ? `<span class="tag">Inactive</span>` : t.approved_at ? `<span class="tag green">Approved</span>` : `<span class="tag amber">Not approved</span>`}</td><td><a class="small" href="#/ops/outreach/templates?edit=${t.id}">Edit</a></td></tr>`).join("")}
    </tbody></table></div>`;
  main.onsubmit = (e) => {
    e.preventDefault(); const f = e.target; const d = Object.fromEntries(new FormData(f).entries());
    if (f.dataset.form === "docs") { ["company_profile", "photo_guide"].forEach((k) => DB.update("company_documents", k, { url: d[k].trim() || null, updated_at: nowISO() })); A.toast("Links saved"); return templatesPage(main, q); }
    if (d.name.trim().length < 2 || d.body.trim().length < 10) return A.toast("Give it a name and a message of at least 10 characters");
    const row = { name: d.name.trim(), purpose: d.purpose, channel: d.channel, lang: d.lang, subject: d.subject.trim() || null, body: d.body.trim(), follow_up_days: +d.follow_up_days || null, active: !!d.active };
    if (cur.id) {
      const reword = ["body", "subject", "channel", "follow_up_days"].some((k) => row[k] !== cur[k]);
      DB.update("outreach_templates", cur.id, reword ? { ...row, approved_by: null, approved_at: null, updated_at: nowISO() } : row);
      A.toast(reword && cur.approved_at ? "Saved — wording changed, so it needs approval again" : "Saved");
    } else { DB.insert("outreach_templates", { ...row, approved_by: null, approved_at: null, created_at: nowISO(), updated_at: nowISO() }); A.toast("Template saved — an admin needs to approve it"); }
    A.go("#/ops/outreach/templates");
  };
  main.onclick = (e) => {
    const b = e.target.closest("[data-approve-t]"); if (!b) return;
    DB.update("outreach_templates", b.dataset.approveT, { approved_by: (DB.me() || {}).id || null, approved_at: nowISO() }); A.toast("Template approved"); templatesPage(main, q);
  };
}

/* ---------- Public: photo guide for owners (sent with photo requests) ---------- */
function guidePage() {
  A.setTitle("How to photograph your place");
  const steps = [
    ["Clean and tidy", "Clear tables, hide cables and personal items, open curtains, switch all lights on."],
    ["Hold the phone sideways", "Landscape only. Stand in a corner at chest height and keep the phone straight, not tilted."],
    ["Use the normal 1× lens", "No filters, no zoom, no wide 0.5× lens. Tap the screen to focus, and turn HDR on."],
    ["Shoot in daylight", "Between 9:00 and 15:00 if you can. Avoid shooting straight into a bright window."]
  ];
  const angles = ["Every room from two opposite corners", "The entrance and the street outside", "Parking and the loading/access route", "The power board, with its rating visible", "Toilets and a room for hair & make-up", "Anything special: a view, a feature wall, a pool"];
  A.view.innerHTML = `<div class="wrap oc-guide" style="padding-block:40px 96px">
    <div class="page-head"><span class="label">For owners</span><h1 style="margin-top:6px">How to photograph your place</h1><p>Ten minutes with your phone is enough. Clean, straight, landscape photos get your place booked more often.</p></div>
    <ol class="oc-steps">${steps.map(([h, p]) => `<li><h2>${h}</h2><p class="muted">${p}</p></li>`).join("")}</ol>
    <section class="block"><h2>Photos we need</h2><ul class="oc-check">${angles.map((a) => `<li>${a}</li>`).join("")}</ul></section>
    <section class="block"><h2>Sending them</h2><p class="muted">Reply to our WhatsApp message with the photos as files (not compressed), or send them to the One Click team member who contacted you. If you'd rather not take them yourself, tell us and we'll book a One Click photographer.</p></section>
  </div>`;
}

function init(api) {
  A = api;
  A.opsTabs.push({ key: "outreach", label: "Outreach", count: () => (DB.isStaff() ? (DB.all("outreach_messages", (m) => m.status === "pending_approval").length + followUpsDue().length) || null : null), render: page });
  A.routes.unshift([/^\/photo-guide$/, guidePage]);
  SOURCING.panels.push({
    render: panel.render,
    wire(main, l, redraw) {
      panel.wire(main, l);
      // The record redraws in place, so swap the previous listeners rather than adding more.
      if (main._ocSubmit) { main.removeEventListener("submit", main._ocSubmit, true); main.removeEventListener("click", main._ocClick); }
      main._ocSubmit = (e) => onSubmit(e, DB.get("locations", l.id), redraw);
      main._ocClick = (e) => onSentClick(e, redraw);
      main.addEventListener("submit", main._ocSubmit, true);
      main.addEventListener("click", main._ocClick);
    },
    click: panel.click
  });
}
return { init, render, followUpsDue };
})();
