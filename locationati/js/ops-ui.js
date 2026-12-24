/* Ops dashboard screens: sidebar, Today, Leads, Requests, Listings and Calendar, plus the
   "where am I" strip on each page (OPS.guide). Loaded before app.js; app.js calls OPS.init() with
   its helpers and OPS.render() for these tabs. */

window.OPS = (() => {
"use strict";
let A;

/* ---------- What each page is for, and where it sits in the flow ---------- */
const FLOWS = {
  properties: ["Properties", [["sourcing", "Sourcing"], ["outreach", "Outreach"], ["inventory", "Listings"]]],
  clients: ["Clients", [["leads", "Leads"], ["projects", "Projects"], ["field", "Field"], ["calendar", "Calendar"]]]
};
const PURPOSE = {
  sourcing: ["properties", "Finding new properties to list. Clients who want to book are in Leads."],
  outreach: ["properties", "Messages to property owners found in Sourcing. Messages to clients are not sent from here."],
  inventory: ["properties", "Properties we have agreed with the owner, checked and published on the site."],
  leads: ["clients", "Clients asking to book, up to the quote. A won lead becomes a project."],
  projects: ["clients", "Confirmed work with a client. Each project holds the supplier jobs, and their dates show in the Calendar."]
};
function guide(key) {
  const [flow, text] = PURPOSE[key];
  const [name, steps] = FLOWS[flow];
  return `<div class="og"><p>${text}</p><nav class="og-flow" aria-label="${name}"><span class="og-n">${name}</span>${steps.map(([k, lb]) => `<a href="#/ops/${k}" ${k === key ? 'class="on" aria-current="page"' : ""}>${lb}</a>`).join('<i aria-hidden="true"></i>')}</nav></div>`;
}


const esc = (x) => A.esc(x);
const $ = (q, r) => A.$(q, r), $$ = (q, r) => A.$$(q, r);
const demo = () => !(window.LIVE && LIVE.enabled);
const DAY = 864e5;
const plus = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);
const longDay = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortDay = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const params = () => new URLSearchParams(location.hash.split("?")[1] || "");
const CLOSED = ["Won", "Lost"];

/* ---------- Sidebar ---------- */
const GROUPS = [
  ["", ["today"]],
  ["Clients", ["leads", "requests", "projects", "calendar", "field"]],
  ["Properties", ["sourcing", "outreach", "inventory"]],
  ["Suppliers", ["market", "verification", "agreements"]],
  ["Business", ["finance", "settings"]]
];
const UNDER = { reliability: "market", capture: "inventory", listing: "inventory" };   // pages opened from another page keep that one highlighted
function sidebar(tab, tabs) {
  const left = new Map(tabs.map((t) => [t[0], t]));
  left.delete("reliability");
  const on = UNDER[tab] || tab;
  const row = ([k, lb, n]) => `<a href="#/ops/${k}" class="${on === k ? "on" : ""}" ${on === k ? 'aria-current="page"' : ""}><span>${lb}</span>${n ? `<span class="n">${n}</span>` : ""}</a>`;
  const out = GROUPS.map(([name, keys]) => { const rows = keys.map((k) => { const t = left.get(k); left.delete(k); return t ? row(t) : ""; }).join(""); return rows && `${name ? `<div class="og-h">${name}</div>` : ""}${rows}`; }).join("");
  const apps = [["#/crew/field", "Scout app"], ...(window.INSPECT ? [["#/crew/site", "Location manager"]] : []), ["#/crew", "Crew & talent"], ["#/portal", "Supplier portal"], ["#/", "Public site"]];
  return out + [...left.values()].map(row).join("") + `<details class="og-apps"><summary>Open apps</summary>${apps.map(([h, lb]) => `<a href="${h}" target="_blank" rel="noopener"><span>${esc(lb)}</span><span aria-hidden="true">↗</span></a>`).join("")}</details>`;
}

/* ---------- Everything with a date: visits, jobs and holds ---------- */
const KIND = { hold: ["Hold", "amber"], confirmed: ["Confirmed", "green"], cancelled: ["Cancelled", "red"] };
function events(from, to) {
  const out = [];
  if (demo()) SCHEDULE.forEach((s) => out.push({ from: s.on, to: s.on, time: s.time, kind: "confirmed", title: s.what, sub: s.where, who: s.who }));
  if (demo()) out.push({ ...demoHold(), kind: "hold", title: "Location hold", sub: "LOC-0163, Sadu Productions", who: "" });
  if (window.PROJECTS && DB.isStaff()) {
    const map = { offered: "hold", accepted: "confirmed", completed: "confirmed", declined: "cancelled", cancelled: "cancelled" };
    DB.all("project_lines", (l) => map[l.status]).forEach((l) => out.push({ from: PROJECTS.riyDay(l.starts_at), to: PROJECTS.riyDay(new Date(Date.parse(l.ends_at) - 1000).toISOString()), time: PROJECTS.fmtTime ? new Date(l.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }) : "", kind: map[l.status], title: PROJECTS.lineName(l), sub: PROJECTS.projectTitle(l), who: (MARKET.api.vendorOf(PROJECTS.lineVendor(l)) || {}).company || "", href: `#/ops/projects/${l.project_id}?line=${l.id}` }));
    DB.all("availability_blocks", (b) => b.kind === "tentative").forEach((b) => { const it = b.item_id && MARKET.api.itemOf(b.item_id), loc = b.location_id && DB.get("locations", b.location_id); out.push({ from: b.starts_on, to: b.ends_on, time: "", kind: "hold", title: it ? it.title : loc ? loc.name : "Hold", sub: b.note || "", who: it ? (MARKET.api.vendorOf(it.vendor) || {}).company || "" : "", href: b.location_id ? `#/ops/sourcing/${b.location_id}` : "" }); });
  }
  return out.filter((e) => e.from <= to && e.to >= from).sort((a, b) => a.from.localeCompare(b.from) || a.time.localeCompare(b.time));
}
/* One row per project and day, however many suppliers it has. */
function byProject(list, day) {
  const out = [], seen = new Map();
  [...list].sort((a, b) => (a.from < day) - (b.from < day) || a.time.localeCompare(b.time)).forEach((e) => {
    const id = e.href && (e.href.match(/projects\/([^?]+)/) || [])[1]; if (!id) return out.push(e);
    if (seen.has(id)) return seen.get(id).jobs.push(e.title);
    const g = { ...e, title: e.sub, jobs: [e.title], href: `#/ops/projects/${id}` }; seen.set(id, g); out.push(g);
  });
  return out.map((g) => (g.jobs ? { ...g, sub: g.jobs.slice(0, 2).join(" · ") + (g.jobs.length > 2 ? ` · +${g.jobs.length - 2} more` : ""), who: "" } : g));
}
const demoHold = () => { const l = A.getLeads().find((x) => x.ref === "LCN-2610-4817"); const [a, b] = String((l || {}).dates || "").split(" → "); return { from: a || A.TODAY, to: b || a || A.TODAY }; };
const range = (e) => (e.from === e.to ? shortDay(e.from) : `${shortDay(e.from)} – ${shortDay(e.to)}`);

