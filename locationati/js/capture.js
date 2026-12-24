/* Field capture (#/crew/field?listing=LOC-0231) and its check in Ops (#/ops/capture/LOC-0231).
   The crew photographs and measures each room; Ops accepts or rejects every photo; accepting the
   visit fills the listing draft, so its completeness and Last verified change by themselves.
   Photos wait in IndexedDB on the phone, so a visit with no signal survives closing the page.
   Demo only so far, like the listing drafts: photos stay in this browser. */

window.CAPTURE = (() => {
"use strict";
let A;
const esc = (x) => A.esc(x);
const KEY = "loc_capture_v1";
const live = () => !!(window.LIVE && LIVE.enabled);

/* ---------- The visit: rooms, checklist, issues (localStorage) ---------- */
const VILLA = [["Majlis", 5], ["Living room", 5], ["Kitchen", 4], ["Master bedroom", 4], ["Pool deck", 4], ["Exterior and parking", 4]];
const BASIC = [["Main space", 5], ["Second space", 4], ["Restrooms and holding", 4], ["Exterior and parking", 4]];
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
function visit(id) {
  const v = read()[id]; if (v) return v;
  const d = A.findDraft(id), named = d ? d.rooms.filter((r) => r.name).map((r) => [r.name, 4, r]) : [];
  const rooms = named.length ? named : d && d.category === "Villa" ? VILLA : BASIC;
  return { listing: id, task: "FT-" + String(687 + +id.slice(4)).padStart(4, "0"), privacy: false, practice: false, status: "open", rooms: rooms.map(([name, req, r]) => ({ name, req, l: r ? r.l : "", w: r ? r.w : "", h: r ? r.h : "", skip: "" })), checks: {}, facts: {}, issues: [] };
}
const save = (v) => { const all = read(); all[v.listing] = v; try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { A.toast("This phone's storage is full. Free some space and try again."); return false; } };

/* ---------- Photos (IndexedDB) ---------- */
let dbp;
const idb = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open("loc_capture", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id" }).createIndex("listing", "listing"); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; }));
const tx = (mode, fn) => idb().then((d) => new Promise((ok, no) => { const t = d.transaction("photos", mode), r = fn(t.objectStore("photos")); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }));
const photosOf = (id) => tx("readonly", (s) => s.index("listing").getAll(id)).then((x) => x.sort((a, b) => a.at.localeCompare(b.at)));
const putPhoto = (p) => tx("readwrite", (s) => s.put(p));
const dropPhoto = (id) => tx("readwrite", (s) => s.delete(id));

/* ---------- Is a photo usable? Checked on the phone, before the crew leaves the room ---------- */
async function inspect(file, pano) {
  const img = await createImageBitmap(file), W = img.width, H = img.height, warn = [];
  const s = Math.min(1, 320 / Math.max(W, H)), w = Math.max(3, Math.round(W * s)), h = Math.max(3, Math.round(H * s));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); let sum = 0, white = 0;
  for (let i = 0; i < g.length; i++) { g[i] = .299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2]; sum += g[i]; if (g[i] > 250) white++; }
  let ls = 0, l2 = 0, n = 0;
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i, v = g[k - 1] + g[k + 1] + g[k - w] + g[k + w] - 4 * g[k]; ls += v; l2 += v * v; n++; }
  const mean = sum / g.length, sharp = l2 / n - (ls / n) ** 2;
  if (Math.max(W, H) < 1600) warn.push("Too small");
  if (mean < 45) warn.push("Too dark");
  if (mean > 225 || white / g.length > .35) warn.push("Too bright");
  if (sharp < 25) warn.push("Looks blurry");
  if (!pano && H > W) warn.push("Hold the phone sideways");
  const f = Math.min(1, 1600 / Math.max(W, H)), o = document.createElement("canvas"); o.width = Math.round(W * f); o.height = Math.round(H * f);
  o.getContext("2d").drawImage(img, 0, 0, o.width, o.height); img.close();
  return { blob: await new Promise((ok) => o.toBlob(ok, "image/jpeg", .82)), warn, ratio: W / H };
}
/* The phone asks the crew once; without a position the photo is kept and marked "No location". */
let lastPos = null, noPos = false;
const position = () => (lastPos && Date.now() - lastPos.t < 60e3 ? Promise.resolve(lastPos) : noPos || !navigator.geolocation ? Promise.resolve(null)
  : new Promise((ok) => navigator.geolocation.getCurrentPosition((p) => { lastPos = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy), t: Date.now() }; ok(lastPos); }, (e) => { noPos = e.code === 1; ok(null); }, { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 })));

