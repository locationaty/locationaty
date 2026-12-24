/* Supplier notifications and job reminders (brief §06, §07).
   A supplier is notified when a job is offered, 48, 24, 3 and 1 hours before an accepted job,
   and monthly (then weekly) until they confirm their calendar. Reading a notification is the
   acknowledgement; Ops sees which reminders were seen and which need a phone call.
   Supplier studio → Notifications (#/portal/alerts). Table: supabase/notifications.sql — the
   database creates the rows; in demo mode this file creates the same rows itself. */

window.NOTIFY = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const H = 36e5, DAY = 24 * H;
const HOURS = [48, 24, 3, 1];
const nowISO = () => new Date().toISOString();
const KIND = { job_offer: "New job", reminder: "Reminder", availability_check: "Calendar", addon: "Extra", message: "Message", checkin_due: "Check in", late: "Late", agreement: "Agreement", payout: "Payment", job_change: "Change" };

DB.define("notifications", { own: true, seed: [] });

const mine = (v) => DB.all("notifications", (n) => n.vendor_id === v.id).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
const unread = (v) => mine(v).filter((n) => !n.read_at);
const forLine = (id) => DB.all("notifications", (n) => n.line_id === id);
const stamp = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const what = (l) => PROJECTS.lineName(l);

/* The latest reminder window that has opened for a job (same rule as queue_due_notifications). */
function dueHours(l, now = Date.now()) {
  if (l.status !== "accepted" || Date.parse(l.starts_at) <= now) return null;
  const open = HOURS.filter((h) => now >= Date.parse(l.starts_at) - h * H);
  return open.length ? Math.min(...open) : null;
}
const reminderText = (l, h) => `${h === 1 ? "In 1 hour" : `In ${h} hours`}: ${what(l)} at ${l.address || "the address in the job"}, ${PROJECTS.fmtTime(l.starts_at)}.`;

/* Demo mode: create what the database would (offers, due reminders, calendar checks). */
function demoSync() {
  if (DB.mode !== "demo") return;
  const add = (n) => DB.insert("notifications", { line_id: null, hours_before: null, created_at: nowISO(), read_at: null, ...n });
  const all = DB.all("notifications");
  DB.all("project_lines").forEach((l) => {
    const v = PROJECTS.lineVendor(l); if (!v) return;
    if (l.status === "offered" && !all.some((n) => n.line_id === l.id && ["job_offer", "job_change"].includes(n.kind) && n.created_at >= (l.offered_at || ""))) add({ vendor_id: v, line_id: l.id, kind: "job_offer", body: `New job: ${what(l)} on ${PROJECTS.fmtTime(l.starts_at)}. Please accept or decline.` });
    const h = dueHours(l);
    if (h && !all.some((n) => n.line_id === l.id && n.kind === "reminder" && n.hours_before === h)) add({ vendor_id: v, line_id: l.id, kind: "reminder", hours_before: h, body: reminderText(l, h) });
  });
  MARKET.api.getVendors().forEach((v) => {
    if ((v.status || "Active") !== "Active" || !MARKET.api.getItems().some((i) => i.vendor === v.id && i.status === "live")) return;
    if (!window.CALENDAR || !CALENDAR.confirmDue(v.id)) return;
    if (all.some((n) => n.vendor_id === v.id && n.kind === "availability_check" && Date.now() - Date.parse(n.created_at) < 7 * DAY)) return;
    add({ vendor_id: v.id, kind: "availability_check", body: "Is your calendar up to date? Open Calendar and confirm, so clients only see days you can really work." });
  });
}
/* Live: ask the database to queue anything due (pg_cron does this too, if switched on). */
let queued = false;
async function sync() {
  if (DB.mode === "demo") return demoSync();
  if (queued || !(window.LIVE && LIVE.user())) return;
  queued = true;
  // Through the monitored runner (supabase/job_runs.sql), which logs runs and failures; before that
  // file is run, reminders and field alerts together (field.sql); before that, reminders only.
  let r = await LIVE.client.rpc("run_job", { p_job: "reminders", p_trigger: "site" });
  if (r.error) r = await LIVE.client.rpc("queue_all_due");
  if (r.error) await DB.call("queue_due_notifications", {}, () => 0, ["notifications"]);
  else await DB.reload(["notifications"]);
}

function markRead(ids) {
  if (!ids.length) return Promise.resolve();
  return DB.call("mark_notifications_read", { p_ids: ids }, () => { ids.forEach((id) => DB.update("notifications", id, { read_at: nowISO() })); }, ["notifications"]);
}

