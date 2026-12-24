/* Supplier reliability points (brief §06). Every supplier starts at 10. One Click records a
   deduction, with the job and the evidence, when a supplier declines a job on days their calendar
   showed free, or fails after accepting. At 6 points or fewer the supplier is suspended: their
   listings leave the marketplace and they can't be offered jobs until an admin reinstates them
   with a recorded reason. Lower scores rank lower in the marketplace. The score is never stored:
   it is 10 plus the recorded events. Ops → Reliability (#/ops/reliability), Supplier studio →
   Reliability. Table: supabase/reliability.sql. */

window.RELIABILITY = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const START = 10, SUSPEND_AT = 6;
const REASON = { inaccurate_availability: "Declined on days shown as free", failed_after_confirming: "Failed after accepting", reinstated: "Reinstated by admin", correction: "Correction by admin" };
const DEFAULT_POINTS = { inaccurate_availability: 1, failed_after_confirming: 2 };
const nowISO = () => new Date().toISOString();

DB.define("reliability_events", { own: true, order: "created_at", seed: () => [
  { id: "RE-1", vendor_id: "V-104", line_id: "PL-7", reason: "failed_after_confirming", points: -1, evidence: "Crew van arrived 90 minutes after call time; the client's crew waited at the tower. Driver confirmed the delay by phone.", created_by: "ST-abdullah", created_at: new Date(Date.now() - 9 * 864e5).toISOString() }
] });
DB.define("vendor_reliability", { key: "vendor_id", view: "vendor_reliability", seed: [] });

const isAdmin = () => DB.mode === "demo" || (window.LIVE && LIVE.isAdmin());
const events = (vid) => DB.all("reliability_events", (e) => e.vendor_id === vid).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
function knowsEvents(vid) { if (DB.mode === "demo" || DB.isStaff()) return true; const me = MARKET.api.me(); return !!me && me.id === vid; }
function points(vid) {
  if (knowsEvents(vid)) return START + events(vid).reduce((a, e) => a + e.points, 0);
  const r = DB.get("vendor_reliability", vid); return r ? r.points : START;
}
const suspended = (vid) => points(vid) <= SUSPEND_AT;
const standing = (p) => (p <= SUSPEND_AT ? ["Suspended", "red"] : p <= 8 ? ["Watch", "amber"] : ["Good", "green"]);
const meter = (p) => `<span class="rl-meter" title="${p} of ${START}"><i style="width:${Math.max(0, p) * 10}%"></i></span>`;

/* Same rules as public.guard_reliability(). */
function cannotRecord(e) {
  if (e.points > 0) {
    if (!isAdmin()) return "Only an admin can add points back.";
    if (points(e.vendor_id) + e.points > START) return `A supplier can't have more than ${START} points.`;
    return "";
  }
  const l = DB.get("project_lines", e.line_id);
  if (!l || PROJECTS.lineVendor(l) !== e.vendor_id) return "Pick one of this supplier's jobs.";
  if (DB.all("reliability_events", (x) => x.line_id === e.line_id && x.reason === e.reason && x.points < 0).length) return "That job already has this deduction.";
  if (e.reason === "inaccurate_availability") {
    if (l.status !== "declined") return "Only a declined job can count as inaccurate availability.";
    const from = new Date(Date.parse(l.starts_at) + 3 * 36e5).toISOString().slice(0, 10), to = new Date(Date.parse(l.ends_at) + 3 * 36e5).toISOString().slice(0, 10);
    if (l.item_id && DB.all("availability_blocks", (b) => b.item_id === l.item_id && b.starts_on <= to && b.ends_on >= from).length) return "Those dates were blocked or held on the supplier's calendar, so this isn't inaccurate availability.";
  }
  if (e.reason === "failed_after_confirming" && (!l.responded_at || !["accepted", "completed", "cancelled"].includes(l.status))) return "Only a job the supplier accepted can count as a failure after confirming.";
  return "";
}
function record(e) {
  const why = cannotRecord(e); if (why) { A.toast(why, 5000); return false; }
  const before = points(e.vendor_id);
  DB.insert("reliability_events", { ...e, created_by: (DB.me() || {}).id || null, created_at: nowISO() });
  const after = points(e.vendor_id);
  A.toast(after <= SUSPEND_AT && before > SUSPEND_AT ? `Recorded — ${after} points: the supplier is now suspended` : before <= SUSPEND_AT && after > SUSPEND_AT ? `Reinstated — ${after} points` : `Recorded — ${after} points`, 5000);
  return true;
}