/* ---------- Where to stand: a floor plan for each shot (drawn, so it works with no signal) ---------- */
const SHOTS = ["Corner A", "Corner B", "Corner C", "Corner D", "Detail"];
const SPOT = [[16, 16, 45], [84, 16, 135], [84, 64, 225], [16, 64, 315]];
function plan(k) {
  if (k > 3) return `<svg viewBox="0 0 100 80" aria-hidden="true"><rect x="8" y="8" width="84" height="64" class="cp-wall"/><rect x="40" y="28" width="20" height="24" class="cp-obj"/><circle cx="50" cy="40" r="21" class="cp-view"/></svg>`;
  const [x, y, a] = SPOT[k], at = (d, r) => { const t = (d * Math.PI) / 180; return `${(x + Math.cos(t) * r).toFixed(1)} ${(y + Math.sin(t) * r).toFixed(1)}`; };
  return `<svg viewBox="0 0 100 80" aria-hidden="true"><rect x="8" y="8" width="84" height="64" class="cp-wall"/><path d="M${x} ${y} L${at(a - 38, 56)} A56 56 0 0 1 ${at(a + 38, 56)} Z" class="cp-view"/><circle cx="${x}" cy="${y}" r="5" class="cp-cam"/></svg>`;
}
const EXAMPLE = [[/kitchen/i, "photo-1600489000022-c2086d79f9d4"], [/pool/i, "photo-1613977257365-aaae5a9817ff"], [/living/i, "photo-1618221381711-42ca8ab6e908"], [/class/i, "photo-1580582932707-520aed937b7b"], [/corridor/i, "photo-1657534076033-093b5c6047df"]];

/* Power, sound and access are written down, not only ticked: they fill the listing's Logistics. */
const CHECKS = [
  ["Owner and papers", [["owner", "Owner present and ID checked"], ["consent", "Filming consent form signed"], ["release", "Media release signed"]]],
  ["Power", [["power", "Power board photographed, rating visible"]], [["power", "Supply", "e.g. 3-phase, 63 A, 6 circuits"]]],
  ["Sound", [["sound", "Stood still and listened for one minute in the main room"], ["ac", "Air conditioning and fridges can be switched off"]], [["noise", "What you hear", "e.g. Quiet; mosque 200 m, road behind the garden"]]],
  ["Access", [["route", "Route photographed from the gate to the main room"], ["parking", "Parking spaces counted"]], [["access", "Doors, steps, lift", "e.g. Ground floor, no steps, 1.8 m gate"], ["parking", "Parking spaces", "e.g. 8", "number"]]],
  ["Before you leave", [["damage", "Existing damage recorded"], ["keys", "Keys returned to owner"]]]
];
const ALL_CHECKS = CHECKS.flatMap((c) => c[1].map(([k]) => k));

const good = (p) => p.qa !== "rejected";
const shotsOf = (ps, room) => ps.filter((p) => p.room === room && !p.pano);
const measured = (r) => +r.l > 0 && +r.w > 0 && +r.h > 0;
const roomDone = (r, ps) => !!r.skip || (shotsOf(ps, r.name).filter(good).length >= r.req && measured(r));
function missing(v, ps) {
  const n = v.rooms.filter((r) => !roomDone(r, ps)).length, c = ALL_CHECKS.filter((k) => !v.checks[k]).length, m = [];
  if (n) m.push(`${n} room${n > 1 ? "s" : ""} to finish`);
  if (c) m.push(`${c} checklist item${c > 1 ? "s" : ""} left`);
  if (!v.rooms.some((r) => !r.skip)) m.push("every room is skipped");
  return m;
}
const stamp = (p) => `${new Date(p.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" })}`;
const place = (p) => (p.gps ? `<span dir="ltr">${p.gps.lat}, ${p.gps.lng}</span> (±${p.gps.acc} m)` : "No location");

