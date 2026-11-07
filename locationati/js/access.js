/* Demo access: every role, what it can do, and the login to try it.
   Route: #/access (not linked from the public menus).
   The logins here are for the client demo. Change the admin password after
   the meeting (Supabase → Authentication → Users). */

window.ACCESS = (() => {
"use strict";
let A;
const ADMIN = { email: "locationatysa@gmail.com", password: "locationMoin123@" };
const DEMO_PW = "demo1234";
const SUPPLIERS = [
  { id: "V-101", email: "najdcamera@demo.locationaty.com", username: "najdcamera" },
  { id: "V-102", email: "unitbase@demo.locationaty.com", username: "unitbase" },
  { id: "V-103", email: "wajeh@demo.locationaty.com", username: "wajeh" },
  { id: "V-104", email: "desertline@demo.locationaty.com", username: "desertline" }
];
const PEOPLE = [
  { id: "V-106", email: "noura@demo.locationaty.com", username: "noura", role: "Actor (self-listed)" },
  { id: "V-105", email: "faisaldop@demo.locationaty.com", username: "faisaldop", role: "Freelance DOP" }
];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isLive = () => !!(window.LIVE && LIVE.enabled);
const copyBtn = (v, label) => `<button type="button" class="acc-copy" data-copy="${esc(v)}" title="Copy ${label}" aria-label="Copy ${label}"><span class="mono">${esc(v)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg></button>`;

function page() {
  A.setTitle("Demo access");
  const live = isLive();
  const vendors = typeof SEED_VENDORS !== "undefined" ? SEED_VENDORS : [];
  const cats = typeof MARKET_CATS !== "undefined" ? MARKET_CATS : {};
  const supRows = SUPPLIERS.map((s) => {
    const v = vendors.find((x) => x.id === s.id) || {};
    const c = cats[v.cat] || {};
    return `<div class="acc-row" style="--acc:${c.accent || "#087d80"}">
      <div class="acc-who"><b>${esc(v.company || s.id)}</b><small>${esc(c.supplier || "")}</small></div>
      <div class="acc-cred"><span>${live ? "Email" : "Username"}</span>${copyBtn(live ? s.email : s.username, "login")}</div>
      <div class="acc-cred"><span>Password</span>${copyBtn(DEMO_PW, "password")}</div>
      <button type="button" class="btn btn-ink btn-sm" data-sup="${s.id}">Open portal</button>
    </div>`;
  }).join("");

  const peopleRows = PEOPLE.map((s) => `<div class="acc-row" style="--acc:#7a3b6b">
      <div class="acc-who"><b>${esc((vendors.find((x) => x.id === s.id) || {}).company || s.id)}</b><small>${esc(s.role)}</small></div>
      <div class="acc-cred"><span>${live ? "Email" : "Username"}</span>${copyBtn(live ? s.email : s.username, "login")}</div>
      <div class="acc-cred"><span>Password</span>${copyBtn(DEMO_PW, "password")}</div>
      <button type="button" class="btn btn-ink btn-sm" data-sup="${s.id}">Open profile</button>
    </div>`).join("");
  const roles = (typeof TEAM_ROLES !== "undefined" ? TEAM_ROLES : []).map((r) => `<li><b>${esc(r.key)}</b> — ${esc(r.note)} <span class="muted small">Can: ${Object.entries(r.can).filter(([, ok]) => ok).map(([k]) => k).join(", ")}</span></li>`).join("");

  A.view.innerHTML = `<div class="wrap acc" style="padding-bottom:96px">
    <div class="page-head">
      <div class="auth-brand" style="margin-bottom:18px"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="120" height="26"><small>DEMO ACCESS</small></div>
      <h1>Try every side of LOCATIONATY</h1>
      <p>Every side of the platform: producers booking, suppliers and casting agencies listing, actors and crew listing themselves, the LOCATIONATY team running it all, and field scouts. Click any button to jump straight in.</p>
    </div>

    <section class="acc-sec">
      <div class="acc-h"><span class="acc-n">1</span><div><h2>Producer / client</h2><p class="muted">Production companies looking for locations, gear and talent. No login needed.</p></div></div>
      <div class="acc-links">
        <a class="acc-link" href="#/library"><b>Location library</b><span>156 scouted locations with RN, price and availability</span></a>
        <a class="acc-link" href="#/explore"><b>Explore locations</b><span>Search with photos, rooms and rules</span></a>
        <a class="acc-link" href="#/market"><b>Marketplace</b><span>Cameras, unit base, casting, vehicles</span></a>
        <a class="acc-link" href="#/brief"><b>Send a brief</b><span>Tell us the shoot, we shortlist</span></a>
      </div>
    </section>

    <section class="acc-sec">
      <div class="acc-h"><span class="acc-n">2</span><div><h2>Suppliers</h2><p class="muted">Rental houses, unit-base companies, casting agencies and fleets. Each sees only their own listings and requests.</p></div></div>
      <div class="acc-table">${supRows}</div>
      <details class="acc-more"><summary>Roles inside a supplier account</summary><ul>${roles}</ul><p class="muted small">Owners invite their team from <b>Team &amp; roles</b> in the portal.</p></details>
      <p class="small" style="margin-top:12px">New supplier? <a href="#/portal/signup">Create an account</a> · <a href="#/suppliers">How it works for suppliers</a></p>
    </section>

    <section class="acc-sec">
      <div class="acc-h"><span class="acc-n">3</span><div><h2>LOCATIONATY team (admin)</h2><p class="muted">Leads, inventory, calendar, supplier approvals and the service fee.</p></div></div>
      <div class="acc-table">
        <div class="acc-row" style="--acc:#1e1e4c">
          <div class="acc-who"><b>Admin</b><small>Ops dashboard + marketplace settings</small></div>
          ${live ? `<div class="acc-cred"><span>Email</span>${copyBtn(ADMIN.email, "email")}</div><div class="acc-cred"><span>Password</span>${copyBtn(ADMIN.password, "password")}</div>` : `<div class="acc-cred"><span>Login</span><span class="muted small">Not needed in demo mode</span></div><div></div>`}
          <button type="button" class="btn btn-ink btn-sm" data-admin>Open Ops</button>
        </div>
      </div>
    </section>

    <section class="acc-sec">
      <div class="acc-h"><span class="acc-n">4</span><div><h2>Actors, models &amp; freelance crew</h2><p class="muted">People list themselves from the Crew tab. Talent profiles include a 3D figure built from their measurements.</p></div></div>
      <div class="acc-table">${peopleRows}</div>
      <div class="acc-links" style="margin-top:10px"><a class="acc-link" href="#/crew"><b>Crew &amp; talent hub</b><span>Where people sign up</span></a><a class="acc-link" href="#/market/casting"><b>Browse talent</b><span>Filter by height, build, look</span></a><a class="acc-link" href="#/market/crew"><b>Browse crew</b><span>DOPs, gaffers, makeup…</span></a></div>
    </section>

    <section class="acc-sec">
      <div class="acc-h"><span class="acc-n">5</span><div><h2>Field team (scout app)</h2><p class="muted">LOCATIONATY scouts capture rooms, photos and checklists on site. Admin login on the live site.</p></div></div>
      <div class="acc-links"><a class="acc-link" href="#/crew/field"><b>Open the scout app</b><span>Best on a phone</span></a></div>
    </section>
    <p class="muted small" id="accMsg" role="status"></p>
  </div>`;

  A.$$(".acc-copy").forEach((b) => b.addEventListener("click", () => { navigator.clipboard?.writeText(b.dataset.copy).then(() => A.toast("Copied"), () => {}); }));
  A.$$("[data-sup]").forEach((b) => b.addEventListener("click", () => openSupplier(b)));
  const ad = A.$("[data-admin]");
  ad.addEventListener("click", () => {
    if (!live) { location.hash = "#/ops/market"; return; }
    busy(ad, true);
    LIVE.signIn(ADMIN.email, ADMIN.password).then((r) => { busy(ad, false); if (r.error) return fail(r.error); location.hash = "#/ops/market"; });
  });
}

function openSupplier(b) {
  const s = [...SUPPLIERS, ...PEOPLE].find((x) => x.id === b.dataset.sup);
  if (!isLive()) { A.store.set("loc_mk_session", s.id); location.hash = "#/portal"; return; }
  busy(b, true);
  LIVE.signIn(s.email, DEMO_PW).then((r) => { busy(b, false); if (r.error) return fail(r.error); location.hash = "#/portal"; });
}
const busy = (b, on) => { b.disabled = on; if (on) { b.dataset.t = b.textContent; b.textContent = "Signing in…"; } else if (b.dataset.t) b.textContent = b.dataset.t; };
const fail = (msg) => { const m = A.$("#accMsg"); if (m) m.textContent = `Couldn't sign in: ${msg}. The demo logins may not be set up yet (run supabase/demo_accounts.sql).`; A.toast("Couldn't sign in", 4000); };

function init(api) { A = api; A.routes.unshift([/^\/access$/, page]); }
return { init };
})();
