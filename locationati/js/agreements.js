/* Electronic agreements and acceptance log (brief §09). Suppliers accept the current supplier
   terms in Supplier studio → Agreements before they can accept a job; Ops records how each client
   accepted the booking terms before a project is confirmed. Both include non-circumvention: a
   client introduced by One Click is served through One Click on that project and for one year
   after it ends (the date is shown on the job and the project). Admins publish new versions in
   Ops → Agreements; a published version never changes. The wording is a draft for Saudi counsel.
   Tables: supabase/agreements.sql (suppliers use accept_agreement()). */

window.AGREEMENTS = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowISO = () => new Date().toISOString();
const KIND = { supplier_terms: "Supplier terms", client_booking: "Client booking terms" };
const METHOD = { in_app: "Accepted in Supplier studio", email: "Accepted by email", signed_document: "Signed copy on file" };
const YEAR = 365 * 864e5;

const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
DB.define("agreements", { own: true, order: "version", seed: () => (typeof AGREEMENTS_SEED !== "undefined" ? AGREEMENTS_SEED : []).map((a) => ({ ...a, published_at: ago(30), created_by: "ST-abdullah", created_at: ago(31) })) });
DB.define("agreement_acceptances", { own: true, order: "accepted_at", seed: () => [
  ...["V-101", "V-103", "V-104", "V-105", "V-106"].map((v, i) => ({ id: "AA-" + v, agreement_id: "AG-supplier-1", vendor_id: v, project_id: null, accepted_name: v === "V-104" ? "Saad Al-Dosari" : v === "V-101" ? "Turki Al-Harbi" : "Account owner", method: "in_app", evidence: null, user_agent: "Demo browser", recorded_by: null, accepted_at: ago(28 - i) })),
  ...["PRJ-101", "PRJ-103"].map((p) => ({ id: "AA-" + p, agreement_id: "AG-client-1", vendor_id: null, project_id: p, accepted_name: p === "PRJ-101" ? "Reem K." : "Hind M.", method: "email", evidence: "Reply to the quote email accepting the booking terms", user_agent: null, recorded_by: "ST-noura", accepted_at: ago(p === "PRJ-101" ? 5 : 12) }))
] });

/* ---------- Lookups ---------- */
const current = (kind) => DB.all("agreements", (a) => a.kind === kind && a.published_at).sort((a, b) => b.version - a.version)[0] || null;
const accepted = (kind, who) => { const c = current(kind); if (!c) return null; return DB.all("agreement_acceptances", (x) => x.agreement_id === c.id && (kind === "supplier_terms" ? x.vendor_id === who : x.project_id === who))[0] || null; };
const needsSupplier = (vid) => !!current("supplier_terms") && !accepted("supplier_terms", vid);
const needsClient = (pid) => !!current("client_booking") && !accepted("client_booking", pid);
/* Non-circumvention: one year after the project's last service ends (worked out, never stored). */
function protectedUntil(pid) {
  const ends = DB.all("project_lines", (l) => l.project_id === pid && !["cancelled", "declined", "draft"].includes(l.status)).map((l) => Date.parse(l.ends_at));
  return ends.length ? new Date(Math.max(...ends) + YEAR).toISOString().slice(0, 10) : null;
}
const stamp = (iso) => A.fmtDate(String(iso).slice(0, 10));
const bodyHTML = (a) => `<div class="ag-body">${esc(a.body).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")}</div>`;

