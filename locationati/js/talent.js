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

/* ---------- 3D profile editor (inside the listing editor) ----------
   Step 1 base body · Step 2 measurements · Step 3 face photo · Step 4 look. Saved with the profile. */
function figureEditor(el, value, onChange) {
  const MQ = Q();
  let b = MQ.normalize(value || {});
  const sw = (name, list, val) => `<div class="fe-sw" role="radiogroup">${list.map(([lb, c]) => `<label title="${esc(lb)}"><input type="radio" name="${name}" value="${c}" ${c === val ? "checked" : ""}><span style="--c:${c}"></span><em>${esc(lb)}</em></label>`).join("")}</div>`;
  const seg = (name, list, val) => `<div class="fe-seg">${list.map((o) => `<label><input type="radio" name="${name}" value="${esc(o)}" ${o === val ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div>`;
  const num = (k, lb, unit = "cm", ph = "") => `<label class="fe-num"><span>${lb}</span><input type="number" inputmode="decimal" name="fe_${k}" value="${esc(b[k])}" placeholder="${esc(ph)}" min="0" max="300"><i>${unit}</i></label>`;
  const ty = () => { const sc = b.height / (b.body === "Masculine" ? 176 : 164), m = b.body === "Masculine"; return { shoulder: Math.round((m ? 41 : 37) * sc), arm: Math.round((m ? 61 : 56) * sc), inseam: Math.round((m ? 81 : 76) * sc), neck: Math.round((m ? 38 : 32) * Math.sqrt(sc)) }; };
  const t0 = ty();
  el.innerHTML = `<div class="fe">
    <div class="fe-stage"><div class="fe-3d"><span class="mq-load">Building your 3D body double…</span></div></div>
    <div class="fe-ctl">
      <div class="fe-step"><b>1</b><span>Base body</span></div>
      <div class="fe-row"><span class="fe-l">Body</span>${seg("fe_body", ["Feminine", "Masculine"], b.body)}</div>
      <div class="fe-row"><span class="fe-l">Build</span>${seg("fe_build", MQ.BUILDS, b.build)}</div>
      <div class="fe-step"><b>2</b><span>Measurements</span><small>Leave a box empty to use what's typical for the height.</small></div>
      <div class="fe-row"><span class="fe-l">Height</span><div class="fe-range"><input type="range" name="fe_height" min="120" max="210" value="${b.height}" aria-label="Height in cm"><output>${b.height} cm</output></div></div>
      <div class="fe-nums">${num("weight", "Weight", "kg", "auto")}${num("chest", b.body === "Feminine" ? "Bust" : "Chest")}${num("waist", "Waist")}${num("hips", "Hips")}
        ${num("shoulder", "Shoulders", "cm", t0.shoulder)}${num("arm", "Arm length", "cm", t0.arm)}${num("inseam", "Inseam", "cm", t0.inseam)}${num("neck", "Neck", "cm", t0.neck)}
        <label class="fe-num"><span>Shoe (EU)</span><input type="text" name="fe_shoe" value="${esc(b.shoe)}" placeholder="40" maxlength="6"></label></div>
      <div class="fe-step"><b>3</b><span>Face photo</span><small>Optional. Shapes the 3D face and skin tone from your proportions.</small></div>
      <div class="fe-face">
        <label class="btn btn-sm fe-upload"><input type="file" accept="image/jpeg,image/png,image/webp" hidden data-face-file> Upload a front-facing photo</label>
        <button type="button" class="link small" data-face-clear ${Object.keys(b.face).length ? "" : "hidden"}>Remove face shaping</button>
        <p class="fe-face-msg small muted" aria-live="polite">${Object.keys(b.face).length ? "Face shape applied from your photo." : "Your photo is analysed on this device and is never uploaded or stored."}</p>
        <p class="fe-note">Matches face <b>shape</b> (width, jaw, nose, mouth, eyes) and skin tone. A photographic likeness needs a separate 3D face-reconstruction service, which isn't connected yet.</p>
      </div>
      <div class="fe-step"><b>4</b><span>Look</span></div>
      <div class="fe-row"><span class="fe-l">Skin tone</span>${sw("fe_skin", MQ.SKIN, b.skin)}${MQ.SKIN.some(([, c]) => c === b.skin) ? "" : `<span class="fe-custom" style="--c:${b.skin}">From photo</span>`}</div>
      <div class="fe-row"><span class="fe-l">Hair</span>${seg("fe_hairStyle", MQ.HAIR_STYLES, b.hairStyle)}</div>
      <div class="fe-row"><span class="fe-l" data-colour-label>${/Hijab|Ghutra/.test(b.hairStyle) ? "Colour" : "Hair colour"}</span>${sw("fe_hairColor", MQ.HAIR, b.hairColor)}</div>
      <div class="fe-row"><span class="fe-l">Eyes</span>${sw("fe_eyes", MQ.EYES, b.eyes)}</div>
      <p class="fe-built small muted" aria-live="polite"></p>
    </div>
  </div>`;
  const stage = el.querySelector(".fe-3d");
  let view = null, frame = 0, face = { ...b.face }, skinFromPhoto = MQ.SKIN.some(([, c]) => c === b.skin) ? "" : b.skin;
  MQ.mount(stage, b, { controls: true, rings: true }).then((v) => { view = v; stage.classList.add("on"); built(); }, (e) => { console.error(e); stage.classList.add("fig-fail"); stage.querySelector(".mq-load").textContent = "3D preview couldn't load. Your details are still saved."; });
  const val = (n) => { const x = el.querySelector(`[name="${n}"]:checked`) || el.querySelector(`[name="${n}"]:not([type=radio])`); return x ? x.value : ""; };
  const read = () => ({ body: val("fe_body"), height: +val("fe_height"), build: val("fe_build"), weight: val("fe_weight"), chest: val("fe_chest"), waist: val("fe_waist"), hips: val("fe_hips"),
    shoulder: val("fe_shoulder"), arm: val("fe_arm"), inseam: val("fe_inseam"), neck: val("fe_neck"), shoe: val("fe_shoe").trim(),
    skin: val("fe_skin") || skinFromPhoto, hairStyle: val("fe_hairStyle"), hairColor: val("fe_hairColor"), eyes: val("fe_eyes"), face });
  // Tell the person what the model actually measures (tape slices of the real mesh).
  let bt = 0;
  const built = () => { clearTimeout(bt); bt = setTimeout(() => MQ.measure(b).then((m) => { el.querySelector(".fe-built").textContent = `3D model measures: ${b.body === "Feminine" ? "bust" : "chest"} ${m.chest} · waist ${m.waist} · hips ${m.hips} cm.`; }, () => {}), 400); };
  const apply = (k) => {
    const next = read();
    if (k === "body" || k === "build") { delete next.chest; delete next.waist; delete next.hips; }   // fresh typical measurements
    if (k === "body") next.hairStyle = next.body === "Masculine" ? (/Long|Ponytail|Hijab|Bob/.test(next.hairStyle) ? "Short" : next.hairStyle) : (/Ghutra/.test(next.hairStyle) ? "Long" : next.hairStyle);
    b = MQ.normalize(next);
    if (k === "body" || k === "build") { ["chest", "waist", "hips"].forEach((m) => { el.querySelector(`[name="fe_${m}"]`).value = b[m]; }); el.querySelector('[name="fe_chest"]').previousElementSibling.textContent = b.body === "Feminine" ? "Bust" : "Chest"; }
    if (k === "body") el.querySelectorAll('[name="fe_hairStyle"]').forEach((r) => { r.checked = r.value === b.hairStyle; });
    if (k === "body" || k === "height") { const t = ty(); ["shoulder", "arm", "inseam", "neck"].forEach((m) => { el.querySelector(`[name="fe_${m}"]`).placeholder = t[m]; }); }
    el.querySelector(".fe-range output").textContent = `${b.height} cm`;
    el.querySelector("[data-colour-label]").textContent = /Hijab|Ghutra/.test(b.hairStyle) ? "Colour" : "Hair colour";
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { view?.update(b); onChange(b); built(); });
  };
  el.addEventListener("input", (e) => {
    if (!e.target.name?.startsWith("fe_")) return;
    e.stopPropagation();                                         // the listing form refreshes its preview from onChange instead
    if (e.target.name === "fe_skin") { skinFromPhoto = ""; el.querySelector(".fe-custom")?.remove(); }
    apply(e.target.name.slice(3));
  });
  // Face photo → face-shape weights + skin tone, all on this device.
  const msg = el.querySelector(".fe-face-msg"), clearBtn = el.querySelector("[data-face-clear]");
  el.querySelector("[data-face-file]").addEventListener("change", async (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    if (!/^image\//.test(file.type) || file.size > 12e6) { msg.textContent = "Please choose a JPG or PNG photo under 12 MB."; return; }
    msg.textContent = "Reading your face proportions…";
    try {
      const r = await analyseFace(file);
      face = r.face; skinFromPhoto = r.skin;
      el.querySelectorAll('[name="fe_skin"]').forEach((x) => { x.checked = false; });
      el.querySelector(".fe-custom")?.remove();
      el.querySelector('[name="fe_skin"]').closest(".fe-sw").insertAdjacentHTML("afterend", `<span class="fe-custom" style="--c:${r.skin}">From photo</span>`);
      clearBtn.hidden = false;
      msg.textContent = r.note || "Face shape and skin tone applied. Turn the model or tap Face to compare.";
      apply("face"); view?.view("face");
    } catch (err) { console.warn(err); msg.textContent = err.userMessage || "We couldn't find a clear face in that photo. Try a well-lit, front-facing photo."; }
  });
  clearBtn.addEventListener("click", () => { face = {}; skinFromPhoto = ""; el.querySelector(".fe-custom")?.remove(); const first = el.querySelector('[name="fe_skin"][value="' + MQ.SKIN[3][1] + '"]'); if (first) first.checked = true; clearBtn.hidden = true; msg.textContent = "Face shaping removed."; apply("face"); });
  onChange(b);
}

/* ---------- Face analysis (MediaPipe Face Landmarker, runs in the browser) ----------
   Measures proportions against typical adult averages and turns the differences into face-shape
   weights (-1…1). Not a photographic likeness: that needs a reconstruction service — set
   window.LOC_FACE_SERVICE (see js/config.js) to an endpoint that returns { face, skin }. */
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MP_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
let landmarker = null;
async function getLandmarker() {
  if (landmarker) return landmarker;
  const vision = await import(`${MP}/vision_bundle.mjs`);
  const files = await vision.FilesetResolver.forVisionTasks(`${MP}/wasm`);
  landmarker = await vision.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MP_MODEL }, runningMode: "IMAGE", numFaces: 1 });
  return landmarker;
}
const NORMS = { faceW: [1.55, .08], jawW: [1.2, .09], headH: [2.05, .12], chinH: [.24, .025], foreheadH: [.32, .03], noseW: [.39, .045], noseL: [.28, .025], mouthW: [.56, .05], lipsH: [.36, .07], eyeSize: [.32, .025], eyeGap: [.36, .03] };
async function analyseFace(file) {
  const img = await createImageBitmap(file);
  const svc = window.LOC_FACE_SERVICE;
  if (svc) {                                                    // optional external reconstruction service
    const fd = new FormData(); fd.append("photo", file);
    const r = await fetch(svc, { method: "POST", body: fd }); if (!r.ok) throw new Error("face service " + r.status);
    const j = await r.json(); if (j.face) return { face: j.face, skin: j.skin || "#c68f63", note: "Face reconstructed by the connected service." };
  }
  const fl = await getLandmarker();
  const res = fl.detect(img);
  const L = res.faceLandmarks && res.faceLandmarks[0];
  if (!L) { const e = new Error("no face"); e.userMessage = "No face found. Use a clear, front-facing photo with the whole face visible."; throw e; }
  const W = img.width, H = img.height, P = (i) => [L[i].x * W, L[i].y * H], d = (a, b) => Math.hypot(P(a)[0] - P(b)[0], P(a)[1] - P(b)[1]);
  const B = d(33, 263), faceH = d(10, 152);
  if (B < 40) { const e = new Error("small"); e.userMessage = "The face is too small in that photo. Use a closer photo (head and shoulders)."; throw e; }
  const mid = (P(33)[0] + P(263)[0]) / 2;
  if (Math.abs(P(1)[0] - mid) / B > .14) { const e = new Error("turned"); e.userMessage = "The face is turned to the side. Please use a straight, front-facing photo."; throw e; }
  const r = {
    faceW: d(234, 454) / B, jawW: d(172, 397) / B, headH: faceH / B, chinH: d(14, 152) / faceH, foreheadH: d(10, 168) / faceH,
    noseW: d(129, 358) / B, noseL: d(168, 2) / faceH, mouthW: d(61, 291) / B, lipsH: d(0, 17) / d(61, 291),
    eyeSize: (d(33, 133) + d(263, 362)) / 2 / B, eyeGap: d(133, 362) / B
  };
  const face = {};
  for (const k in NORMS) { const [m, s] = NORMS[k], z = (r[k] - m) / s; face[k] = Math.round(Math.max(-.6, Math.min(.6, z * .35)) * 100) / 100; }
  // Skin tone: average of small cheek and forehead patches.
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  let R = 0, G = 0, Bl = 0, n = 0;
  for (const i of [50, 280, 151]) { const [x, y] = P(i), s = Math.max(3, Math.round(B * .05)), px = g.getImageData(Math.max(0, x - s), Math.max(0, y - s), s * 2, s * 2).data; for (let k = 0; k < px.length; k += 4) { R += px[k]; G += px[k + 1]; Bl += px[k + 2]; n++; } }
  const hex = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");
  return { face, skin: `#${hex(R / n)}${hex(G / n)}${hex(Bl / n)}` };
}

/* ---------- Public 3D profile (item page) ---------- */
function profileBlock(body) {
  const MQ = Q(), b = MQ.normalize(body);
  const name = (list, c) => (list.find(([, x]) => x === c) || [""])[0];
  const stat = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "";
  return `<section class="block mq-block"><h2 class="label" style="margin-bottom:12px">Physical profile</h2>
    <div class="mq-wrap">
      <div class="mq-view" data-mq="${esc(JSON.stringify(b))}"><span class="mq-load">Loading 3D body double…</span></div>
      <dl class="mq-stats">
        ${stat("Height", `${b.height} cm`)}${stat(b.body === "Feminine" ? "Bust" : "Chest", `${b.chest} cm`)}${stat("Waist", `${b.waist} cm`)}${stat("Hips", `${b.hips} cm`)}${stat("Shoe (EU)", b.shoe)}${stat("Build", b.build)}${stat("Weight", b.weight ? `${b.weight} kg` : "")}${stat("Shoulders", b.shoulder ? `${b.shoulder} cm` : "")}${stat("Arm length", b.arm ? `${b.arm} cm` : "")}${stat("Inseam", b.inseam ? `${b.inseam} cm` : "")}${stat("Neck", b.neck ? `${b.neck} cm` : "")}
        <div><dt>Skin</dt><dd><span class="mq-dot" style="--c:${b.skin}"></span>${esc(name(MQ.SKIN, b.skin) || "Custom")}</dd></div>
        <div><dt>Hair</dt><dd><span class="mq-dot" style="--c:${b.hairColor}"></span>${esc(b.hairStyle)}</dd></div>
        <div><dt>Eyes</dt><dd><span class="mq-dot" style="--c:${b.eyes}"></span>${esc(name(MQ.EYES, b.eyes))}</dd></div>
      </dl>
    </div></section>`;
}
// Start 3D viewers only when they scroll into view (keeps pages fast).
const viewIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; viewIO.unobserve(e.target); startView(e.target); }), { rootMargin: "100px" }) : null;
function startView(el) {
  let body; try { body = JSON.parse(el.dataset.mq); } catch { return; }
  Q().mount(el, body, { controls: true, rings: false }).then(() => el.classList.add("on"), (e) => { console.error(e); el.classList.add("fig-fail"); const l = el.querySelector(".mq-load"); if (l) l.textContent = "3D view couldn't load on this device."; });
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
    if (navigator.webdriver) return;                                  // automated test browsers: keep one figure
    let seen = true; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(el);
    showTimer = setInterval(() => {
      if (!el.isConnected) { clearInterval(showTimer); io.disconnect(); return; }
      if (!seen || document.hidden) return;                          // only change while someone can see it
      i = (i + 1) % SHOWCASE.length; v.update(SHOWCASE[i]);
    }, 6000);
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
      <p class="ch-links">${v ? "" : `Already listed? <a href="#/portal/login?next=%23%2Fportal">Sign in</a> · `}Casting agency? <a href="#/portal/signup?cat=casting">List your whole cast</a></p>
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
        if (r.confirm) { msg.hidden = false; msg.className = "banner green"; msg.textContent = `Almost done: we sent a link to ${v.email}. Click it on this device to confirm your email and finish your profile.`; M.offerResend(msg, v.email, "portal"); return; }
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
      if (r.error) { msg.hidden = false; msg.textContent = r.error === "confirm" ? "Please confirm your email first — check your inbox." : r.error === "unavailable" ? "We couldn't load your account just now. Please try again." : "That email and password don't match."; if (r.error === "confirm") M.offerResend(msg, f.email.value.trim(), "portal"); return; }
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
