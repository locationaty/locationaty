/* Ops → Field (brief §07 "Execute", §08): every supplier job of the day as on time, approaching,
   late, absent or completed, from the arrival check-ins (js/checkins.js), refreshed every minute.
   Alerts: 30 minutes before the start the supplier is asked to check in; 10 minutes late they get
   a "you're late" notification and the project's coordinator an alert; an hour late the alert goes
   to all of Ops. Someone in Ops marks each alert handled. From an absent supplier, Ops can record a
   reliability deduction with the evidence filled in. #/ops/field. Table: supabase/field.sql
   (public.queue_field_alerts() creates what is due; this file does the same in demo mode). */

window.FIELD = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M = 60e3, H = 36e5, DAY = 24 * H;
const nowISO = () => new Date().toISOString();
const KIND = { late: ["Late", "amber"], absent: ["Absent — escalated", "red"], damage: ["Damage reported", "red"], declined: ["Declined — find a replacement", "red"], message: ["Supplier message", "amber"] };   // declined, message: supabase/section04.sql

DB.define("ops_alerts", { order: "created_at", seed: [] });

const C = () => CHECKINS;
const hhmm = (iso) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const what = (l) => PROJECTS.lineName(l);
const riyToday = () => new Date(Date.now() + 3 * H).toISOString().slice(0, 10);
/* Supplier jobs on a Riyadh day (anything running that day). */
function jobsOn(day) {
  const from = Date.parse(day + "T00:00:00+03:00"), to = from + DAY;
  return DB.all("project_lines", (l) => C().isField(l) && Date.parse(l.starts_at) < to && Date.parse(l.ends_at) > from).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}
/* Today's jobs that alerts are worked out for: started up to 12 hours ago or starting within the hour. */
const dueWindow = () => DB.all("project_lines", (l) => l.status === "accepted" && PROJECTS.lineVendor(l) && Date.parse(l.starts_at) >= Date.now() - 12 * H && Date.parse(l.starts_at) <= Date.now() + H);

/* Demo mode: the rows public.queue_field_alerts() would create. */
function demoSync() {
  if (DB.mode !== "demo") return;
  const ns = DB.all("notifications"), al = DB.all("ops_alerts");
  dueWindow().forEach((l) => {
    const st = C().status(l), v = PROJECTS.lineVendor(l), p = DB.get("projects", l.project_id) || {};
    const note = (kind, body) => { if (!ns.some((n) => n.line_id === l.id && n.kind === kind)) DB.insert("notifications", { vendor_id: v, line_id: l.id, kind, hours_before: null, body, created_at: nowISO(), read_at: null }); };
    const alert = (kind, staff, body) => { if (!al.some((a) => a.line_id === l.id && a.kind === kind)) DB.insert("ops_alerts", { line_id: l.id, kind, staff_id: staff, body, created_at: nowISO(), handled_at: null, handled_by: null }); };
    if (["approaching", "late", "absent"].includes(st)) note("checkin_due", `Starting soon: ${what(l)} at ${hhmm(l.starts_at)}. Check in with an arrival photo as soon as you get there.`);
    if (["late", "absent"].includes(st)) {
      note("late", `You are late for ${what(l)} (start ${hhmm(l.starts_at)}). Check in when you arrive, or message One Click now if something is wrong.`);
      alert("late", p.owner || null, `Late: ${what(l)} — no check-in 10 minutes after the ${hhmm(l.starts_at)} start.`);
    }
    if (st === "absent") alert("absent", null, `Absent: ${what(l)} — still no check-in an hour after the ${hhmm(l.starts_at)} start. Call the supplier and find a replacement.`);
  });
}
let lastQueue = 0;
async function sync() {
  if (DB.mode === "demo") return demoSync();
  if (!DB.isStaff() || Date.now() - lastQueue < 60e3) return;
  lastQueue = Date.now();
  await DB.call("queue_field_alerts", {}, () => 0, ["ops_alerts"]);
}
const openAlerts = () => DB.all("ops_alerts", (a) => !a.handled_at).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
const mineFirst = (list) => { const me = (DB.me() || {}).id; return [...list.filter((a) => a.staff_id === me), ...list.filter((a) => a.staff_id !== me)]; };

/* Modules add more counts to the board (inspections…): { label, count(lines), href } */
const boardStats = [];