/* ---------- The crew's phone screen ---------- */
let run = 0;
async function screen(view, q) {
  const me = ++run, id = /^LOC-\d+$/.test(q.get("listing") || "") ? q.get("listing") : "LOC-0231", d = A.findDraft(id);
  A.setTitle("Crew — field capture");
  if (!d) { view.innerHTML = `<div class="crew-shell"><div class="crew-top"><h1>No field task for ${esc(id)}</h1></div><div class="crew-body"><p>Field tasks open from a listing draft.</p><a class="btn" href="#/crew/field">Open the current task</a></div></div>`; return; }
  const v = visit(id); let ps = [], broken = false, tab = "rooms", busy = false;
  let open = -1; const urls = new Map();
  const here = () => me === run && view.isConnected && location.hash.startsWith("#/crew/field");
  const url = (p) => { if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(p.blob)); return urls.get(p.id); };
  const online = () => navigator.onLine && !v.practice;
  const waiting = () => ps.filter((p) => !p.sent).length;
  try { ps = await photosOf(id); } catch (e) { console.error(e); broken = true; }
  if (!here()) return;
  open = v.rooms.findIndex((r) => !roomDone(r, ps));

  /* Send what waited, then the visit itself if it was submitted with no signal. */
  async function flush() {
    if (!online() || busy) return; busy = true;
    try {
      const w = ps.filter((p) => !p.sent); for (const p of w) { p.sent = true; await putPhoto(p); }
      const sub = v.status === "queued"; if (sub) { v.status = "submitted"; save(v); }
      if (here() && (w.length || sub)) A.toast(sub ? "Back online. The visit was sent to be checked." : `${w.length} photo${w.length > 1 ? "s" : ""} uploaded`);
    } catch (e) { console.error(e); } finally { busy = false; }
  }

  const locked = () => ["submitted", "queued", "accepted"].includes(v.status);
  const render = () => {
    const done = v.rooms.filter((r) => roomDone(r, ps)).length, n = v.rooms.length, back = ps.filter((p) => p.qa === "rejected").length, on = online();
    const banner = v.status === "accepted" ? `<div class="banner teal" style="margin:0 0 12px">Accepted. The listing is updated.</div>`
      : locked() ? `<div class="banner teal" style="margin:0 0 12px">${v.status === "queued" ? "Saved on this phone. It sends when you have signal." : "Sent. Someone in Ops is checking the photos."} <button class="link" type="button" id="reopen">Change something</button></div>`
      : back || v.status === "returned" ? `<div class="banner" role="status" style="margin:0 0 12px"><b>${back ? `${back} photo${back > 1 ? "s" : ""} to retake.` : "Sent back to you."}</b> ${esc(v.note || "The reason is on each photo.")}</div>` : "";
    view.innerHTML = `<div class="crew-shell">
      <div class="crew-top">
        <div class="row"><span class="mono">TASK ${v.task}</span><button class="net ${on ? "" : "off"}" type="button" id="net" title="Tap to practise working offline"><i></i>${on ? "Online" : "Offline, saving on phone"}</button></div>
        <h1>Capture: ${esc(d.name)}</h1>
        <div class="sub">${d.id} · ${esc(d.area)}</div>
        <div class="progress" role="img" aria-label="${done} of ${n} rooms done"><i style="width:${Math.round((done / n) * 100)}%"></i></div>
        <div class="row" style="margin-top:6px;color:#aab5bd"><span>${done} of ${n} rooms</span><span>${waiting() ? `${waiting()} waiting to upload` : "All uploaded"}</span></div>
      </div>
      <div class="crew-tabs" role="group">${[["rooms", "Rooms"], ["check", "Checklist"], ["issue", "Report issue"]].map(([k, lb]) => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${lb}</button>`).join("")}</div>
      <div class="crew-body">${broken ? `<div class="banner" role="alert" style="margin:0 0 12px">This browser can't store photos. Open the page in a normal window, not a private one.</div>` : ""}${live() ? `<div class="banner" style="margin:0 0 12px">Trial version: photos stay in this browser and don't reach the team yet.</div>` : ""}${banner}${tab === "rooms" ? rooms() : tab === "check" ? checklist() : issue()}</div>
      <div class="crew-foot"><button class="btn" type="button" id="saveV">Save</button><button class="btn btn-ink" type="button" id="submitQA" ${locked() ? "disabled" : ""}>Submit for check</button></div>
    </div>`;
  };

  const tile = (p, i) => `<figure class="cp-shot ${p.qa === "rejected" ? "bad" : p.warn.length ? "warn" : ""}"><img src="${url(p)}" alt="${esc(p.room)}, ${esc(p.slot)}">
    <figcaption>${p.qa === "rejected" ? `<b>Retake: ${esc(p.reason)}</b>` : p.warn.length ? `<b>${p.warn.map(esc).join(", ")}</b>` : `<span>${esc(p.slot)}</span>`}<span>${stamp(p)}</span><span>${p.gps ? "Location saved" : "No location"} · ${p.sent ? "Uploaded" : "Waiting"}</span>${locked() ? "" : `<button class="link" type="button" data-rm="${p.id}">Remove</button>`}</figcaption></figure>`;
  const rooms = () => {
    if (!v.privacy) return `<section class="cp-priv"><h2>Before the first photo</h2><p>These photos are published. Keep private things out of every frame.</p><ul><li>No people, and no faces in mirrors or screens</li><li>No documents, medicine, letters or family photos</li><li>No car plates or house numbers</li></ul><p>Ask the owner to move them. If you can't avoid something, skip the shot and report it.</p><button class="cap-btn" type="button" id="privOk">I've checked, start</button></section>`;
    return `<p class="small muted" style="margin:0 0 12px">Stand where the plan shows, phone sideways at 1.5 m, doors open and lights on. Keep people, papers and car plates out of frame.</p>` + v.rooms.map((r, i) => {
      const mine = shotsOf(ps, r.name), ok = mine.filter(good), is = open === i, ex = (EXAMPLE.find(([re]) => re.test(r.name)) || [])[1], panos = ps.filter((p) => p.room === r.name && p.pano);
      const used = new Set(ok.map((p) => p.slot)), left = SHOTS.slice(0, r.req).map((s, k) => [s, k]).filter(([s]) => !used.has(s)).slice(0, Math.max(0, r.req - ok.length));
      const bad = mine.some((p) => !good(p));
      return `<div class="room"><button class="room-h" type="button" data-room="${i}" aria-expanded="${is}"><span><b>${esc(r.name)}</b>${r.skip ? `<span class="tag">Skipped</span>` : bad ? `<span class="tag red">Retake</span>` : roomDone(r, ps) ? `<span class="tag green">Done</span>` : `<span class="tag">${ok.length}/${r.req} photos</span>`}</span><span aria-hidden="true">${is ? "−" : "+"}</span></button>
        <div class="room-b" ${is ? "" : "hidden"}>${r.skip ? `<p style="margin:0">Skipped: ${esc(r.skip)}</p>${locked() ? "" : `<button class="btn" type="button" data-unskip="${i}">Capture this room after all</button>`}` : `
          ${ex ? `<figure class="cp-ex"><img src="${A.IMG(ex, 600)}" alt="" onerror="this.parentNode.remove()"><figcaption>Example of a good photo</figcaption></figure>` : ""}
          <div class="cp-shots">${mine.map(tile).join("")}${left.map(([s, k]) => `<label class="cp-shot todo">${plan(k)}<span>${s}</span>${locked() ? "" : `<input type="file" accept="image/*" capture="environment" data-cap="${i}" data-slot="${s}">`}</label>`).join("")}</div>
          ${locked() ? "" : `<label class="cap-btn"><input type="file" accept="image/*" capture="environment" multiple data-cap="${i}">${left.length ? `Take photo: ${left[0][0]}` : "Add another photo"}</label>`}
          <div class="cp-360"><b>360 photo</b> <span class="small muted">Optional. Needs a 360 camera such as Insta360 or Ricoh Theta. Export the photo as JPG and add it here. A phone panorama doesn't work.</span>${panos.map(tile).join("")}${locked() ? "" : `<label class="btn"><input type="file" accept="image/jpeg" data-cap="${i}" data-pano="1" hidden>Add 360 photo</label>`}</div>
          <div class="meas">${["l", "w", "h"].map((k) => `<label>${{ l: "Length (m)", w: "Width (m)", h: "Ceiling (m)" }[k]}<input type="number" step="0.01" min="0" max="500" inputmode="decimal" value="${esc(r[k] || "")}" data-m="${i}" data-k="${k}" ${locked() ? "disabled" : ""}></label>`).join("")}</div>
          ${locked() ? "" : `<form class="cp-skip" data-skip="${i}"><label class="small muted" for="sk${i}">Can't capture this room?</label><div><select id="sk${i}" name="why"><option value="">Choose a reason</option>${["Locked or no access", "Owner said no", "In use today", "Not in this property"].map((o) => `<option>${o}</option>`).join("")}</select><button class="btn" type="submit">Skip</button></div></form>`}`}</div></div>`;
    }).join("") + (locked() ? "" : `<form class="cp-add" id="addRoomF"><label for="arN" class="sr-only">Room name</label><input id="arN" name="name" maxlength="40" placeholder="Another room, e.g. Garden" autocomplete="off"><button class="btn" type="submit">Add room</button></form>`);
  };
  const checklist = () => CHECKS.map(([h, items, facts = []]) => `<section class="cp-chk"><h2>${h}</h2>${items.map(([k, lb]) => `<label class="crew-check"><input type="checkbox" data-chk="${k}" ${v.checks[k] ? "checked" : ""} ${locked() ? "disabled" : ""}> ${lb}</label>`).join("")}${facts.map(([k, lb, ph, type]) => `<label class="cp-fact">${lb}<input type="${type || "text"}" ${type ? 'min="0" inputmode="numeric"' : 'maxlength="160"'} data-fact="${k}" value="${esc(v.facts[k] ?? "")}" placeholder="${ph}" ${locked() ? "disabled" : ""}></label>`).join("")}</section>`).join("");
  const issue = () => `<form id="issueForm" class="form" style="gap:16px" novalidate>
    <div class="field"><label for="sev">Severity</label><select id="sev" name="sev"><option value="">Choose…</option><option>Low — cosmetic</option><option>Medium — needs repair</option><option>High — safety or major damage</option></select></div>
    <div class="field"><label for="where">Where</label><select id="where" name="where">${v.rooms.map((r) => `<option>${esc(r.name)}</option>`).join("")}</select></div>
    <div class="field"><label for="what">What happened</label><textarea id="what" name="what" maxlength="600" placeholder="e.g. Scratch on the dining table, 10 cm, there before we came in"></textarea></div>
    <button class="btn btn-ink btn-block" type="submit">Save report</button>
    <p class="small muted">Ops sees the report with this visit. Nothing is charged to anyone automatically.</p></form>${v.issues.length ? `<h2 class="cp-h">Reported on this visit</h2>${v.issues.map((x) => `<div class="cp-issue"><b>${esc(x.where)}</b> <span class="tag ${/^High/.test(x.sev) ? "red" : "amber"}">${esc(x.sev.split(" — ")[0])}</span><div>${esc(x.what)}</div></div>`).join("")}` : ""}`;

  async function add(files, i, slot, pano) {
    const r = v.rooms[i], where = position(), fresh = []; let kept = 0, flagged = 0;
    A.toast(files.length > 1 ? "Checking the photos…" : "Checking the photo…");
    for (const f of files) {
      let x; try { x = await inspect(f, pano); } catch { A.toast(`Couldn't read ${f.name}. Use a JPG or PNG photo.`, 4000); continue; }
      if (pano && Math.abs(x.ratio - 2) > .1) { A.toast("That isn't a full 360 photo. It should be twice as wide as it is tall.", 5000); continue; }
      const used = new Set(shotsOf(ps, r.name).filter(good).map((p) => p.slot));
      const p = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, listing: id, room: r.name, slot: pano ? "360" : slot && !used.has(slot) ? slot : SHOTS.slice(0, r.req).find((s) => !used.has(s)) || "Extra", pano: !!pano, at: new Date().toISOString(), gps: null, warn: x.warn, blob: x.blob, sent: false, qa: "" };
      try { await putPhoto(p); } catch (e) { console.error(e); A.toast("This phone couldn't save the photo. Free some space and try again.", 5000); break; }
      const old = ps.find((o) => o.room === r.name && o.slot === p.slot && !good(o)); if (old) { await dropPhoto(old.id).catch(() => {}); ps = ps.filter((o) => o !== old); }
      ps.push(p); fresh.push(p); kept++; if (x.warn.length) flagged++;
    }
    // The position can take seconds: the photo is already safe, so it is added when it arrives.
    where.then(async (g) => { if (!g) return; for (const p of fresh) { p.gps = { lat: g.lat, lng: g.lng, acc: g.acc }; if (ps.includes(p)) await putPhoto(p); } if (here() && !view.contains(document.activeElement)) render(); }).catch((e) => console.error(e));
    if (!kept) { if (here()) render(); return; }
    save(v); const on = online(); if (on) await flush();
    if (!here()) return;
    render(); A.toast(flagged ? `${flagged} photo${flagged > 1 ? "s need" : " needs"} a second look before you leave the room` : on ? `${kept} photo${kept > 1 ? "s" : ""} uploaded` : "Saved on this phone. Uploads when you're online.", flagged ? 5000 : undefined);
  }

  view.onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; render(); return; }
    if (b.dataset.room) { open = open === +b.dataset.room ? -1 : +b.dataset.room; render(); return; }
    if (b.id === "net") { v.practice = !v.practice; save(v); if (!v.practice && !navigator.onLine) A.toast("This phone has no signal"); await flush(); if (here()) render(); return; }
    if (b.id === "privOk") { v.privacy = true; save(v); position(); if (open < 0) open = 0; render(); return; }
    if (b.id === "saveV") { if (save(v)) A.toast("Saved on this phone"); return; }
    if (b.id === "reopen") { v.status = "open"; save(v); render(); return; }
    if (b.dataset.unskip) { v.rooms[+b.dataset.unskip].skip = ""; save(v); render(); return; }
    if (b.dataset.rm) { if (!A.armed(b, "Remove?")) return; await dropPhoto(b.dataset.rm); ps = ps.filter((p) => p.id !== b.dataset.rm); if (here()) render(); return; }
    if (b.id === "submitQA") {
      const m = missing(v, ps); if (m.length) { A.toast("Not ready: " + m.join(", "), 4500); return; }
      v.status = online() ? "submitted" : "queued"; v.note = ""; v.sentOn = A.TODAY;
      if (!save(v)) return; A.toast(v.status === "queued" ? "Saved. It sends when you're back online." : "Sent to be checked"); render();
    }
  };
  view.onchange = (e) => {
    const c = e.target; if (locked()) return;
    if (c.dataset.cap != null) { if (c.files.length) add([...c.files], +c.dataset.cap, c.dataset.slot, c.dataset.pano); return; }
    if (c.dataset.m != null) { const r = v.rooms[+c.dataset.m], was = roomDone(r, ps); r[c.dataset.k] = +c.value > 0 ? +c.value : ""; save(v); if (was !== roomDone(r, ps)) render(); return; }
    if (c.dataset.chk) { v.checks[c.dataset.chk] = c.checked; save(v); return; }
    if (c.dataset.fact) { v.facts[c.dataset.fact] = c.value.trim(); save(v); }
  };
  view.onsubmit = (e) => {
    const f = e.target; e.preventDefault();
    if (f.dataset.skip) { if (!f.why.value) { A.toast("Choose a reason first"); return; } v.rooms[+f.dataset.skip].skip = f.why.value; save(v); open = v.rooms.findIndex((r) => !roomDone(r, ps)); render(); return; }
    if (f.id === "addRoomF") { const n = f.elements.name.value.trim(); if (!n) return; if (v.rooms.some((r) => r.name.toLowerCase() === n.toLowerCase())) { A.toast("That room is already on the list"); return; } v.rooms.push({ name: n, req: 4, l: "", w: "", h: "", skip: "" }); open = v.rooms.length - 1; save(v); render(); return; }
    if (f.id === "issueForm") { if (!f.sev.value || !f.what.value.trim()) { A.toast("Add severity and a description"); return; } v.issues.push({ sev: f.sev.value, where: f.where.value, what: f.what.value.trim(), at: new Date().toISOString() }); if (!save(v)) return; A.toast("Report saved with this visit"); render(); }
  };
  const net = () => { if (!here()) { removeEventListener("online", net); removeEventListener("offline", net); urls.forEach((u) => URL.revokeObjectURL(u)); return; } flush().then(() => here() && render()); };
  addEventListener("online", net); addEventListener("offline", net);
  await flush(); if (here()) render();
}

