/* Add-ons and special setup requests on a job (brief §04, §07). The supplier proposes an extra
   with their price, or One Click asks for one (for example a canopy on a production truck) and
   the supplier answers with a price. One Click approves it and sets the client price; approved
   extras go on the client's revised quote. Shown on each job (Supplier studio) and each project
   line (Ops). Table: supabase/addons.sql (suppliers read supplier_addons and use propose_addon /
   answer_addon). */

window.ADDONS = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const nowISO = () => new Date().toISOString();
const STATUS = { awaiting_price: ["Waiting for supplier's price", "amber"], proposed: ["Waiting for One Click", "amber"], approved: ["Approved", "green"], declined: ["Declined", "red"] };
const tag = (k) => `<span class="tag ${STATUS[k][1]}">${STATUS[k][0]}</span>`;

DB.define("addon_requests", { own: "supplier_addons", seed: () => [
  { id: "AD-1", line_id: "PL-1", origin: "supplier", description: "Second silent generator for the make-up room", supplier_price: 450, sell_price: null, status: "proposed", decided_by: null, decided_at: null, created_at: new Date(Date.now() - 5 * 36e5).toISOString() }
] });

const forLine = (id) => DB.all("addon_requests", (a) => a.line_id === id).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const open = (l) => ["offered", "accepted"].includes(l.status);

/* Approved extras count towards the project's totals and quote. */
const approved = (pid) => DB.all("project_lines", (l) => l.project_id === pid && !["cancelled", "declined"].includes(l.status))
  .flatMap((l) => forLine(l.id).filter((a) => a.status === "approved").map((a) => ({ line: l, label: a.description, sell: a.sell_price, cost: a.supplier_price })));

/* Demo mode: the notification the database trigger would send. */
function demoNotify(lineId, body) {
  if (DB.mode !== "demo") return;
  const l = DB.get("project_lines", lineId); const v = l && PROJECTS.lineVendor(l); if (!v) return;
  DB.insert("notifications", { vendor_id: v, line_id: lineId, kind: "addon", hours_before: null, body, created_at: nowISO(), read_at: null });
}

/* ---------- Ops: on a project line ---------- */
const linePanel = {
  render(l) {
    if (!PROJECTS.lineVendor(l)) return "";
    const xs = forLine(l.id);
    return `<div class="prj-sub" id="addonOps"><h3>Extras and special requests</h3>
      ${xs.map((a) => `<div class="ad-row"><div><b>${esc(a.description)}</b><div class="muted small">${a.origin === "supplier" ? "Proposed by the supplier" : "Asked by One Click"} · supplier price ${A.fmtSAR(a.supplier_price)}${a.status === "approved" ? ` · client price ${A.fmtSAR(a.sell_price)}` : ""}</div></div>
        <div class="ad-act">${a.status === "proposed" ? `<input type="number" min="0" step="1" data-ad-sell="${a.id}" placeholder="Client price" value="${a.supplier_price != null ? Math.round(a.supplier_price * 1.15) : ""}" aria-label="Client price for this extra"><button class="btn btn-sm btn-ink" type="button" data-ad-ok="${a.id}">Approve</button><button class="btn btn-sm" type="button" data-ad-no="${a.id}">Decline</button>` : tag(a.status)}</div></div>`).join("") || `<p class="muted small">No extras on this job.</p>`}
      ${open(l) ? `<form class="ad-ask" data-ad-ask="${l.id}"><input name="description" maxlength="500" placeholder="Ask the supplier for something extra, e.g. a canopy on the truck" required><button class="btn btn-sm" type="submit">Ask for a price</button></form>` : ""}
    </div>`;
  },
  wire(main, l, redraw) {
    const box = main.querySelector("#addonOps"); if (!box) return;
    const ask = box.querySelector("[data-ad-ask]");
    if (ask) ask.addEventListener("submit", (e) => {
      e.preventDefault(); e.stopPropagation();
      const d = String(ask.description.value || "").trim(); if (d.length < 3) return A.toast("Describe what you need");
      DB.insert("addon_requests", { line_id: l.id, origin: "one_click", description: d, supplier_price: null, sell_price: null, status: "awaiting_price", decided_by: null, decided_at: null, created_at: nowISO() });
      demoNotify(l.id, `One Click asks: ${d}. Can you do it, and for how much?`);
      A.toast("Sent to the supplier"); redraw();
    });
    box.addEventListener("click", (e) => {
      const ok = e.target.closest("[data-ad-ok]"), no = e.target.closest("[data-ad-no]");
      if (!ok && !no) return;
      e.stopPropagation();
      const id = (ok || no).dataset.adOk || (ok || no).dataset.adNo; const a = DB.get("addon_requests", id);
      if (ok) {
        const sell = num(box.querySelector(`[data-ad-sell="${id}"]`).value);
        if (sell == null) return A.toast("Set the client price first");
        DB.update("addon_requests", id, { status: "approved", sell_price: sell, decided_by: (DB.me() || {}).id || null, decided_at: nowISO() });
        demoNotify(l.id, `Extra approved: ${a.description}`);
        A.toast("Approved — it's on the client's revised quote");
      } else {
        DB.update("addon_requests", id, { status: "declined", decided_by: (DB.me() || {}).id || null, decided_at: nowISO() });
        demoNotify(l.id, `Extra declined: ${a.description}`);
        A.toast("Declined");
      }
      redraw();
    });
  }
};