/* ---------- Money waiting on someone ---------- */
function money() {
  const rows = [];
  if (window.INVOICES && window.PAYOUTS && DB.isStaff()) {
    DB.all("invoices").forEach((i) => { const st = INVOICES.status(i); if (["overdue", "to_refund"].includes(st)) rows.push({ late: st === "overdue", t: st === "overdue" ? "Invoice overdue" : "Refund to send", s: `${i.id} · due ${A.fmtDate(i.due_on)}`, amt: Math.abs(INVOICES.total(i) - INVOICES.paid(i)), href: `#/ops/projects/${i.project_id}` }); });
    DB.all("project_lines", (l) => l.status === "completed" && PAYOUTS.state(l) === "ready").forEach((l) => rows.push({ t: "Supplier to pay", s: `${PROJECTS.lineName(l)}, ${(MARKET.api.vendorOf(PROJECTS.lineVendor(l)) || {}).company || "location owner"}`, amt: PAYOUTS.due(l) - PAYOUTS.paid(l.id), href: "#/ops/finance" }));
  }
  if (demo()) rows.push({ t: "Deposit to refund", s: "LOC-0171, Studio Najd, handover report clean", amt: 8000 }, { t: "Owner payout due", s: "LOC-0171, Warehouse 4", amt: 6800 });
  return rows;
}