/* ---------- Supplier studio → Agreements ---------- */
function acceptAsSupplier(a, v, name) {
  return DB.call("accept_agreement", { p_agreement: a.id, p_name: name, p_user_agent: navigator.userAgent.slice(0, 300) }, () => {
    if (accepted("supplier_terms", v.id)) return true;
    DB.insert("agreement_acceptances", { agreement_id: a.id, vendor_id: v.id, project_id: null, accepted_name: name, method: "in_app", evidence: null, user_agent: navigator.userAgent.slice(0, 300), recorded_by: null, accepted_at: nowISO() });
    return true;
  }, ["agreement_acceptances"]);
}
function portalPage(main, v) {
  A.setTitle("Agreements");
  const a = current("supplier_terms"), mine = accepted("supplier_terms", v.id);
  const past = DB.all("agreement_acceptances", (x) => x.vendor_id === v.id).sort((x, y) => String(y.accepted_at).localeCompare(String(x.accepted_at)));
  main.innerHTML = `<div class="pt-head"><div><h1>Agreements</h1><p>The terms you work with One Click under. You accept them once per version.</p></div></div>
    ${!a ? `<div class="pt-card"><p class="muted" style="margin:0">No terms to accept right now.</p></div>` : `
    ${mine ? `<div class="banner green" style="margin-bottom:16px">You accepted version ${a.version} on ${stamp(mine.accepted_at)} as ${esc(mine.accepted_name)}.</div>` : `<div class="banner" style="margin-bottom:16px">Please read and accept these terms. You can't accept new jobs until you do.</div>`}
    <section class="pt-card"><div class="pt-card-h"><div><h2>${esc(a.title)}</h2><span>Version ${a.version} · published ${stamp(a.published_at)}</span></div></div>${bodyHTML(a)}
      ${mine ? "" : `<form class="ag-accept" id="agAccept"><label class="ci-loc"><input type="checkbox" name="ok" required> I have read and accept these terms</label><input name="name" maxlength="120" required placeholder="Your full name" value="${esc(v.contact || "")}"><button class="pt-btn pt-btn-acc" type="submit">${MARKET.UI.check} Accept terms</button></form>`}</section>`}
    ${past.length ? `<section class="pt-card" style="margin-top:16px"><div class="pt-card-h"><div><h2>Your acceptances</h2></div></div>${past.map((x) => { const g = DB.get("agreements", x.agreement_id) || {}; return `<div class="small">${esc(g.title || "")} v${g.version || "?"} · ${stamp(x.accepted_at)} · ${esc(x.accepted_name)}</div>`; }).join("")}</section>` : ""}`;
  const f = main.querySelector("#agAccept");
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!f.ok.checked) return A.toast("Tick the box to confirm you've read them");
    const name = String(f.name.value || "").trim(); if (name.length < 2) return A.toast("Type your full name");
    const r = await acceptAsSupplier(a, v, name); if (r && r.error) return;
    A.toast("Thank you — terms accepted"); portalPage(main, v);
  });
}