/* ---------- Supplier studio: on a job ---------- */
function answer(id, price) {
  return DB.call("answer_addon", { p_id: id, p_price: price }, () => {
    const a = DB.get("addon_requests", id); if (!a || a.status !== "awaiting_price") { A.toast("This request has already been answered"); return { error: true }; }
    DB.update("addon_requests", id, price == null ? { status: "declined", decided_at: nowISO() } : { status: "proposed", supplier_price: price });
    return true;
  }, ["addon_requests"]);
}
function propose(lineId, description, price) {
  return DB.call("propose_addon", { p_line: lineId, p_description: description, p_price: price }, () => {
    DB.insert("addon_requests", { line_id: lineId, origin: "supplier", description, supplier_price: price, sell_price: null, status: "proposed", decided_by: null, decided_at: null, created_at: nowISO() });
    return true;
  }, ["addon_requests"]);
}
const jobPanel = {
  render(l) {
    const xs = forLine(l.id);
    if (!xs.length && !open(l)) return "";
    return `<section class="pt-card" id="addonJob"><div class="pt-card-h"><div><h2>Extras</h2><span>Anything beyond the job, priced and approved first</span></div></div>
      <div class="ad-list">${xs.map((a) => `<div class="ad-row"><div><b>${esc(a.description)}</b><div class="muted small">${a.origin === "supplier" ? "You proposed" : "One Click asks"}${a.supplier_price != null ? ` · your price ${A.fmtSAR(a.supplier_price)}` : ""}</div></div>
        <div class="ad-act">${a.status === "awaiting_price" ? `<input type="number" min="0" step="1" data-ad-price="${a.id}" placeholder="Your price (SAR)" aria-label="Your price"><button class="pt-btn pt-btn-acc" type="button" data-ad-send="${a.id}">Send price</button><button class="pt-btn" type="button" data-ad-cant="${a.id}">Can't do it</button>` : tag(a.status)}</div></div>`).join("")}</div>
      ${open(l) ? `<form class="ad-ask" id="adPropose"><input name="description" maxlength="500" placeholder="Offer an extra, e.g. canopy fitted to the truck" required><input name="price" type="number" min="0" step="1" placeholder="Price (SAR)" required><button class="pt-btn" type="submit">Propose</button></form>` : ""}
    </section>`;
  },
  wire(main, l, v, redraw) {
    const box = main.querySelector("#addonJob"); if (!box) return;
    box.addEventListener("click", async (e) => {
      const send = e.target.closest("[data-ad-send]"), cant = e.target.closest("[data-ad-cant]");
      if (!send && !cant) return;
      if (send) {
        const p = num(box.querySelector(`[data-ad-price="${send.dataset.adSend}"]`).value);
        if (p == null || p < 0) return A.toast("Add your price");
        const r = await answer(send.dataset.adSend, p); if (r && r.error) return;
        A.toast("Price sent to One Click");
      } else { const r = await answer(cant.dataset.adCant, null); if (r && r.error) return; A.toast("Thanks — we'll arrange it another way"); }
      redraw();
    });
    const f = box.querySelector("#adPropose");
    if (f) f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = String(f.description.value || "").trim(), p = num(f.price.value);
      if (d.length < 3) return A.toast("Describe the extra");
      if (p == null || p < 0) return A.toast("Add your price");
      const r = await propose(l.id, d, p); if (r && r.error) return;
      A.toast("Sent — One Click will confirm with the client"); redraw();
    });
  }
};

function init(api) {
  A = api;
  PROJECTS.linePanels.push(linePanel);
  PROJECTS.jobPanels.push(jobPanel);
  PROJECTS.extras.push(approved);
}
return { init, forLine };
})();