/* ---------- Today ---------- */
function today(main, { due, unassigned, inv }) {
  const T = A.TODAY, leads = A.getLeads();
  const review = inv.filter((r) => r.status === "In review"), quotes = leads.filter((l) => l.approval === "pending");
  const week = events(T, plus(T, 6)).filter((e) => e.kind === "confirmed"), holds = events(T, plus(T, 30)).filter((e) => e.kind === "hold"), cash = money();
  const approvals = quotes.length + review.length + (demo() ? 1 : 0);
  const late = (l) => A.daysBetween(l.due, T);
  const stat = (href, n, label, warn) => `<a class="stat ${warn && n ? "warn" : ""}" href="${href}"><b>${n}</b><span>${label}</span></a>`;
  const none = (t) => `<div class="td-none">${t}</div>`;
  const sec = (id, title, side, body) => `<section class="box td-sec" id="${id}"><div class="box-h"><h2>${title}</h2>${side}</div>${body}</section>`;
  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => plus(T, n)).map((d) => [d, byProject(week.filter((e) => e.from <= d && e.to >= d), d)]).filter(([, l]) => l.length), booked = new Set(days.flatMap(([, l]) => l.map((e) => e.href || e.title + e.from))).size;
  main.innerHTML = `
    <div class="ops-top"><div><h1>Today</h1><div class="muted">${longDay(T)}</div></div><a class="btn btn-sm btn-ink" href="#/ops/leads">All leads</a></div>
    <div class="stats td-stats">
      ${stat("#today-q", due.length, "Follow-ups due", due.some((l) => l.due < T))}
      ${stat("#approvals", approvals, "Waiting for approval", true)}
      ${stat("#td-week", booked, "Next 7 days")}
      ${stat("#td-holds", holds.length, "Holds")}
      ${stat("#td-money", cash.length, "Money to settle", cash.some((c) => c.late))}
      ${stat("#/ops/leads?owner=none", unassigned, "Unassigned inquiries", true)}
    </div>
    <div class="ops-cols">
      <div class="td-col">
        ${sec("today-q", "My follow-ups", `<span class="muted small">Due today or overdue</span>`, due.length ? [...due].sort((a, b) => a.due.localeCompare(b.due)).map((l) => `<div class="qrow"><span class="pri ${!l.owner || late(l) > 0 ? "high" : "med"}"></span><div style="min-width:0"><div class="t">${esc(l.next)}</div><div class="s">${esc(l.company)} · <span class="mono">${l.ref}</span> · ${esc(l.owner || "Nobody assigned")}</div></div><div class="td-act">${late(l) > 0 ? `<span class="tag red">${late(l)}d overdue</span>` : `<span class="tag amber">Today</span>`}<a class="btn btn-sm" href="#/ops/leads?q=${encodeURIComponent(l.ref)}">View</a></div></div>`).join("") : none("Nothing due. You're up to date."))}
        ${sec("approvals", "Waiting for approval", `<span class="muted small">Only admins can approve</span>`, `
          ${demo() ? `<div class="qrow"><span class="pri high"></span><div style="min-width:0"><div class="t">Quote below the 20% margin</div><div class="s">Sadu Productions · <span class="mono">LCN-2610-4817</span> · 14% margin, asked by Noura</div></div><div class="td-act"><button class="btn btn-sm" type="button" data-toast="Quote sent back to Noura with a note">Decline</button><button class="btn btn-sm btn-ink" type="button" data-toast="Approved — Noura can send the quote">Approve</button></div></div>` : ""}
          ${quotes.map((l) => `<div class="qrow"><span class="pri high"></span><div style="min-width:0"><div class="t">Quote below the 20% margin</div><div class="s">${esc(l.company)} · <span class="mono">${l.ref}</span></div></div><div class="td-act"><button class="btn btn-sm btn-ink" type="button" data-approve="${l.ref}">Approve</button></div></div>`).join("")}
          ${review.map((r) => `<div class="qrow"><span class="pri med"></span><div style="min-width:0"><div class="t">Publish ${esc(r.name)}</div><div class="s"><span class="mono">${r.id}</span> · ${r.completeness}% complete</div></div><div class="td-act"><a class="btn btn-sm" href="#/ops/listing/${r.id}?step=preview">Review</a><button class="btn btn-sm btn-ink" type="button" data-publish="${r.id}">Publish</button></div></div>`).join("")}
          ${approvals ? "" : none("Nothing waiting for you.")}`)}
        ${sec("td-holds", "Holds", `<span class="muted small">Next 30 days, not confirmed yet</span>`, holds.map((e) => `<div class="qrow"><span class="pri med"></span><div style="min-width:0"><div class="t">${e.href ? `<a href="${e.href}">${esc(e.title)}</a>` : esc(e.title)}</div><div class="s">${esc([e.sub, e.who].filter(Boolean).join(" · "))}</div></div><span class="small">${range(e)}</span></div>`).join("") || none("No open holds."))}
        ${sec("td-money", "Money", `<a class="small" href="#/ops/finance">Finance</a>`, cash.map((c) => `<div class="qrow"><span class="pri ${c.late ? "high" : ""}"></span><div style="min-width:0"><div class="t">${c.href ? `<a href="${c.href}">${c.t}</a>` : c.t}</div><div class="s">${esc(c.s)}</div></div><span class="mono">${A.fmtSAR(c.amt)}</span></div>`).join("") || none("Nothing to collect or pay out."))}
      </div>
      <div class="td-col">
        ${sec("td-week", "Next 7 days", `<a class="small" href="#/ops/calendar">Calendar</a>`, days.length ? days.map(([d, l]) => `<div class="td-day"><div class="td-date">${d === T ? "Today" : shortDay(d)}</div><div>${l.map((e) => `<div class="td-ev"><span class="mono">${e.from < d ? "" : e.time}</span><div>${e.href ? `<a href="${e.href}">${esc(e.title)}</a>` : `<b>${esc(e.title)}</b>`}<div class="muted small">${esc([e.sub, e.who].filter(Boolean).join(" · "))}</div></div></div>`).join("")}</div></div>`).join("") : none("Nothing booked this week."))}
      </div>
    </div>`;
  main.onclick = (e) => {
    const jump = e.target.closest('a[href^="#"]:not([href^="#/"])');   // jump links on this page, not routes
    if (jump) { e.preventDefault(); const t = $(jump.getAttribute("href")); if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); } return; }
    const b = e.target.closest("[data-toast],[data-publish],[data-approve]"); if (!b) return;
    if (b.dataset.publish) { if (!A.publishDraft(b.dataset.publish)) return; A.toast("Published — now live on the site"); }
    if (b.dataset.approve) { const L = A.getLeads(), x = L.find((l) => l.ref === b.dataset.approve); x.approval = "approved"; x.stage = "Quote sent"; A.saveLeads(L); A.toast("Quote approved and marked sent"); }
    if (b.dataset.toast) A.toast(b.dataset.toast);
    const row = b.closest(".qrow"); row.style.opacity = .4; $$("button, a", row).forEach((x) => { x.disabled = true; x.style.pointerEvents = "none"; });
  };
}