const ORDER = ["absent", "late", "approaching", "no_checkin", "arrived_late", "on_time", "upcoming", "exempt"];
function page(main, q) {
  A.setTitle("Field — Ops");
  const day = /^\d{4}-\d{2}-\d{2}$/.test(q.get("d") || "") ? q.get("d") : riyToday();
  const lines = jobsOn(day);
  const go = () => {
    if (!main.isConnected) return;
    const rows = jobsOn(day).map((l) => ({ l, st: l.status === "completed" ? "completed" : C().status(l) }));
    const n = (k) => rows.filter((r) => r.st === k).length;
    const f = q.get("s") || "";
    const shown = rows.filter((r) => !f || r.st === f || (f === "problems" && ["late", "absent", "no_checkin"].includes(r.st))).sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st) || a.l.starts_at.localeCompare(b.l.starts_at));
    const stat = (k, label, warn) => `<a class="stat ${warn && n(k) ? "warn" : ""} ${f === k ? "on" : ""}" href="#/ops/field?d=${day}&s=${k}"><b>${n(k)}</b><span>${label}</span></a>`;
    const alerts = mineFirst(openAlerts());
    const shift = (d) => new Date(Date.parse(day + "T12:00:00Z") + d * DAY).toISOString().slice(0, 10);
    main.innerHTML = `<div class="ops-top"><div><h1>Field</h1><div class="muted">Arrivals and check-ins · refreshed every minute · times in Riyadh</div></div>
        <div class="fd-day"><a class="btn btn-sm" href="#/ops/field?d=${shift(-1)}" aria-label="Previous day">‹</a><b>${A.fmtDate(day)}</b><a class="btn btn-sm" href="#/ops/field?d=${shift(1)}" aria-label="Next day">›</a>${day !== riyToday() ? `<a class="btn btn-sm" href="#/ops/field">Today</a>` : ""}</div></div>
      <div class="stats fd-stats">
        ${stat("on_time", "On time")}${stat("approaching", "Approaching", true)}${stat("late", "Late", true)}${stat("absent", "Absent", true)}${stat("arrived_late", "Arrived late")}${stat("completed", "Completed")}
        ${boardStats.map((b) => { const c = b.count(lines); return `<a class="stat ${c ? "warn" : ""}" href="${b.href}"><b>${c}</b><span>${b.label}</span></a>`; }).join("")}
      </div>
      ${alerts.length ? `<section class="box" style="margin-bottom:16px"><div class="box-h"><h2>Alerts</h2><span class="muted small">${alerts.length} open</span></div>
        ${alerts.slice(0, 30).map((a) => { const l = DB.get("project_lines", a.line_id); const mine = a.staff_id && a.staff_id === (DB.me() || {}).id;
          return `<div class="qrow"><span class="pri ${["late", "message"].includes(a.kind) ? "med" : "high"}"></span><div style="min-width:0"><div class="t">${esc(a.body)}</div><div class="s">${KIND[a.kind][0]} · ${hhmm(a.created_at)} · ${a.staff_id ? (mine ? "for you" : "for " + esc((DB.get("staff", a.staff_id) || {}).name || a.staff_id)) : "all of Ops"}${l ? ` · <a href="#/ops/projects/${l.project_id}?line=${l.id}">${esc(l.project_id)}</a>` : ""}</div></div><button class="btn btn-sm" type="button" data-handled="${a.id}">Handled</button></div>`; }).join("")}</section>` : ""}
      <div class="ops-filters"><a class="btn btn-sm ${!f ? "btn-ink" : ""}" href="#/ops/field?d=${day}">All ${rows.length}</a> <a class="btn btn-sm ${f === "problems" ? "btn-ink" : ""}" href="#/ops/field?d=${day}&s=problems">Needs action ${n("late") + n("absent") + n("no_checkin")}</a></div>
      <div class="box" style="overflow-x:auto;margin-top:12px"><table class="dtable"><thead><tr><th>Start</th><th>Service</th><th>Supplier</th><th>Project</th><th>Status</th><th>Checked in</th><th></th></tr></thead><tbody>
      ${shown.map(({ l, st }) => { const c = C().checkinOf(l.id); const v = MARKET.api.vendorOf(PROJECTS.lineVendor(l));
        const acts = [`<a class="small" href="#/ops/projects/${l.project_id}?line=${l.id}">Open</a>`];
        if (["absent", "no_checkin"].includes(st) && window.RELIABILITY) acts.push(`<a class="small" href="#/ops/reliability?v=${v ? v.id : ""}&line=${l.id}&reason=failed_after_confirming">Record no-show</a>`);
        return `<tr><td class="mono">${hhmm(l.starts_at)}</td><td>${esc(what(l))}${l.qty > 1 ? ` ×${l.qty}` : ""}</td><td>${esc(v ? v.company : "—")}</td><td><a href="#/ops/projects/${l.project_id}">${esc(PROJECTS.projectTitle(l))}</a></td>
          <td>${st === "completed" ? `<span class="tag teal">Completed</span>` : C().tag(st)}</td><td class="small">${c ? `${hhmm(c.created_at)}${c.photo_path ? " · photo" : ""}${c.location_shared ? " · position" : ""}` : "—"}</td><td style="white-space:nowrap">${acts.join(" · ")}</td></tr>`; }).join("") || `<tr><td colspan="7" class="muted">No supplier jobs on this day.</td></tr>`}
      </tbody></table></div>`;
  };
  main.onclick = (e) => {
    const b = e.target.closest("[data-handled]"); if (!b) return;
    DB.update("ops_alerts", b.dataset.handled, { handled_at: nowISO(), handled_by: (DB.me() || {}).id || null });
    A.toast("Marked handled"); go();
  };
  const refresh = async () => {
    await sync();
    if (DB.mode === "live") await DB.fetch("job_checkins", "line_id", jobsOn(day).map((l) => l.id), { fresh: true });
    go();
  };
  main.innerHTML = `<p class="muted">Loading…</p>`;
  refresh();
  // Live board: refresh every minute while this page is open.
  const timer = setInterval(() => { if (!main.isConnected || !location.hash.startsWith("#/ops/field")) return clearInterval(timer); refresh(); }, 60e3);
}

function init(api) {
  A = api;
  A.opsTabs.push({ key: "field", label: "Field", count: () => (DB.isStaff() ? openAlerts().length || null : null), render: page });
}
return { init, sync, jobsOn, boardStats, openAlerts };
})();