/* ---------- Supplier studio → Notifications ---------- */
function row(n) {
  const href = n.line_id ? `#/portal/jobs/${n.line_id}` : n.kind === "availability_check" ? "#/portal/calendar" : "";
  // A job still waiting for an answer can be answered right here, in one tap.
  const l = ["job_offer", "job_change"].includes(n.kind) && n.line_id && DB.get("project_lines", n.line_id);
  if (l && l.status === "offered") return `<div class="nt-row new"><span class="nt-dot"></span><div style="min-width:0"><div class="small muted">${KIND[n.kind]} · ${stamp(n.created_at)}</div><div>${esc(n.body)}</div><a class="small" href="${href}">Open</a></div><div class="nt-act"><button class="pt-btn" type="button" data-job="${l.id}" data-n="${n.id}" data-yes="0">${MARKET.UI.x} Decline</button><button class="pt-btn pt-btn-acc" type="button" data-job="${l.id}" data-n="${n.id}" data-yes="1">${MARKET.UI.check} Accept</button></div></div>`;
  return `<div class="nt-row ${n.read_at ? "" : "new"}"><span class="nt-dot"></span><div style="min-width:0"><div class="small muted">${KIND[n.kind]} · ${stamp(n.created_at)}</div><div>${esc(n.body)}</div>${href ? `<a class="small" href="${href}">Open</a>` : ""}</div>${n.read_at ? `<span class="muted small">Seen</span>` : `<button class="pt-btn" type="button" data-read="${n.id}">${MARKET.UI.check} Got it</button>`}</div>`;
}
async function portalPage(main, v) {
  A.setTitle("Notifications");
  await sync();
  const list = mine(v);
  main.innerHTML = `<div class="pt-head"><div><h1>Notifications</h1><p>Job offers, reminders before each job and calendar checks. Tap “Got it” so One Click knows you've seen it.</p></div>
    ${unread(v).length ? `<div class="pt-head-act"><button class="pt-btn" type="button" id="ntAll">Mark all as seen</button></div>` : ""}</div>
    <section class="pt-card"><div class="nt-list">${list.map(row).join("") || `<div class="pt-empty">No notifications yet.</div>`}</div></section>`;
  main.onclick = async (e) => {
    const j = e.target.closest("[data-job]");
    if (j) {
      const yes = j.dataset.yes === "1";
      if (!yes && !A.armed(j, "Tap again to decline")) return;
      j.disabled = true;
      const r = await PROJECTS.respond(j.dataset.job, yes, null);
      if (r && r.error) { A.go("#/portal/jobs/" + j.dataset.job); return; }   // the job page shows what's missing
      await markRead([j.dataset.n]);
      A.toast(yes ? "Accepted — it's on your calendar" : "Declined — thanks for telling us quickly");
      portalPage(main, v); return;
    }
    const b = e.target.closest("[data-read]"); const all = e.target.closest("#ntAll");
    if (!b && !all) return;
    await markRead(b ? [b.dataset.read] : unread(v).map((n) => n.id));
    portalPage(main, v);
  };
}

/* Reminder timeline for one job: which were sent, which were seen, which are still to come. */
function timeline(l) {
  if (!["accepted", "completed"].includes(l.status)) return "";
  const ns = forLine(l.id);
  const rows = HOURS.map((h) => {
    const n = ns.find((x) => x.kind === "reminder" && x.hours_before === h);
    const at = Date.parse(l.starts_at) - h * H;
    const st = n ? (n.read_at ? `<span class="tag green">Seen ${stamp(n.read_at)}</span>` : `<span class="tag amber">Sent ${stamp(n.created_at)} · not seen</span>`)
      : at > Date.now() ? `<span class="muted small">Due ${stamp(new Date(at).toISOString())}</span>` : `<span class="muted small">Skipped (job confirmed later)</span>`;
    return `<li><b>${h} h</b> ${st}</li>`;
  }).join("");
  return `<ul class="nt-tl">${rows}</ul>`;
}
/* A reminder nobody has seen with the job under 3 hours away: someone should call. */
const needsCall = (l) => l.status === "accepted" && PROJECTS.hoursUntil(l.starts_at) <= 3 && PROJECTS.hoursUntil(l.starts_at) > 0 && forLine(l.id).some((n) => n.kind === "reminder" && !n.read_at);

const jobPanel = {
  render: (l) => (["accepted", "completed"].includes(l.status) ? `<section class="pt-card"><div class="pt-card-h"><div><h2>Reminders</h2><span>48, 24, 3 and 1 hours before</span></div></div>${timeline(l)}</section>` : ""),
  wire() { sync(); }
};
const linePanel = {
  render: (l) => (demoSync(), PROJECTS.lineVendor(l) && ["accepted", "completed"].includes(l.status) ? `<div class="prj-sub"><h3>Reminders to the supplier</h3>${needsCall(l) ? `<div class="banner">Not seen and the job starts within 3 hours — call the supplier.</div>` : ""}${timeline(l)}</div>` : "")
};

function init(api) {
  A = api;
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>`;
  const jobs = MARKET.hooks.portalTabs.findIndex((t) => t.key === "jobs");
  MARKET.hooks.portalTabs.splice(jobs + 1, 0, { key: "alerts", label: "Notifications", icon, count: (v) => { demoSync(); return unread(v).length || null; }, render: (main, v) => portalPage(main, v) });
  PROJECTS.jobPanels.push(jobPanel);
  PROJECTS.linePanels.push(linePanel);
}
return { init, sync, dueHours, needsCall, unread, markRead };
})();