/* ---------- Leads ---------- */
function leadCard(l) {
  const late = l.due && l.due < A.TODAY && !CLOSED.includes(l.stage);
  const act = l.project ? `<a class="btn btn-sm" href="#/ops/projects${l.project === "new" ? "" : "/" + esc(l.project)}">Open project</a>`
    : l.stage === "Lost" ? "" : ["Quote sent", "Won"].includes(l.stage) ? `<button class="btn btn-sm btn-ink" type="button" data-convert="${l.ref}">Convert to project</button>`
    : l.locations.length ? `<button class="btn btn-sm" type="button" data-quote="${l.ref}">Draft quote</button>` : "";
  return `<article class="kcard ${l.fresh ? "fresh" : ""}" draggable="true" data-card="${l.ref}">
    <div class="ld-top"><span class="ref">${l.ref}</span><span class="tag ${l.type === "Brief" ? "teal" : l.type === "Owner lead" ? "amber" : ""}">${esc(l.type)}</span></div>
    <div class="co">${esc(l.company)}</div>
    <div class="muted">${esc([l.name, l.production !== "—" && l.production, l.crew && `${l.crew} crew`].filter(Boolean).join(" · "))}</div>
    <div class="muted">${esc(l.dates)}</div>
    <div class="nx">${esc(l.next)} ${late ? `<span class="tag red">Overdue</span>` : ""}${l.approval === "pending" ? ` <span class="tag amber">Awaiting approval</span>` : ""}</div>
    ${l.notes ? `<details class="ld-notes"><summary>Notes</summary>${esc(l.notes)}</details>` : ""}
    <div class="row"><select data-ref="${l.ref}" data-f="owner" aria-label="Owner: ${l.ref}"><option value="">Unassigned</option>${STAFF.map((x) => `<option ${l.owner === x ? "selected" : ""}>${x}</option>`).join("")}</select>
      <select data-ref="${l.ref}" data-f="stage" aria-label="Stage: ${l.ref}">${A.STAGES.map((x) => `<option ${l.stage === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
    ${act ? `<div class="ld-act">${act}</div>` : ""}
  </article>`;
}
function leadsPage(main) {
  const p = params(), pick = (p.get("stage") || "").split(",").filter((x) => A.STAGES.includes(x)), q = (p.get("q") || "").toLowerCase(), who = p.get("owner") || "";
  const all = A.getLeads();
  const base = all.filter((l) => (!who || (who === "none" ? !l.owner && l.stage !== "Lost" : l.owner === who)) && (!q || [l.ref, l.company, l.name, l.production, l.type, l.notes, ...l.locations].join(" ").toLowerCase().includes(q)));
  const url = (o) => { const u = new URLSearchParams(Object.entries({ stage: pick.join(","), q: p.get("q") || "", owner: who, ...o }).filter(([, v]) => v)); return "#/ops/leads" + ([...u].length ? "?" + u : ""); };
  const cols = pick.length ? pick : A.STAGES;
  main.innerHTML = `
    <div class="ops-top"><div><h1>Leads</h1><div class="muted">${all.filter((l) => !CLOSED.includes(l.stage)).length} open · new inquiries from the website land in New</div>${guide("leads")}</div>
      <button class="btn btn-sm" type="button" id="csv">Copy as CSV</button></div>
    <div class="ld-stages" role="group" aria-label="Show stages"><a class="ld-st ${pick.length ? "" : "on"}" role="button" aria-pressed="${!pick.length}" href="${url({ stage: "" })}"><b>${base.length}</b><span>All</span></a>${A.STAGES.map((s) => { const on = pick.includes(s); return `<a class="ld-st ${on ? "on" : ""}" role="button" aria-pressed="${on}" href="${url({ stage: (on ? pick.filter((x) => x !== s) : A.STAGES.filter((x) => pick.includes(x) || x === s)).join(",") })}"><b>${base.filter((l) => l.stage === s).length}</b><span>${s}</span></a>`; }).join("")}</div>
    <form class="src-tools ld-tools" id="ldF" role="search"><input type="search" name="q" value="${esc(p.get("q") || "")}" placeholder="Search company, name or reference" aria-label="Search leads"><select name="owner" aria-label="Owner"><option value="">Anyone</option><option value="none" ${who === "none" ? "selected" : ""}>Unassigned</option>${STAFF.map((s) => `<option ${who === s ? "selected" : ""}>${s}</option>`).join("")}</select></form>
    <div class="kanban ld-board ${pick.length === 1 ? "one" : ""}">${cols.map((s) => { const col = base.filter((l) => l.stage === s); return `<section class="kcol" aria-label="${s}" data-col="${s}"><h3>${s}<span class="mono muted">${col.length}</span></h3><div class="ld-cards">${col.map(leadCard).join("")}</div></section>`; }).join("")}</div>`;
  const redraw = () => { const b = $(".ld-board", main), x = b ? b.scrollLeft : 0; leadsPage(main); const n = $(".ld-board", main); if (n) n.scrollLeft = x; };
  const move = (ref, stage) => {
    const L = A.getLeads(), x = L.find((l) => l.ref === ref); if (!x || x.stage === stage) return;
    x.stage = stage; x.fresh = false; if (stage === "Lost") x.next = "Lost — add reason"; if (stage === "Won" && !x.project) x.next = "Convert to project";
    A.saveLeads(L); A.toast(`${ref} moved to ${stage}`); redraw();
  };
  const f = $("#ldF", main);
  f.addEventListener("submit", (e) => { e.preventDefault(); A.goQuiet(url({ q: f.q.value.trim(), owner: f.owner.value })); });
  f.owner.addEventListener("change", () => f.requestSubmit());
  main.onchange = (e) => {
    const sel = e.target.closest("select[data-ref]"); if (!sel) return;
    if (sel.dataset.f === "stage") return move(sel.dataset.ref, sel.value);
    const L = A.getLeads(), x = L.find((l) => l.ref === sel.dataset.ref);
    x.owner = sel.value || null; if (x.next === "Assign and reply") x.next = "First reply";
    A.saveLeads(L); A.toast(sel.value ? `Assigned to ${sel.value}` : "Unassigned"); redraw();
  };
  main.onclick = (e) => {
    const st = e.target.closest(".ld-st"); if (st) { e.preventDefault(); A.goQuiet(st.getAttribute("href")); return; }
    const qt = e.target.closest("[data-quote]"); if (qt) return A.quoteModal(qt.dataset.quote, redraw);
    const cv = e.target.closest("[data-convert]"); if (cv) return convert(cv.dataset.convert);
    if (e.target.id === "csv") A.copyLeads();
  };
  // Drag a card to another stage; the Stage menu on each card does the same without a mouse.
  main.ondragstart = (e) => { const c = e.target.closest && e.target.closest("[data-card]"); if (c) { e.dataTransfer.setData("text/plain", c.dataset.card); e.dataTransfer.effectAllowed = "move"; } };
  main.ondragover = (e) => { const c = e.target.closest("[data-col]"); if (!c) return; e.preventDefault(); $$("[data-col]", main).forEach((x) => x.classList.toggle("drop", x === c)); };
  main.ondragend = () => $$(".drop", main).forEach((x) => x.classList.remove("drop"));
  main.ondrop = (e) => { const c = e.target.closest("[data-col]"); if (!c) return; e.preventDefault(); $$(".drop", main).forEach((x) => x.classList.remove("drop")); move(e.dataTransfer.getData("text/plain"), c.dataset.col); };
}
/* A won lead becomes a project. The client and brief carry over; jobs added to the project show in the Calendar. */
function convert(ref) {
  const l = A.getLeads().find((x) => x.ref === ref); if (!l) return;
  const isReq = MARKET.api.getReqs().some((r) => r.ref === ref);
  PROJECTS.newProject({
    title: [l.production !== "—" && l.production, l.company].filter(Boolean).join(", "), client_name: l.name, client_company: l.company === "Independent" ? "" : l.company, client_contact: l.phone || l.email || "",
    request_ref: isReq ? ref : "", notes: [`From lead ${ref}.`, l.dates && `Dates: ${l.dates}.`, l.crew && `Crew: ${l.crew}.`, l.locations.length && `Locations: ${l.locations.join(", ")}.`, l.notes].filter(Boolean).join(" "),
    done(project) { const L = A.getLeads(), x = L.find((y) => y.ref === ref); if (!x) return; x.stage = "Won"; x.fresh = false; x.next = "Project created"; x.due = null; x.project = project || "new"; A.saveLeads(L); }
  });
}

/* ---------- Requests: every marketplace request, from supplier answer to project ---------- */
const RQ = [["new", "Waiting on supplier"], ["ok", "Available"], ["no", "Not available"], ["project", "In a project"]];
function reqState(r, used) { return used.has(r.ref) ? "project" : r.status === "Accepted" ? "ok" : r.status === "Declined" ? "no" : "new"; }
function requestsPage(main) {
  if (!demo() && !LIVE.isAdmin()) return MARKET.opsAdminGate(main, { title: "Requests", after: () => requestsPage(main) });
  const p = params(), s = RQ.some(([k]) => k === p.get("s")) ? p.get("s") : "", v = p.get("v") || "", text = (p.get("q") || "").toLowerCase();
  const prj = new Map(DB.all("projects").filter((x) => x.request_ref).map((x) => [x.request_ref, x.id])), used = new Set(prj.keys());
  const M = MARKET.api, all = M.getReqs().map((r) => ({ r, st: reqState(r, used), it: M.itemOf(r.item), v: M.vendorOf(r.vendor) }));
  const base = all.filter((x) => (!v || x.r.vendor === v) && (!text || [x.r.ref, x.r.name, x.r.company, x.it && x.it.title, x.v && x.v.company].join(" ").toLowerCase().includes(text)));
  const url = (o) => { const u = new URLSearchParams(Object.entries({ s, v, q: p.get("q") || "", ...o }).filter(([, x]) => x)); return "#/ops/requests" + ([...u].length ? "?" + u : ""); };
  const price = (x) => (x.r.status === "Accepted" && x.r.quote != null && x.r.quote !== "" ? A.fmtSAR(+x.r.quote) : "");
  const cls = { new: "amber", ok: "green", no: "red", project: "teal" };
  main.innerHTML = `<div class="ops-top"><div><h1>Requests</h1><div class="muted">${all.length} booking requests from the marketplace, all suppliers</div></div></div>
    <div class="ld-stages" role="group" aria-label="Show"><a class="ld-st ${s ? "" : "on"}" role="button" aria-pressed="${!s}" href="${url({ s: "" })}"><b>${base.length}</b><span>All</span></a>${RQ.map(([k, lb]) => `<a class="ld-st ${s === k ? "on" : ""}" role="button" aria-pressed="${s === k}" href="${url({ s: k })}"><b>${base.filter((x) => x.st === k).length}</b><span>${lb}</span></a>`).join("")}</div>
    <form class="src-tools ld-tools" id="rqF" role="search"><input type="search" name="q" value="${esc(p.get("q") || "")}" placeholder="Search client, listing or reference" aria-label="Search requests"><select name="v" aria-label="Supplier"><option value="">All suppliers</option>${M.getVendors().map((x) => `<option value="${x.id}" ${v === x.id ? "selected" : ""}>${esc(x.company)}</option>`).join("")}</select></form>
    <div class="box" style="overflow-x:auto"><table class="dtable"><thead><tr><th>Request</th><th>Client</th><th>Supplier</th><th>Dates</th><th>Status</th><th></th></tr></thead><tbody>
      ${base.filter((x) => !s || x.st === s).map((x) => `<tr><td><b style="font-weight:500">${esc(x.it ? x.it.title : x.r.item)}</b>${x.r.qty > 1 ? ` ×${x.r.qty}` : ""}<div class="small muted mono">${x.r.ref}</div></td><td>${esc(x.r.company)}<div class="small muted">${esc(x.r.name)}</div></td><td>${x.v ? `<a href="#/ops/market/${x.v.id}">${esc(x.v.company)}</a>` : "—"}</td><td>${A.fmtDate(x.r.from)}${x.r.to && x.r.to !== x.r.from ? ` – ${A.fmtDate(x.r.to)}` : ""}</td><td><span class="tag ${cls[x.st]}">${RQ.find(([k]) => k === x.st)[1]}</span>${price(x) ? `<div class="mono small">${price(x)}</div>` : ""}${x.r.answerNote ? `<div class="small muted rq-note">“${esc(x.r.answerNote)}”</div>` : ""}</td><td>${x.st === "project" ? `<a class="small" href="#/ops/projects/${prj.get(x.r.ref)}">Open project</a>` : x.st === "ok" ? `<button class="btn btn-sm btn-ink" type="button" data-proj="${x.r.ref}">Create project</button>` : x.st === "no" ? `<a class="small" href="#/market/${x.it ? x.it.cat : ""}?on=${x.r.from}" target="_blank" rel="noopener">Find another ↗</a>` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">No requests here.</td></tr>`}
    </tbody></table></div>`;
  const f = $("#rqF", main);
  f.addEventListener("submit", (e) => { e.preventDefault(); A.goQuiet(url({ q: f.q.value.trim(), v: f.v.value })); });
  f.v.addEventListener("change", () => f.requestSubmit());
  main.onclick = (e) => {
    const st = e.target.closest(".ld-st"); if (st) { e.preventDefault(); A.goQuiet(st.getAttribute("href")); return; }
    const b = e.target.closest("[data-proj]"); if (!b) return;
    const r = M.getReqs().find((x) => x.ref === b.dataset.proj), it = M.itemOf(r.item);
    PROJECTS.newProject({ title: `${it ? it.title : "Booking"}, ${r.company}`, client_name: r.name, client_company: r.company === "Independent" ? "" : r.company, client_contact: r.contact || "", request_ref: r.ref, notes: r.notes || "" });
  };
}

/* ---------- Listings (was Inventory) ---------- */
const NEEDS = ["In review", "Changes pending", "Needs evidence"];
let listFilter = "Needs review";
function listings(main, inv) {
  const statuses = ["Needs review", "All", "Published", "In review", "Changes pending", "Needs evidence", "Draft", "Archived"];
  const cls = { Published: "green", "In review": "teal", "Needs evidence": "amber", "Changes pending": "amber", Draft: "", Archived: "red" };
  const inF = (r, f) => f === "All" || (f === "Needs review" ? NEEDS.includes(r.status) : r.status === f);
  const age = (r) => { const n = A.daysBetween(r.verified, A.TODAY); return n > 180 ? ["red", "Expired"] : n > 120 ? ["amber", "Due soon"] : ["green", ""]; };
  const render = () => {
    const rows = inv.filter((r) => inF(r, listFilter));
    main.innerHTML = `
      <div class="ops-top"><div><h1>Listings</h1><div class="muted">${inv.length} locations</div>${guide("inventory")}</div><a class="btn btn-sm btn-ink" href="#/ops/listing/new">New listing</a></div>
      <div class="ops-filters">${statuses.map((s) => `<button type="button" aria-pressed="${s === listFilter}" data-f="${s}">${s} <span class="mono muted">${inv.filter((r) => inF(r, s)).length}</span></button>`).join("")}</div>
      <div class="box ls-box"><table class="dtable"><thead><tr><th>Listing</th><th>Category</th><th>Status</th><th>Completeness</th><th>Last verified</th><th>Missing</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
        ${rows.map((r) => {
          const a = r.verified && age(r);
          const acts = [r.draft && [`#/ops/listing/${r.id}`, r.status === "In review" ? "Review" : "Edit"], (r.status === "Published" || r.live) && [`#/location/${r.id}`, "View live page"], r.draft && ["#/crew/field?listing=" + r.id, "Open field task"], CAPTURE.state(r.id) && [`#/ops/capture/${r.id}`, "Check field visit"]].filter(Boolean);
          return `<tr data-id="${r.id}"><td><b style="font-weight:500">${acts.length ? `<a href="${acts[0][0]}">${esc(r.name)}</a>` : esc(r.name)}</b> <span class="mono small muted">${r.id}</span><div class="small muted">${esc(r.area)}</div></td><td>${esc(r.category)}</td><td data-status><span class="tag ${cls[r.status]}">${r.status}</span>${CAPTURE.state(r.id) === "submitted" ? ` <a class="tag amber" href="#/ops/capture/${r.id}">Field visit to check</a>` : ""}</td>
          <td><span class="bar" role="img" aria-label="${r.completeness}% complete"><i class="${r.completeness < 80 ? "lo" : ""}" style="width:${r.completeness}%"></i></span><span class="mono">${r.completeness}%</span></td>
          <td>${r.verified ? `<span class="ls-v ${a[0]}">${A.fmtDate(r.verified)}</span>${a[1] ? ` <span class="tag ${a[0]}">${a[1]}</span>` : ""}` : `<span class="muted">Not yet</span>`}</td>
          <td class="small ls-miss">${r.missing.length ? r.missing.slice(0, 2).map(esc).join(", ") + (r.missing.length > 2 ? ` <span class="muted" title="${esc(r.missing.slice(2).join(", "))}">+${r.missing.length - 2} more</span>` : "") : `<span class="muted">Nothing</span>`}</td>
          <td>${acts.length ? `<details class="ls-menu"><summary aria-label="Actions: ${esc(r.name)}">…</summary><div>${acts.map(([h, lb]) => `<a href="${h}">${lb}</a>`).join("")}</div></details>` : ""}</td></tr>`;
        }).join("") || `<tr><td colspan="7" class="muted">Nothing here.</td></tr>`}
      </tbody></table></div>`;
  };
  main.onclick = (e) => {
    const f = e.target.closest("[data-f]"); if (f) { listFilter = f.dataset.f; render(); return; }
    $$(".ls-menu[open]", main).forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  };
  main.onkeydown = (e) => { if (e.key === "Escape") $$(".ls-menu[open]", main).forEach((d) => { d.open = false; d.firstElementChild.focus(); }); };
  render();
}

/* ---------- Calendar ---------- */
function calendar(main) {
  const p = params(), m = /^\d{4}-\d{2}$/.test(p.get("m") || "") ? p.get("m") : A.TODAY.slice(0, 7), only = KIND[p.get("k")] ? p.get("k") : "";
  const first = m + "-01", next = plus(plus(first, 31).slice(0, 7) + "-01", 0), last = plus(next, -1), prev = plus(first, -1).slice(0, 7);
  const start = plus(first, -((new Date(first + "T12:00:00Z").getUTCDay() + 1) % 7));   // weeks start on Saturday
  const all = events(first, last), list = all.filter((e) => !only || e.kind === only);
  const url = (o) => { const u = new URLSearchParams(Object.entries({ m, k: only, ...o }).filter(([, v]) => v)); return "#/ops/calendar?" + u; };
  const cells = []; for (let d = start; d <= last || cells.length % 7; d = plus(d, 1)) cells.push(d);
  const chip = (e) => `<${e.href ? `a href="${e.href}"` : "div"} class="oc-ev ${e.kind}" title="${esc([KIND[e.kind][0], e.title, e.sub, e.who].filter(Boolean).join(" · "))}">${e.time ? `<span class="mono">${e.time}</span> ` : ""}${esc(e.title)}</${e.href ? "a" : "div"}>`;
  const days = [...new Set(list.flatMap((e) => { const r = []; for (let d = e.from < first ? first : e.from; d <= e.to && d <= last; d = plus(d, 1)) r.push(d); return r; }))].sort();
  main.innerHTML = `<div class="ops-top"><div><h1>Calendar</h1><div class="muted">Scouts, shoots, supplier jobs and holds. Jobs come from Projects.</div></div>
      <div class="oc-nav"><a class="btn btn-sm" href="${url({ m: prev })}" aria-label="Previous month">‹</a><b>${new Date(first + "T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</b><a class="btn btn-sm" href="${url({ m: next.slice(0, 7) })}" aria-label="Next month">›</a>${m !== A.TODAY.slice(0, 7) ? `<a class="btn btn-sm" href="${url({ m: "" })}">This month</a>` : ""}</div></div>
    <div class="ld-stages" role="group" aria-label="Show"><a class="ld-st ${only ? "" : "on"}" role="button" aria-pressed="${!only}" href="${url({ k: "" })}"><b>${all.length}</b><span>All</span></a>${Object.entries(KIND).map(([k, [lb]]) => `<a class="ld-st oc-${k} ${only === k ? "on" : ""}" role="button" aria-pressed="${only === k}" href="${url({ k: only === k ? "" : k })}"><b>${all.filter((e) => e.kind === k).length}</b><span>${lb}</span></a>`).join("")}</div>
    <div class="oc-grid">${["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => `<div class="oc-w">${d}</div>`).join("")}${cells.map((d) => { const ev = d.slice(0, 7) === m ? list.filter((e) => e.from <= d && e.to >= d) : []; return `<div class="oc-d ${d.slice(0, 7) === m ? "" : "out"} ${d === A.TODAY ? "today" : ""}"><span class="oc-n">${+d.slice(8)}</span>${ev.slice(0, 3).map(chip).join("")}${ev.length > 3 ? `<details><summary>${ev.length - 3} more</summary>${ev.slice(3).map(chip).join("")}</details>` : ""}</div>`; }).join("")}</div>
    <div class="oc-list box">${days.map((d) => `<div class="td-day"><div class="td-date">${d === A.TODAY ? "Today" : shortDay(d)}</div><div>${list.filter((e) => e.from <= d && e.to >= d).map(chip).join("")}</div></div>`).join("") || `<div class="td-none">Nothing this month.</div>`}</div>`;
}

function render(tab, main, d) {
  if (tab === "leads") leadsPage(main);
  else if (tab === "requests") requestsPage(main);
  else if (tab === "inventory") listings(main, d.inv);
  else if (tab === "calendar") calendar(main);
  else if (tab === "capture") CAPTURE.check(main, d.sub || "");
  else return false;
  return true;
}
const waitingReqs = () => (demo() || LIVE.isAdmin() ? MARKET.api.getReqs().filter((r) => r.status === "New" && !DB.all("projects").some((p) => p.request_ref === r.ref)).length : 0);

function init(api) { A = api; A.opsGuide = guide; }
return { init, guide, sidebar, today, render, waitingReqs };
})();