/* The rules, in the same words for suppliers and for Ops. */
const rules = () => `<ul class="rl-rules"><li>Declining a job on days the calendar showed as free: ${DEFAULT_POINTS.inaccurate_availability} point.</li><li>Not delivering a job after accepting it: ${DEFAULT_POINTS.failed_after_confirming} points, or more if the shoot was stopped.</li><li>Blocked days, holds and requests outside the calendar never cost points.</li><li>${SUSPEND_AT} points or fewer: the account is suspended until an admin reviews it.</li><li>The supplier sees every change with its reason and evidence, and can ask for it to be reviewed. An admin can give the points back.</li></ul>`;
/* ---------- Ops → Reliability ---------- */
function eventRow(e) {
  const l = e.line_id && DB.get("project_lines", e.line_id);
  return `<div class="rl-ev"><span class="mono ${e.points < 0 ? "rl-neg" : "rl-pos"}">${e.points > 0 ? "+" : ""}${e.points}</span><div><b>${esc(REASON[e.reason])}</b> · <span class="muted small">${A.fmtDate(String(e.created_at).slice(0, 10))}${e.created_by ? " · " + esc((DB.get("staff", e.created_by) || {}).name || "") : ""}</span>${l ? `<div class="small"><a href="#/ops/projects/${l.project_id}?line=${l.id}">${esc(PROJECTS.lineName(l))}</a> · ${l.project_id}</div>` : ""}<div class="small">${esc(e.evidence)}</div></div></div>`;
}
function opsPage(main, q) {
  A.setTitle("Reliability — Ops");
  const vs = MARKET.api.getVendors().map((v) => ({ v, p: points(v.id) })).sort((a, b) => a.p - b.p || a.v.company.localeCompare(b.v.company));
  const pick = q.get("v") || (q.get("line") && PROJECTS.lineVendor(DB.get("project_lines", q.get("line")) || {})) || "";
  const v = pick && MARKET.api.vendorOf(pick);
  main.innerHTML = `<div class="ops-top"><div><h1>Reliability</h1><div class="muted">Everyone starts at ${START} points · suspended at ${SUSPEND_AT} or fewer · every change has a reason and evidence</div></div></div>
    <div style="display:grid;gap:16px">
      <div class="box" style="overflow-x:auto"><table class="dtable"><thead><tr><th>Supplier</th><th>Points</th><th>Standing</th><th>Calendar confirmed</th><th></th></tr></thead><tbody>
        ${vs.map(({ v: x, p }) => { const st = standing(p); const lc = window.CALENDAR && CALENDAR.lastConfirmed(x.id);
          return `<tr class="${pick === x.id ? "on" : ""}"><td><a href="#/ops/reliability?v=${x.id}" style="font-weight:500">${esc(x.company)}</a><div class="muted small">${esc(MARKET_CATS[x.cat] ? MARKET_CATS[x.cat].label : x.cat)}</div></td><td>${meter(p)} <span class="mono">${p}</span></td><td><span class="tag ${st[1]}">${st[0]}</span></td><td class="small">${lc ? A.fmtDate(lc.slice(0, 10)) : "Never"}${window.CALENDAR && CALENDAR.confirmDue(x.id) ? ` <span class="tag amber">Due</span>` : ""}</td><td><a class="small" href="#/ops/reliability?v=${x.id}">History</a></td></tr>`; }).join("")}
      </tbody></table></div>
      <div class="rl-cols">
        ${v ? "" : `<section class="box" style="padding:16px"><p class="muted" style="margin:0">Pick a supplier to see their history or record a change.</p></section>`}
      </div>
      <section class="box" style="padding:14px 16px"><h2 style="font-size:14px;font-weight:600;margin-bottom:8px">How points work</h2>${rules()}</section>
    </div>`;
  if (v) mount(main.querySelector(".rl-cols"), v, () => opsPage(main, params()), q);
}