/* On a job: what's needed before accepting, and the protected-client date. */
const jobPanel = {
  render(l, v) {
    const until = protectedUntil(l.project_id);
    const need = l.status === "offered" && needsSupplier(v.id);
    if (!need && !until) return "";
    return `<section class="pt-card">${need ? `<div class="banner">Accept One Click's current supplier terms before accepting this job. <a href="#/portal/agreements">Read and accept</a></div>` : ""}
      ${until ? `<p class="small" style="margin:0"><b>Protected client.</b> This client was introduced by One Click. Until ${A.fmtDate(until)} any work with them goes through One Click (supplier terms §8).</p>` : ""}</section>`;
  }
};

/* ---------- Ops: on a project ---------- */
const projectPanel = {
  render(p) {
    const a = current("client_booking"); if (!a) return "";
    const ok = accepted("client_booking", p.id), until = protectedUntil(p.id);
    return `<section class="box" id="agPrj" style="margin-top:16px"><div class="box-h"><h2>Client booking terms</h2><span class="muted small">${esc(a.title)} v${a.version}</span></div>
      <div style="padding:12px 14px">${ok ? `<p style="margin:0"><span class="tag green">Accepted</span> ${esc(ok.accepted_name)} · ${METHOD[ok.method]} · ${stamp(ok.accepted_at)}${ok.evidence ? ` · ${esc(ok.evidence)}` : ""}</p>`
        : `<p class="small" style="margin:0 0 8px">${["draft", "quoted"].includes(p.status) ? "Needed before the project can be confirmed." : "Not recorded for this project."} Send the client the terms with the quote and record how they accepted.</p>
        <form class="ad-ask" id="agClient"><input name="name" maxlength="120" required placeholder="Who accepted (client's name)" value="${esc(p.client_name || "")}"><select name="method"><option value="email">By email</option><option value="signed_document">Signed copy</option></select><input name="evidence" maxlength="300" placeholder="Evidence, e.g. email of 3 Dec, subject…"><button class="btn btn-sm" type="submit">Record acceptance</button></form>`}
      ${until ? `<p class="small muted" style="margin:8px 0 0">Non-circumvention: suppliers and owners on this project may not serve this client directly until ${A.fmtDate(until)}.</p>` : ""}</div></section>`;
  },
  wire(main, p, redraw) {
    const f = main.querySelector("#agClient"); if (!f) return;
    f.addEventListener("submit", (e) => {
      e.preventDefault(); e.stopPropagation();
      const name = String(f.name.value || "").trim(); if (name.length < 2) return A.toast("Who accepted?");
      DB.insert("agreement_acceptances", { agreement_id: current("client_booking").id, vendor_id: null, project_id: p.id, accepted_name: name, method: f.method.value, evidence: String(f.evidence.value || "").trim() || null, user_agent: null, recorded_by: (DB.me() || {}).id || null, accepted_at: nowISO() });
      A.toast("Client acceptance recorded"); redraw();
    });
  }
};

/* ---------- Ops → Agreements ---------- */
const isAdmin = () => DB.mode === "demo" || (window.LIVE && LIVE.isAdmin());
function opsPage(main, q) {
  A.setTitle("Agreements — Ops");
  const kind = KIND[q.get("k")] ? q.get("k") : "supplier_terms";
  const vs = DB.all("agreements", (a) => a.kind === kind).sort((a, b) => b.version - a.version);
  const cur = current(kind), draft = vs.find((a) => !a.published_at);
  const log = DB.all("agreement_acceptances", (x) => vs.some((a) => a.id === x.agreement_id)).sort((a, b) => String(b.accepted_at).localeCompare(String(a.accepted_at)));
  const vendors = MARKET.api.getVendors().filter((v) => (v.status || "Active") === "Active");
  const missing = kind === "supplier_terms" && cur ? vendors.filter((v) => !accepted("supplier_terms", v.id)) : [];
  const edit = draft || null;
  main.innerHTML = `<div class="ops-top"><div><h1>Agreements</h1><div class="muted">Draft wording — Saudi counsel must finalise it before it's published</div></div></div>
    <div class="ops-filters">${Object.entries(KIND).map(([k, lb]) => `<a class="btn btn-sm ${k === kind ? "btn-ink" : ""}" href="#/ops/agreements?k=${k}">${lb}</a>`).join(" ")}</div>
    <div class="rl-cols">
      <section class="box"><div class="box-h"><h2>${cur ? `In force: version ${cur.version}` : "Nothing published yet"}</h2>${cur ? `<span class="muted small">since ${stamp(cur.published_at)}</span>` : ""}</div>
        <div style="padding:4px 14px 12px">${cur ? bodyHTML(cur) : `<p class="muted">Until a version is published, ${kind === "supplier_terms" ? "suppliers can accept jobs" : "projects can be confirmed"} without it.</p>`}</div></section>
      <div style="display:grid;gap:16px;align-content:start">
        ${isAdmin() ? `<form class="box src-form" id="agEdit"><div class="box-h"><h2>${edit ? `Draft version ${edit.version}` : "New version"}</h2><span class="muted small">Admins only</span></div>
          <div class="prj-grid" style="padding:12px 14px 0"><label class="wide">Title <input name="title" maxlength="140" required value="${esc((edit || cur || { title: KIND[kind] }).title)}"></label>
          <label class="wide">Text <textarea name="body" rows="14" maxlength="30000" required>${esc((edit || cur || { body: "" }).body)}</textarea></label>
          <label class="wide">Legal approval reference <input name="approval" maxlength="300" placeholder="e.g. counsel memo and date (needed to publish once the legal rules are installed)"></label></div>
          <div style="padding:10px 14px 14px;display:flex;gap:8px"><button class="btn btn-sm" type="submit" name="act" value="save">Save draft</button><button class="btn btn-sm btn-ink" type="submit" name="act" value="publish">Publish ${edit ? "version " + edit.version : "as a new version"}</button></div></form>` : ""}
        ${kind === "supplier_terms" && cur ? `<section class="box"><div class="box-h"><h2>Not accepted yet</h2><span class="muted small">${missing.length} of ${vendors.length} suppliers</span></div>${missing.map((v) => `<div class="qrow"><span class="pri med"></span><div class="t">${esc(v.company)}</div><span></span></div>`).join("") || `<p class="muted small" style="padding:0 14px">Every active supplier has accepted.</p>`}</section>` : ""}
      </div>
    </div>
    <section class="box" style="margin-top:16px;overflow-x:auto"><div class="box-h"><h2>Acceptance log</h2><span class="muted small">${log.length}</span></div><table class="dtable"><thead><tr><th>When</th><th>Version</th><th>${kind === "supplier_terms" ? "Supplier" : "Project"}</th><th>Name</th><th>How</th><th>Evidence / browser</th></tr></thead><tbody>
      ${log.slice(0, 200).map((x) => { const g = DB.get("agreements", x.agreement_id) || {}; const v = x.vendor_id && MARKET.api.vendorOf(x.vendor_id); return `<tr><td class="small">${PROJECTS.fmtTime(x.accepted_at)}</td><td>v${g.version}</td><td>${x.vendor_id ? esc(v ? v.company : x.vendor_id) : `<a href="#/ops/projects/${x.project_id}">${esc(x.project_id)}</a>`}</td><td>${esc(x.accepted_name)}</td><td class="small">${METHOD[x.method]}${x.recorded_by ? ` · by ${esc((DB.get("staff", x.recorded_by) || {}).name || "")}` : ""}</td><td class="small muted" style="white-space:normal;max-width:320px">${esc(x.evidence || x.user_agent || "")}</td></tr>`; }).join("") || `<tr><td colspan="6" class="muted">No acceptances yet.</td></tr>`}
    </tbody></table></section>`;
  const f = main.querySelector("#agEdit");
  if (f) f.addEventListener("submit", (e) => {
    e.preventDefault();
    const act = e.submitter ? e.submitter.value : "save";
    const title = String(f.title.value || "").trim(), body = String(f.body.value || "").trim();
    if (title.length < 3 || body.length < 20) return A.toast("Add a title and the full text");
    if (act === "publish" && !A.armed(e.submitter, "Publish — suppliers must accept again?")) return;
    const pub = act === "publish" ? nowISO() : null;
    const approval = String(f.approval.value || "").trim();
    const legal = pub && approval ? { legal_approval_ref: approval } : {};   // supabase/legal.sql refuses to publish without it
    if (edit) DB.update("agreements", edit.id, { title, body, published_at: pub, ...legal });
    else DB.insert("agreements", { kind, version: Math.max(0, ...vs.map((a) => a.version)) + 1, title, body, published_at: pub, created_by: (DB.me() || {}).id || null, created_at: nowISO(), ...legal });
    if (pub && kind === "supplier_terms" && DB.mode === "demo") vendors.forEach((v) => DB.insert("notifications", { vendor_id: v.id, line_id: null, kind: "agreement", hours_before: null, body: "One Click's supplier terms were updated. Read and accept them in Agreements before your next job.", created_at: nowISO(), read_at: null }));
    A.toast(pub ? "Published" : "Draft saved"); opsPage(main, q);
  });
}

function init(api) {
  A = api;
  PROJECTS.acceptChecks.push((l) => (needsSupplier(PROJECTS.lineVendor(l)) ? "Accept One Click's current supplier terms (Supplier studio → Agreements) before accepting a job." : ""));
  PROJECTS.confirmChecks.push((p) => (needsClient(p.id) ? "Record the client's acceptance of the booking terms before confirming." : ""));
  PROJECTS.jobPanels.push(jobPanel);
  PROJECTS.projectPanels.push(projectPanel);
  A.opsTabs.push({ key: "agreements", label: "Agreements", count: null, render: opsPage });
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/></svg>`;
  MARKET.hooks.portalTabs.push({ key: "agreements", label: "Agreements", icon, count: (v) => (needsSupplier(v.id) ? "!" : null), render: portalPage });
}
return { init, current, accepted, protectedUntil, needsSupplier, needsClient };
})();
