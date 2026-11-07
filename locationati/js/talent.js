/* Crew & talent: the hub behind the "Crew" tab, self sign-up for actors,
   models and freelance crew, the 3D physical-profile editor and the public
   3D profile block. Profiles are ordinary marketplace listings (casting or
   crew category), so no extra database tables are needed.

   Routes: #/crew, #/crew/join?kind=talent|crew   (field app: #/crew/field) */

window.TALENT = (() => {
"use strict";
let A, M;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isLive = () => !!(window.LIVE && LIVE.enabled);
const Q = () => MANNEQUIN;

/* ---------- 3D profile editor (inside the listing editor) ---------- */
function figureEditor(el, value, onChange) {
  const MQ = Q();
  let b = MQ.normalize(value || {});
  const sw = (name, list, val) => `<div class="fe-sw" role="radiogroup">${list.map(([lb, c]) => `<label title="${esc(lb)}"><input type="radio" name="${name}" value="${c}" ${c === val ? "checked" : ""}><span style="--c:${c}"></span><em>${esc(lb)}</em></label>`).join("")}</div>`;
  const seg = (name, list, val) => `<div class="fe-seg">${list.map((o) => `<label><input type="radio" name="${name}" value="${esc(o)}" ${o === val ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div>`;
  const num = (k, lb) => `<label class="fe-num"><span>${lb}</span><input type="number" inputmode="numeric" name="fe_${k}" value="${esc(b[k])}" min="40" max="200"><i>cm</i></label>`;
  el.innerHTML = `<div class="fe">
    <div class="fe-stage"><div class="fe-3d"></div><span class="fe-hint">Drag to turn</span></div>
    <div class="fe-ctl">
      <div class="fe-row"><span class="fe-l">Body</span>${seg("fe_body", ["Feminine", "Masculine"], b.body)}</div>
      <div class="fe-row"><span class="fe-l">Height</span><div class="fe-range"><input type="range" name="fe_height" min="120" max="210" value="${b.height}" aria-label="Height in cm"><output>${b.height} cm</output></div></div>
      <div class="fe-row"><span class="fe-l">Build</span>${seg("fe_build", MQ.BUILDS, b.build)}</div>
      <div class="fe-row"><span class="fe-l">Measurements</span><div class="fe-nums">${num("chest", b.body === "Feminine" ? "Bust" : "Chest")}${num("waist", "Waist")}${num("hips", "Hips")}<label class="fe-num"><span>Shoe</span><input type="text" name="fe_shoe" value="${esc(b.shoe)}" placeholder="EU 40" maxlength="6"></label></div></div>
      <div class="fe-row"><span class="fe-l">Skin tone</span>${sw("fe_skin", MQ.SKIN, b.skin)}</div>
      <div class="fe-row"><span class="fe-l">Hair</span>${seg("fe_hairStyle", MQ.HAIR_STYLES, b.hairStyle)}</div>
      <div class="fe-row"><span class="fe-l">${/Hijab|Ghutra/.test(b.hairStyle) ? "Colour" : "Hair colour"}</span>${sw("fe_hairColor", MQ.HAIR, b.hairColor)}</div>
      <div class="fe-row"><span class="fe-l">Eyes</span>${sw("fe_eyes", MQ.EYES, b.eyes)}</div>
    </div>
  </div>`;
  let view = null, frame = 0;
  MQ.mount(el.querySelector(".fe-3d"), b).then((v) => { view = v; }, () => { el.querySelector(".fe-stage").classList.add("fig-fail"); });
  const val = (n) => { const x = el.querySelector(`[name="${n}"]:checked`) || el.querySelector(`[name="${n}"]`); return x ? x.value : ""; };
  el.addEventListener("input", (e) => {
    if (!e.target.name?.startsWith("fe_")) return;
    e.stopPropagation(); // the listing form re-renders its preview on our change event instead
    const k = e.target.name.slice(3);
    const next = { body: val("fe_body"), height: +val("fe_height"), build: val("fe_build"), chest: val("fe_chest"), waist: val("fe_waist"), hips: val("fe_hips"), shoe: val("fe_shoe").trim(), skin: val("fe_skin"), hairStyle: val("fe_hairStyle"), hairColor: val("fe_hairColor"), eyes: val("fe_eyes") };
    if (k === "body" || k === "build") { delete next.chest; delete next.waist; delete next.hips; }   // fresh typical measurements
    if (k === "body") next.hairStyle = next.body === "Masculine" ? (/Long|Bun|Hijab/.test(next.hairStyle) ? "Short" : next.hairStyle) : (/Ghutra/.test(next.hairStyle) ? "Long" : next.hairStyle);
    b = MQ.normalize(next);
    if (k === "body" || k === "build") { ["chest", "waist", "hips"].forEach((m) => { el.querySelector(`[name="fe_${m}"]`).value = b[m]; }); el.querySelector('[name="fe_chest"]').previousElementSibling.textContent = b.body === "Feminine" ? "Bust" : "Chest"; }
    if (k === "body") el.querySelectorAll('[name="fe_hairStyle"]').forEach((r) => { r.checked = r.value === b.hairStyle; });
    el.querySelector(".fe-range output").textContent = `${b.height} cm`;
    el.querySelectorAll(".fe-row .fe-l")[6].textContent = /Hijab|Ghutra/.test(b.hairStyle) ? "Colour" : "Hair colour";
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { view?.update(b); onChange(b); });
  });
  onChange(b);
}

/* ---------- Public 3D profile (item page) ---------- */
function profileBlock(body) {
  const MQ = Q(), b = MQ.normalize(body);
  const name = (list, c) => (list.find(([, x]) => x === c) || [""])[0];
  const stat = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "";
  return `<section class="block mq-block"><h2 class="label" style="margin-bottom:12px">Physical profile</h2>
    <div class="mq-wrap">
      <div class="mq-view" data-mq="${esc(JSON.stringify(b))}"><span class="mq-load">Loading 3D figure…</span><span class="fe-hint">Drag to turn</span></div>
      <dl class="mq-stats">
        ${stat("Height", `${b.height} cm`)}${stat(b.body === "Feminine" ? "Bust" : "Chest", `${b.chest} cm`)}${stat("Waist", `${b.waist} cm`)}${stat("Hips", `${b.hips} cm`)}${stat("Shoe (EU)", b.shoe)}${stat("Build", b.build)}
        <div><dt>Skin</dt><dd><span class="mq-dot" style="--c:${b.skin}"></span>${esc(name(MQ.SKIN, b.skin))}</dd></div>
        <div><dt>Hair</dt><dd><span class="mq-dot" style="--c:${b.hairColor}"></span>${esc(b.hairStyle)}</dd></div>
        <div><dt>Eyes</dt><dd><span class="mq-dot" style="--c:${b.eyes}"></span>${esc(name(MQ.EYES, b.eyes))}</dd></div>
      </dl>
    </div></section>`;
}
// Start 3D viewers only when they scroll into view (keeps pages fast).
const viewIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; viewIO.unobserve(e.target); startView(e.target); }), { rootMargin: "100px" }) : null;
function startView(el) {
  let body; try { body = JSON.parse(el.dataset.mq); } catch { return; }
  Q().mount(el, body).then(() => el.classList.add("on"), () => el.classList.add("fig-fail"));
}
let mt = 0;
new MutationObserver(() => { clearTimeout(mt); mt = setTimeout(() => document.querySelectorAll("[data-mq]:not([data-on])").forEach((el) => { el.dataset.on = "1"; viewIO ? viewIO.observe(el) : startView(el); }), 60); }).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- Hub: #/crew ---------- */
const SHOWCASE = [
  { body: "Feminine", height: 166, build: "Slim", skin: "#c68f63", hairStyle: "Hijab", hairColor: "#3b2618" },
  { body: "Masculine", height: 181, build: "Athletic", skin: "#a8714a", hairStyle: "Ghutra", hairColor: "#1b1714" },
  { body: "Feminine", height: 160, build: "Average", skin: "#e8c3a6", hairStyle: "Long", hairColor: "#6b4428" },
  { body: "Masculine", height: 174, build: "Heavy-set", skin: "#5f3a24", hairStyle: "Curly", hairColor: "#1b1714" },
  { body: "Masculine", height: 186, build: "Slim", skin: "#f3d9c6", hairStyle: "Short", hairColor: "#c9a35e" }
];
let showTimer = 0;
function showcase(el) {
  clearInterval(showTimer);
  let i = 0;
  Q().mount(el, SHOWCASE[0], { angle: -.6 }).then((v) => {
    el.classList.add("on");
    showTimer = setInterval(() => { if (!el.isConnected) { clearInterval(showTimer); return; } i = (i + 1) % SHOWCASE.length; v.update(SHOWCASE[i]); }, 3200);
  }, () => el.classList.add("fig-fail"));
}

function hub() {
  A.setTitle("Crew & talent");
  const live = isLive(), v = M.me();
  A.view.innerHTML = `<div class="ch">
    <div class="ch-main">
      <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="110" height="24"><small>CREW &amp; TALENT</small></div>
      <h1>Get cast. Get hired.</h1>
      <p class="ch-lead">Actors, models and film crew in Riyadh: create a free profile and get booked by productions through LOCATIONATY.</p>
      ${v ? `<a class="ch-signed" href="#/portal"><span>Signed in as <b>${esc(v.company)}</b></span><span class="btn btn-ink btn-sm">Open my profile</span></a>` : ""}
      <div class="ch-choice">
        <a class="ch-card" href="#/crew/join?kind=talent" style="--acc:#7a3b6b"><span class="ch-ic">★</span><b>I'm talent</b><span>Actors, models, presenters and extras. Your profile gets a 3D figure with your height and measurements.</span><em>Create talent profile →</em></a>
        <a class="ch-card" href="#/crew/join?kind=crew" style="--acc:#9a5b13"><span class="ch-ic">◎</span><b>I'm crew</b><span>Directors, DOPs, gaffers, sound, makeup, stylists and fixers. Show your credits, kit and day rate.</span><em>Create crew profile →</em></a>
      </div>
      <ol class="ch-steps"><li><b>1</b>Create your profile</li><li><b>2</b>We check it, usually same day</li><li><b>3</b>Productions request you</li><li><b>4</b>Paid within 7 days</li></ol>
      <p class="ch-links">${v ? "" : `Already listed? <a href="#/portal/login?next=%23%2Fportal">Sign in</a> · `}Casting agency? <a href="#/portal/signup?cat=casting">List your whole cast</a> · <a href="#/market/casting">Browse talent</a> · <a href="#/market/crew">Browse crew</a></p>
      <p class="ch-field"><a href="#/crew/field">LOCATIONATY field team → scout app</a>${live ? "" : ""}</p>
    </div>
    <div class="ch-art"><div class="ch-3d" aria-hidden="true"><span class="mq-load">Loading 3D…</span></div><p class="ch-cap">Every talent profile comes with a 3D figure built from real measurements, so producers compare like for like.</p></div>
  </div>`;
  showcase(A.$(".ch-3d"));
}

/* ---------- Self sign-up: #/crew/join ---------- */
function join(m, q) {
  const kind = q.get("kind") === "crew" ? "crew" : "talent";
  const catKey = kind === "crew" ? "crew" : "casting";
  const cat = MARKET_CATS[catKey];
  const roles = cat.subtypes.filter((s) => !(cat.minors || []).includes(s) && s !== "Extras / crowd group");
  const live = isLive();
  A.setTitle(kind === "crew" ? "Create crew profile" : "Create talent profile");
  A.view.innerHTML = `<div class="ch ch-join">
    <div class="ch-main">
      <a class="small" href="#/crew">← Crew &amp; talent</a>
      <h1 style="font-size:32px;margin-top:10px">${kind === "crew" ? "Create your crew profile" : "Create your talent profile"}</h1>
      <p class="ch-lead">Two minutes now. After this you add photos${kind === "talent" ? ", your 3D figure" : ", credits"} and your day rate.</p>
      <form class="form ch-form" id="jForm" novalidate>
        <div class="row2"><div class="field"><label for="jn">Full name</label><input id="jn" name="name" autocomplete="name" required><span class="hint">Clients only see your first name and initial.</span><span class="err">Your name, please.</span></div>
        <div class="field"><label for="jr">${kind === "crew" ? "Your role" : "Category"}</label><select id="jr" name="role" required><option value="">Choose…</option>${roles.map((r) => `<option>${esc(r)}</option>`).join("")}</select><span class="err">Choose one.</span></div></div>
        <div class="row2"><div class="field"><label for="ja">Age</label><input id="ja" name="age" type="number" inputmode="numeric" min="18" max="99" required><span class="err">You must be 18 or older to list yourself.</span></div>
        <div class="field"><label for="jp">Phone / WhatsApp</label><input id="jp" name="phone" type="tel" placeholder="+966" autocomplete="tel" required><span class="err">A phone number, please.</span></div></div>
        <div class="row2"><div class="field"><label for="je">Email</label><input id="je" name="email" type="email" autocomplete="email" required><span class="err">A valid email, please.</span></div>
        <div class="field"><label for="jx">Password</label><input id="jx" name="password" type="password" autocomplete="new-password" minlength="6" required><span class="err">At least 6 characters.</span></div></div>
        <label class="check"><input type="checkbox" name="ok" required> I'm 18 or older and agree to be listed. LOCATIONATY checks every profile before it goes live.</label>
        <div class="banner" id="jMsg" hidden style="margin:0"></div>
        <button class="btn btn-ink" type="submit">Create my profile</button>
        <p class="small muted" style="margin:0">Under 18? Children are listed only through a licensed casting agency, with a guardian's consent.</p>
      </form>
    </div>
    <div class="ch-art"><div class="ch-3d" aria-hidden="true"><span class="mq-load">Loading 3D…</span></div></div>
  </div>`;
  showcase(A.$(".ch-3d"));
  const form = A.$("#jForm");
  form.addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("invalid"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form).entries());
    const checks = { name: d.name.trim().split(/\s+/).length >= 1 && d.name.trim().length > 1, role: !!d.role, age: +d.age >= 18 && +d.age < 100, phone: d.phone.trim().length >= 7, email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email), password: (d.password || "").length >= 6 };
    let first = null;
    for (const [k, ok] of Object.entries(checks)) { const el = form.elements[k]; el.closest(".field").classList.toggle("invalid", !ok); if (!ok && !first) first = el; }
    if (first) { first.focus(); return; }
    if (!form.ok.checked) { A.toast("Please confirm you're 18+ and agree to be listed"); form.ok.focus(); return; }
    const vendors = M.getVendors(), items = M.getItems();
    const name = d.name.trim().replace(/\s+/g, " ");
    const parts = name.split(" "), shown = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
    let username = d.email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "") || "member";
    while (vendors.some((x) => (x.username || "").toLowerCase() === username)) username += Math.floor(Math.random() * 10);
    const v = { id: M.nextId("V", vendors, 100), cat: catKey, individual: true, company: name, contact: name, username, password: d.password, phone: d.phone.trim(), email: d.email.trim(), website: "", city: "Riyadh", about: "", verified: false, markup: null, status: "Active", created: A.TODAY, onboard: { how: true, team: true, docs: {} } };
    const starter = { id: M.nextId("ITM", items, 5000), vendor: v.id, cat: catKey, title: shown, subtype: d.role, price: "", unit: "day", qty: 1, desc: "", photos: [], f: catKey === "casting" ? { age: +d.age, consent: true, body: Q().normalize({ body: d.role === "Men" ? "Masculine" : "Feminine" }) } : { consent: true }, status: "draft", source: "self", created: A.TODAY, views: 0 };
    const done = () => { items.unshift(starter); M.saveItems(items); A.toast("Profile created. Add your details"); A.go(`#/portal/item/${starter.id}`); };
    if (live) {
      const { password, ...profile } = v;
      const btn = A.$("[type=submit]", form); btn.disabled = true; btn.textContent = "Creating…";
      LIVE.signUp(v.email, d.password, profile).then((r) => {
        btn.disabled = false; btn.textContent = "Create my profile";
        const msg = A.$("#jMsg");
        if (r.error) { msg.hidden = false; msg.textContent = /registered|exists/i.test(r.error) ? "That email already has an account. Sign in instead." : r.error; return; }
        if (r.confirm) { msg.hidden = false; msg.className = "banner green"; msg.textContent = `Almost done: we sent a link to ${v.email}. Click it, then sign in to finish your profile.`; return; }
        done();
      });
      return;
    }
    vendors.push(v); M.saveVendors(vendors); M.signIn(v.id); done();
  });
}

/* ---------- Field app gate: LOCATIONATY team only on the live site ---------- */
function fieldGate() {
  if (!isLive() || LIVE.isAdmin()) return false;
  A.setTitle("Field team sign in");
  A.view.innerHTML = `<div class="ch"><div class="ch-main" style="max-width:440px">
    <div class="auth-brand"><img src="img/brand/logo.svg" alt="LOCATIONATY" width="110" height="24"><small>FIELD TEAM</small></div>
    <h1 style="font-size:30px">Scout app</h1><p class="ch-lead">For LOCATIONATY scouts capturing locations on site. Sign in with your team account.</p>
    <form class="form" id="fgForm" novalidate style="gap:12px">
      <div class="field"><label for="fge">Email</label><input id="fge" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="fgp">Password</label><input id="fgp" name="password" type="password" autocomplete="current-password" required></div>
      <div class="banner" id="fgMsg" hidden style="margin:0"></div>
      <button class="btn btn-ink" type="submit">Sign in</button>
    </form>
    <p class="small" style="margin-top:14px">Actor, model or crew? <a href="#/crew">Create your profile instead</a>.</p>
  </div></div>`;
  const f = A.$("#fgForm");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const b = A.$("[type=submit]", f); b.disabled = true; b.textContent = "Signing in…";
    LIVE.signIn(f.email.value.trim(), f.password.value).then((r) => {
      b.disabled = false; b.textContent = "Sign in";
      const msg = A.$("#fgMsg");
      if (r.error) { msg.hidden = false; msg.textContent = "That email and password don't match."; return; }
      if (!LIVE.isAdmin()) { msg.hidden = false; msg.textContent = "This account isn't on the LOCATIONATY field team."; return; }
      A.go("#/crew/field");
    });
  });
  return true;
}

function init(api) {
  A = api; M = window.MARKET && MARKET.api;
  A.routes.unshift([/^\/crew$/, hub], [/^\/crew\/join$/, join]);
}
return { init, figureEditor, profileBlock, fieldGate };
})();