/* One supplier's history and the forms to change it. Also shown on their page in Ops → Suppliers. */
const params = () => new URLSearchParams(location.hash.split("?")[1] || "");
function mount(main, v, redraw, q = params()) {
  const jobs = DB.all("project_lines", (l) => PROJECTS.lineVendor(l) === v.id && ["declined", "accepted", "completed", "cancelled"].includes(l.status));
  const preReason = q.get("reason") || "inaccurate_availability";
  main.innerHTML = `<section class="box"><div class="box-h"><h2>Reliability history</h2><span class="tag ${standing(points(v.id))[1]}">${points(v.id)} points · ${standing(points(v.id))[0]}</span></div>
          <div style="padding:4px 14px 8px">${events(v.id).map(eventRow).join("") || `<p class="muted">No changes — ${START} points.</p>`}</div></section>
        <form class="box src-form" id="rlDeduct"><div class="box-h"><h2>Record a deduction</h2><span class="muted small">Only with evidence</span></div>
          <div class="prj-grid" style="padding:12px 14px 0">
            <label>Reason <select name="reason">${["inaccurate_availability", "failed_after_confirming"].map((r) => `<option value="${r}" ${preReason === r ? "selected" : ""}>${REASON[r]}</option>`).join("")}</select></label>
            <label>Points <select name="points">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === DEFAULT_POINTS[preReason] ? "selected" : ""}>−${n}</option>`).join("")}</select></label>
            <label class="wide">Job <select name="line_id">${jobs.map((l) => `<option value="${l.id}" ${q.get("line") === l.id ? "selected" : ""}>${esc(PROJECTS.lineName(l))} · ${l.project_id} · ${PROJECTS.L_STATUS[l.status][0]}</option>`).join("") || `<option value="">No accepted or declined jobs</option>`}</select></label>
            <label class="wide">Evidence <textarea name="evidence" rows="3" maxlength="1000" placeholder="What happened, who confirmed it, messages or photos on file" required></textarea></label>
          </div><div style="padding:10px 14px 14px"><button class="btn btn-sm btn-ink" type="submit">Record deduction</button></div></form>
        ${isAdmin() ? `<form class="box src-form" id="rlAdd"><div class="box-h"><h2>Reinstate or correct</h2><span class="muted small">Admins only · after a review</span></div>
          <div class="prj-grid" style="padding:12px 14px 0">
            <label>Type <select name="reason"><option value="reinstated">Reinstate after review</option><option value="correction">Correct a mistake</option></select></label>
            <label>Points <select name="points">${[1, 2, 3, 4].map((n) => `<option value="${n}">+${n}</option>`).join("")}</select></label>
            <label class="wide">Reason <textarea name="evidence" rows="2" maxlength="1000" required></textarea></label>
          </div><div style="padding:10px 14px 14px"><button class="btn btn-sm" type="submit">Add points back</button></div></form>` : ""}`;
  const d = main.querySelector("#rlDeduct");
  if (d) {
    d.reason.addEventListener("change", () => { d.points.value = String(DEFAULT_POINTS[d.reason.value]); });
    d.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(d).entries());
      if (!f.line_id) return A.toast("Pick the job this is about");
      if (String(f.evidence || "").trim().length < 5) return A.toast("Add the evidence");
      if (record({ vendor_id: v.id, line_id: f.line_id, reason: f.reason, points: -Number(f.points), evidence: f.evidence.trim() })) redraw();
    });
  }
  const a = main.querySelector("#rlAdd");
  if (a) a.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(a).entries());
    if (String(f.evidence || "").trim().length < 5) return A.toast("Say why");
    if (record({ vendor_id: v.id, line_id: null, reason: f.reason, points: Number(f.points), evidence: f.evidence.trim() })) redraw();
  });
}

/* ---------- On a project line: shortcuts to record a deduction ---------- */
const linePanel = {
  render(l) {
    const vid = PROJECTS.lineVendor(l); if (!vid) return "";
    const p = points(vid);
    const go = (reason, label) => `<a class="btn btn-sm" href="#/ops/reliability?v=${vid}&line=${l.id}&reason=${reason}">${label}</a>`;
    const acts = [l.status === "declined" ? go("inaccurate_availability", "Declined on free days — record") : "", ["accepted", "completed"].includes(l.status) ? go("failed_after_confirming", "Supplier failed — record") : ""].filter(Boolean).join(" ");
    return `<div class="prj-sub"><h3>Supplier reliability</h3><p class="small" style="margin:0 0 8px">${meter(p)} <span class="mono">${p}/${START}</span> <span class="tag ${standing(p)[1]}">${standing(p)[0]}</span></p>${acts}</div>`;
  }
};

/* ---------- Supplier studio → Reliability ---------- */
function portalPage(main, v) {
  A.setTitle("Reliability");
  const p = points(v.id), st = standing(p);
  main.innerHTML = `<div class="pt-head"><div><h1>Reliability</h1><p>Every supplier starts with ${START} points. Clients see reliable suppliers first.</p></div></div>
    ${p <= SUSPEND_AT ? `<div class="banner" style="margin-bottom:16px">Your account is suspended: your listings are hidden and One Click can't offer you jobs. Contact One Click to ask for a review.</div>` : ""}
    <div class="pt-card rl-score"><b class="mono">${p}</b><span>of ${START} points</span>${meter(p)}<span class="tag ${st[1]}">${st[0]}</span></div>
    <section class="pt-card" style="margin-top:16px"><div class="pt-card-h"><div><h2>How points work</h2></div></div>
      ${rules()}</section>
    <section class="pt-card" style="margin-top:16px"><div class="pt-card-h"><div><h2>If you disagree with a change</h2></div></div>
      <ol class="rl-rules"><li>Open the job it is about from the history below and message us there. Say what happened and add photos or messages if you have them.</li><li>An admin checks your message against the evidence.</li><li>If the change was wrong, the points come back and the history shows why.</li></ol></section>
    <section class="pt-card" style="margin-top:16px"><div class="pt-card-h"><div><h2>History</h2><span>${events(v.id).length} changes</span></div></div>
      ${events(v.id).map((e) => `<div class="rl-ev"><span class="mono ${e.points < 0 ? "rl-neg" : "rl-pos"}">${e.points > 0 ? "+" : ""}${e.points}</span><div><b>${esc(REASON[e.reason])}</b> · <span class="muted small">${A.fmtDate(String(e.created_at).slice(0, 10))}</span><div class="small">${esc(e.evidence)}</div>${e.line_id && e.points < 0 ? `<a class="small" href="#/portal/jobs/${e.line_id}">Ask for a review</a>` : ""}</div></div>`).join("") || `<div class="pt-empty">No changes. Keep it up.</div>`}</section>`;
}

function init(api) {
  A = api;
  MARKET.hooks.rank = (vid) => points(vid);
  MARKET.hooks.bookable = (vid) => !suspended(vid);
  PROJECTS.offerChecks.push((l) => (suspended(PROJECTS.lineVendor(l)) ? `This supplier is suspended (${SUSPEND_AT} reliability points or fewer). An admin can reinstate them.` : ""));
  PROJECTS.linePanels.push(linePanel);
  A.opsTabs.push({ key: "reliability", label: "Reliability", count: () => (DB.isStaff() ? MARKET.api.getVendors().filter((v) => suspended(v.id)).length || null : null), render: opsPage });
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>`;
  const at = MARKET.hooks.portalTabs.findIndex((t) => t.key === "calendar");
  MARKET.hooks.portalTabs.splice(at + 1, 0, { key: "reliability", label: "Reliability", icon, count: (v) => (suspended(v.id) ? "!" : null), render: portalPage });
}
return { init, points, suspended, standing, mount, START, SUSPEND_AT };
})();
