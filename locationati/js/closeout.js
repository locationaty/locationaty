/* Project closeout (brief §07, Stage 3 acceptance): one place on a project that shows, job by job,
   the arrival proof, the location's before/after condition reports, any damage, the client's
   payment and each supplier's settlement, and whether anything is still open before the project
   can be closed. Nothing is stored here: it reads what the field and finance modules keep. */

window.CLOSEOUT = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const live = (l) => ["accepted", "completed"].includes(l.status);

/* What's still open on a project, in words. */
function openItems(p) {
  const ls = PROJECTS.linesOf(p.id).filter(live), out = [];
  const m = INVOICES.money(p.id);
  ls.forEach((l) => {
    const n = PROJECTS.lineName(l);
    if (CHECKINS.isField(l) && ["late", "absent", "no_checkin"].includes(CHECKINS.status(l))) out.push(`${n}: no arrival check-in`);
    if (INSPECT.isSite(l)) {
      const s = INSPECT.summary(l);
      if (!s.beforeDone) out.push(`${n}: before report not submitted`);
      else if (!s.afterDone && Date.now() >= Date.parse(l.ends_at)) out.push(`${n}: after report not submitted`);
      if (s.openDamage) out.push(`${n}: ${s.openDamage} open damage report${s.openDamage > 1 ? "s" : ""}`);
    }
    if (l.status !== "completed" && Date.now() >= Date.parse(l.ends_at)) out.push(`${n}: not marked done`);
    const st = PAYOUTS.state(l);
    if (!["paid", "nothing"].includes(st)) out.push(`${n}: supplier not paid yet`);
  });
  if (!m.invoiced) out.push("Client not invoiced yet");
  else if (!m.clientPaid) out.push("Client hasn't paid everything invoiced");
  return out;
}

function arrivalCell(l) {
  if (!CHECKINS.isField(l)) return `<span class="muted small">—</span>`;
  const c = CHECKINS.checkinOf(l.id);
  return `<div class="co-cell">${c && c.photo_path ? EVIDENCE.media(c.photo_path, "Arrival photo", "ev co-thumb") : ""}<div>${CHECKINS.tag(CHECKINS.status(l))}${c ? `<div class="muted small">${CHECKINS.stamp(c.created_at)}</div>` : ""}</div></div>`;
}
function siteCell(l) {
  if (!INSPECT.isSite(l)) return `<span class="muted small">—</span>`;
  const s = INSPECT.summary(l);
  const pics = (r) => (r ? DB.all("inspection_items", (x) => x.inspection_id === r.id && x.media_path).slice(0, 3).map((x) => EVIDENCE.media(x.media_path, x.area, "ev co-thumb")).join("") : "");
  const one = (label, r, done) => `<div class="co-cell"><span class="small co-lbl">${label}</span><div class="co-pics">${pics(r)}</div><div class="small">${done ? `<span class="tag green">Submitted</span>` : r ? `<span class="tag amber">In progress</span>` : `<span class="tag">Not started</span>`}</div></div>`;
  return `${one("Before", s.before, s.beforeDone)}${one("After", s.after, s.afterDone)}${s.worse ? `<div class="small">${s.worse} area${s.worse > 1 ? "s" : ""} worse after</div>` : ""}`;
}
function damageCell(l) {
  const ds = DB.all("damage_reports", (d) => d.line_id === l.id);
  if (!ds.length) return INSPECT.isSite(l) ? `<span class="small">None</span>` : `<span class="muted small">—</span>`;
  return ds.map((d) => `<div class="small">${esc(d.area || d.description || "Damage")} <span class="tag ${INSPECT.DSTATUS[d.status][1]}">${INSPECT.DSTATUS[d.status][0]}</span></div>`).join("");
}

const projectPanel = {
  render(p) {
    if (!["confirmed", "completed"].includes(p.status)) return "";
    const ls = PROJECTS.linesOf(p.id).filter(live); if (!ls.length) return "";
    const m = INVOICES.money(p.id), open = openItems(p);
    const client = !m.invoiced ? `<span class="tag">Not invoiced</span>` : m.clientPaid ? `<span class="tag green">Client paid</span>` : m.overdue ? `<span class="tag red">Client overdue</span>` : `<span class="tag amber">${INVOICES.sar(m.outstanding)} to collect</span>`;
    return `<section class="box" id="coPrj" style="margin-top:16px"><div class="box-h"><h2>Closeout</h2><span>${client} ${open.length ? `<span class="tag amber">${open.length} open</span>` : `<span class="tag green">All settled</span>`}</span></div>
      <div style="overflow-x:auto"><table class="dtable co-table"><thead><tr><th>Service</th><th>Arrival proof</th><th>Location before / after</th><th>Damage</th><th>Supplier payment</th></tr></thead><tbody>
        ${ls.map((l) => { const f = PAYOUTS.facts(l); return `<tr><td><a href="#/ops/projects/${p.id}?line=${l.id}">${esc(PROJECTS.lineName(l))}</a><div class="muted small">${PROJECTS.L_STATUS[l.status] ? PROJECTS.L_STATUS[l.status][0] : l.status}</div></td>
          <td>${arrivalCell(l)}</td><td>${siteCell(l)}</td><td>${damageCell(l)}</td>
          <td>${PAYOUTS.tag(PAYOUTS.state(l))}<div class="muted small mono">${INVOICES.sar(f.paid)} / ${INVOICES.sar(f.due)}</div></td></tr>`; }).join("")}
      </tbody></table></div>
      ${open.length ? `<div class="co-open"><b class="small">Before closing</b><ul>${open.map((x) => `<li class="small">${esc(x)}</li>`).join("")}</ul></div>` : ""}</section>`;
  },
  wire(main) { EVIDENCE.hydrate(main.querySelector("#coPrj") || main); }
};

function init(api) {
  A = api;
  PROJECTS.projectPanels.unshift(projectPanel);   // first under the services: the project at a glance
}
return { init, openItems };
})();