/* ---------- Ops: check the visit ---------- */
const REASONS = ["Person or private item visible", "Blurry", "Too dark", "Wrong angle", "Lights off or doors closed"];
async function check(main, id) {
  const d = A.findDraft(id), v = read()[id]; A.setTitle("Check field visit — Ops");
  const top = (sub) => `<div class="small"><a href="#/ops/inventory">← Listings</a></div><div class="ops-top"><div><h1>Field visit: ${esc(d ? d.name : id)}</h1><div class="muted">${sub}</div></div>${d ? `<a class="btn btn-sm" href="#/ops/listing/${id}">Open listing</a>` : ""}</div>`;
  if (!d || !v) { main.innerHTML = top("Nothing captured yet") + `<section class="box"><div class="td-none">The crew hasn't started this visit. <a href="#/crew/field?listing=${encodeURIComponent(id)}" target="_blank" rel="noopener">Open the field task ↗</a></div></section>`; return; }
  let ps = []; try { ps = await photosOf(id); } catch (e) { console.error(e); }
  if (!main.isConnected || !location.hash.startsWith("#/ops/capture/" + id)) return;
  const urls = ps.map((p) => URL.createObjectURL(p.blob)), ready = v.status === "submitted";
  const draw = () => {
    const bad = ps.filter((p) => p.qa === "rejected").length;
    main.innerHTML = top(`<span class="mono">${v.task}</span> · ${{ open: "Crew still working", queued: "Waiting for the crew's signal", submitted: "Ready to check", returned: "Sent back to the crew", accepted: "Accepted" }[v.status]}`) + `
      ${v.rooms.map((r) => { const mine = ps.map((p, i) => [p, i]).filter(([p]) => p.room === r.name); return `<section class="box cq-room"><div class="box-h"><h2>${esc(r.name)}</h2><span class="muted small">${r.skip ? `Skipped: ${esc(r.skip)}` : measured(r) ? `${r.l} × ${r.w} m, ceiling ${r.h} m` : "Not measured"}</span></div>${mine.length ? `<div class="cq-grid">${mine.map(([p, i]) => `<figure class="${p.qa === "rejected" ? "bad" : ""}"><a href="${urls[i]}" target="_blank" rel="noopener"><img src="${urls[i]}" alt="${esc(p.room)}, ${esc(p.slot)}"></a><figcaption><b>${esc(p.slot)}</b> ${p.warn.map((w) => `<span class="tag amber">${esc(w)}</span>`).join(" ")}<div class="small muted">${stamp(p)}<br>${place(p)}</div>
        ${ready ? `<select data-qa="${i}" aria-label="Result for ${esc(p.room)}, ${esc(p.slot)}"><option value="">Good</option>${REASONS.map((x) => `<option ${p.reason === x && p.qa === "rejected" ? "selected" : ""}>${x}</option>`).join("")}</select>` : p.qa === "rejected" ? `<span class="tag red">${esc(p.reason)}</span>` : ""}</figcaption></figure>`).join("")}</div>` : r.skip ? "" : `<div class="td-none">No photos.</div>`}</section>`; }).join("")}
      <section class="box cq-room"><div class="box-h"><h2>Power, sound and access</h2></div><div class="cq-facts">${[["Power", v.facts.power], ["Sound", v.facts.noise], ["AC can be switched off", v.checks.ac ? "Yes" : "No"], ["Access", v.facts.access], ["Parking spaces", v.facts.parking], ["Media release signed", v.checks.release ? "Yes" : "No"]].map(([a, b]) => `<div><span class="muted small">${a}</span><div>${esc(b || "Not filled in")}</div></div>`).join("")}</div></section>
      ${v.issues.length ? `<section class="box cq-room"><div class="box-h"><h2>Reported issues</h2></div>${v.issues.map((x) => `<div class="qrow"><span class="pri ${/^High/.test(x.sev) ? "high" : "med"}"></span><div><div class="t">${esc(x.what)}</div><div class="s">${esc(x.where)} · ${esc(x.sev)}</div></div></div>`).join("")}</section>` : ""}
      ${ready ? `<div class="cq-act">${bad ? `<label for="cqN">Note to the crew (optional)</label><textarea id="cqN" rows="2" maxlength="300"></textarea><button class="btn btn-ink" type="button" id="cqBack">Send ${bad} photo${bad > 1 ? "s" : ""} back to retake</button>` : `<button class="btn btn-ink" type="button" id="cqOk">Accept and update the listing</button><p class="muted small">Adds the photos, room sizes, power, sound and access to the draft, and sets Last verified to the day of the visit.</p>`}</div>` : ""}`;
  };
  main.onchange = async (e) => { const s = e.target.closest("[data-qa]"); if (!s) return; const p = ps[+s.dataset.qa]; p.qa = s.value ? "rejected" : ""; p.reason = s.value; await putPhoto(p); if (main.isConnected) draw(); };
  main.onclick = async (e) => {
    if (e.target.id === "cqBack") { v.status = "returned"; v.note = A.$("#cqN").value.trim(); save(v); A.toast("Sent back to the crew"); draw(); }
    if (e.target.id === "cqOk") { e.target.disabled = true; await accept(id, v, ps); if (main.isConnected) draw(); }
  };
  draw();
}
async function accept(id, v, ps) {
  const d = A.findDraft(id), day = v.sentOn || A.TODAY, before = A.completeness(d);
  v.rooms.filter((r) => !r.skip && measured(r)).forEach((r) => { const ex = d.rooms.find((x) => x.name === r.name); if (ex) Object.assign(ex, { l: r.l, w: r.w, h: r.h }); else d.rooms.push({ name: r.name, l: r.l, w: r.w, h: r.h, doors: "" }); });
  const flat = ps.filter((p) => !p.pano && good(p));
  d.photos = d.photos.filter((p) => !p.capture);   // a second visit replaces the first one's photos
  // Two views of each room: browser storage holds only a few megabytes. The rest stay with the visit.
  for (const r of v.rooms) for (const p of flat.filter((x) => x.room === r.name).slice(0, 2)) d.photos.push({ src: await A.shrinkImage(p.blob, 900), caption: `${p.room}, ${p.slot.toLowerCase()}`, room: p.room, rights: !!v.checks.release, capture: v.task });
  const L = d.logistics, F = v.facts;
  if (F.power) L.power = F.power; if (F.access) L.access = F.access; if (F.noise) L.noise = F.noise; if (F.parking !== "" && F.parking != null) L.parking = +F.parking;
  d.measuredOn = day; d.rights.verifiedOn = day; if (v.checks.release) d.rights.mediaRelease = true; if (ps.some((p) => p.pano && good(p))) d.rights.has360 = true;
  A.logHistory(d, `Field visit ${v.task} accepted: ${flat.length} photos, ${v.rooms.filter((r) => !r.skip).length} rooms`);
  if (!A.putDraft(d)) return;   // storage full: putDraft has said so, and the visit can be accepted again
  v.status = "accepted"; save(v); A.toast(`Listing updated: ${before}% to ${A.completeness(d)}% complete`, 4500);
}
/* For the Listings table: "" or what the visit needs. */
const state = (id) => { const v = read()[id]; return v ? v.status : ""; };

function init(api) { A = api; }
return { init, screen, check, state };
})();
