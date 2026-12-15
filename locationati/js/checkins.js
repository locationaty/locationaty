/* Arrival check-ins with photo proof (brief §07 "Execute", §08). Every field supplier checks in on
   arrival with a photo (the parked caravan, the delivered kit, the finished setup); the time is the
   server's, and the phone's position is saved only if they choose to share it. Directors are
   exempt. On time / late / absent is worked out from the check-in and the start, never stored.
   Supplier studio → job (check in), Ops → project line (arrival proof). Table: supabase/checkins.sql
   (suppliers use check_in()). Photos: js/evidence.js. */

window.CHECKINS = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M = 60e3, H = 36e5;
const nowISO = () => new Date().toISOString();
const GRACE = 10, ABSENT = 60, SOON = 30;   // minutes; same as public.arrival_status()

/* ---------- Demo: a shoot happening today, so the field board has something live to show ---------- */
(() => {
  if (typeof PROJECTS_SEED === "undefined") return;
  const t = (min) => new Date(Math.floor(Date.now() / (5 * M)) * 5 * M + min * M).toISOString();
  const day = (min, hrs = 10) => ({ starts_at: t(min), ends_at: t(min + hrs * 60) });
  PROJECTS_SEED.projects.push({ id: "PRJ-103", title: "Sports drink spot — warehouse day", client_name: "Hind M.", client_company: "Northlight Studio", client_contact: "hind@northlight.example", request_ref: null, status: "confirmed", owner: "ST-noura", notes: "Two-camera day in the warehouse. Unit base in the yard.", created_at: t(-14 * 24 * 60), updated_at: t(-60) });
  const base = { project_id: "PRJ-103", vendor_id: null, description: null, qty: 1, address: "Industrial Warehouse 9, 2nd Industrial City, Gate 3", map_url: "https://maps.google.com/?q=24.5652,46.8230", instructions: "Report to Noura at the yard gate.", status: "accepted", offered_at: t(-6 * 24 * 60), responded_at: t(-6 * 24 * 60 + 30), decline_reason: null, created_at: t(-7 * 24 * 60) };
  PROJECTS_SEED.project_lines.push(
    { ...base, id: "PL-31", item_id: "ITM-4001", location_id: null, ...day(-180), supplier_cost: 2200, sell_price: 2700 },
    { ...base, id: "PL-32", item_id: "ITM-2004", location_id: null, ...day(-180), supplier_cost: 1600, sell_price: 1950 },
    { ...base, id: "PL-33", item_id: "ITM-1001", location_id: null, ...day(-90), supplier_cost: 4500, sell_price: 5200 },
    { ...base, id: "PL-34", item_id: "ITM-4004", location_id: null, ...day(-20), supplier_cost: 650, sell_price: 800 },
    { ...base, id: "PL-35", item_id: "ITM-2002", location_id: null, ...day(25), supplier_cost: 2800, sell_price: 3300 },
    { ...base, id: "PL-36", item_id: null, location_id: "LOC-5002", ...day(-200, 11), address: null, map_url: null, instructions: "Owner's site manager opens Gate 3 at 6:00.", supplier_cost: 5000, sell_price: 7000, offered_at: null }
  );
})();
const SEED = () => {
  const lines = (typeof PROJECTS_SEED !== "undefined" ? PROJECTS_SEED.project_lines : []);
  const at = (id, min) => { const l = lines.find((x) => x.id === id); return l ? new Date(Date.parse(l.starts_at) + min * M).toISOString() : nowISO(); };
  return [
    { id: "CI-1", line_id: "PL-31", photo_path: "img/800/photo-1652047567284-66229598070d.webp", note: "Parked by the yard gate, generator on.", location_shared: true, lat: 24.5651, lng: 46.8228, accuracy_m: 12, staff_id: null, created_at: at("PL-31", -22) },
    { id: "CI-2", line_id: "PL-32", photo_path: "img/800/photo-1644079446600-219068676743.webp", note: "Traffic on the ring road.", location_shared: false, lat: null, lng: null, accuracy_m: null, staff_id: null, created_at: at("PL-32", 35) }
  ];
};
DB.define("job_checkins", { own: true, lazy: true, seed: SEED });

/* ---------- Rules ---------- */
const checkinOf = (lineId) => DB.all("job_checkins", (c) => c.line_id === lineId)[0] || null;
const exempt = (l) => { const it = l.item_id && PROJECTS.itemOf(l.item_id); return !!it && it.subtype === "Director"; };
const isField = (l) => !!PROJECTS.lineVendor(l) && ["accepted", "completed"].includes(l.status);
/* Same rule as public.arrival_status(). */
function status(l, now = Date.now()) {
  if (!isField(l)) return null;
  if (exempt(l)) return "exempt";
  const c = checkinOf(l.id), s = Date.parse(l.starts_at);
  if (c) return Date.parse(c.created_at) <= s + GRACE * M ? "on_time" : "arrived_late";
  if (l.status === "completed" || now >= Date.parse(l.ends_at)) return "no_checkin";
  if (now >= s + ABSENT * M) return "absent";
  if (now >= s + GRACE * M) return "late";
  if (now >= s - SOON * M) return "approaching";
  return "upcoming";
}
const STATUS = {
  upcoming: ["Not started", ""], approaching: ["Approaching — not checked in", "amber"], late: ["Late", "red"], absent: ["Absent", "red"],
  on_time: ["Arrived on time", "green"], arrived_late: ["Arrived late", "amber"], no_checkin: ["No check-in", "red"], exempt: ["Director — no check-in needed", "teal"]
};
const tag = (k) => (k ? `<span class="tag ${STATUS[k][1]}">${STATUS[k][0]}</span>` : "");
const stamp = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const minsLate = (l, c) => Math.round((Date.parse(c.created_at) - Date.parse(l.starts_at)) / M);
const window_ = (l, now = Date.now()) => now >= Date.parse(l.starts_at) - 12 * H && now <= Date.parse(l.ends_at) + 12 * H;

/* Same checks as public.guard_checkin(). */
function cannot(l, photo, asStaff) {
  if (!l || !PROJECTS.lineVendor(l)) return "Check-ins are for supplier jobs.";
  if (!["accepted", "completed"].includes(l.status)) return "Only an accepted job can be checked in.";
  if (Date.now() < Date.parse(l.starts_at) - 12 * H) return "Check in when you arrive (from 12 hours before the job).";
  if (Date.now() > Date.parse(l.ends_at) + 12 * H) return "This job has ended.";
  if (checkinOf(l.id)) return "You have already checked in for this job.";
  if (!photo && !exempt(l) && !asStaff) return "Add an arrival photo, e.g. the parked caravan or the delivered kit.";
  return "";
}

/* The phone's position, only when the supplier ticks the box. */
function position() {
  return new Promise((ok) => {
    if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition((p) => ok({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }), () => ok(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
  });
}

function checkIn(l, photo, note, pos) {
  return DB.call("check_in", { p_line: l.id, p_photo: photo, p_note: note, p_lat: pos ? pos.lat : null, p_lng: pos ? pos.lng : null, p_accuracy: pos ? pos.acc : null }, () => {
    const why = cannot(l, photo, false); if (why) { A.toast(why, 5000); return { error: why }; }
    DB.insert("job_checkins", { line_id: l.id, photo_path: photo, note, location_shared: !!pos, lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, accuracy_m: pos ? pos.acc : null, staff_id: null, created_at: nowISO() });
    return true;
  }, ["job_checkins"]);
}

function proof(l, c, who) {
  const late = minsLate(l, c);
  return `<div class="ci-proof">${EVIDENCE.media(c.photo_path, "Arrival photo", "ev ci-photo")}
    <div><b>${who} ${stamp(c.created_at)}</b> <span class="muted small">(server time)</span><div class="small">${late <= 0 ? `${-late} min before the start` : `${late} min after the start`}</div>
    ${c.note ? `<div class="small">“${esc(c.note)}”</div>` : ""}
    ${c.location_shared && c.lat != null ? `<div class="small"><a href="https://maps.google.com/?q=${c.lat},${c.lng}" target="_blank" rel="noopener">Position shared ↗</a> <span class="muted">±${c.accuracy_m ?? "?"} m</span></div>` : `<div class="muted small">Position not shared</div>`}
    ${c.staff_id ? `<div class="muted small">Checked in by One Click (${esc((DB.get("staff", c.staff_id) || {}).name || "staff")})</div>` : ""}</div></div>`;
}

/* ---------- Supplier studio: on a job ---------- */
const jobPanel = {
  render(l) {
    if (!["accepted", "completed"].includes(l.status)) return "";
    const st = status(l), c = checkinOf(l.id);
    if (st === "exempt") return `<section class="pt-card"><div class="pt-card-h"><div><h2>Arrival</h2><span>Directors don't need to check in</span></div></div></section>`;
    const body = c ? proof(l, c, "Checked in")
      : !window_(l) ? `<p class="muted small" style="margin:0">${Date.now() < Date.parse(l.starts_at) ? "Check-in opens 12 hours before the job. When you arrive, come back here and check in with a photo." : "This job has ended without a check-in."}</p>`
      : `<form class="ci-form" id="ciForm">${["late", "absent"].includes(st) ? `<div class="banner">You're late. Check in as soon as you arrive, or message One Click now.</div>` : ""}
          <p class="small" style="margin:0">Take one clear photo that shows you're here: the parked vehicle, the delivered kit or the finished setup.</p>
          ${EVIDENCE.picker("photo", { label: "Take arrival photo" })}<div class="ci-prev" id="ciPrev"></div>
          <input name="note" maxlength="500" placeholder="Note for One Click (optional)">
          <label class="ci-loc"><input type="checkbox" name="share"> Share my location with this check-in</label>
          <button class="pt-btn pt-btn-acc" type="submit">${MARKET.UI.check} I've arrived — check in</button></form>`;
    return `<section class="pt-card" id="ciJob"><div class="pt-card-h"><div><h2>Arrival check-in</h2><span>${tag(st)}</span></div></div>${body}</section>`;
  },
  wire(main, l, v, redraw) {
    EVIDENCE.hydrate(main);
    const f = main.querySelector("#ciForm"); if (!f) return;
    f.photo.addEventListener("change", () => { const file = f.photo.files[0]; f.querySelector("#ciPrev").innerHTML = file ? `<img src="${URL.createObjectURL(file)}" alt="Arrival photo preview">` : ""; });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = f.photo.files[0];
      const why = cannot(l, file ? "x" : null, false); if (why) return A.toast(why, 5000);
      const btn = f.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Checking in…";
      try {
        const pos = f.share.checked ? await position() : null;
        if (f.share.checked && !pos) A.toast("Couldn't read your location — checking in without it", 4000);
        const path = file ? await EVIDENCE.upload(file, l.id, "arrival") : null;
        const r = await checkIn(l, path, String(f.note.value || "").trim() || null, pos);
        if (r && r.error) { btn.disabled = false; btn.textContent = "I've arrived — check in"; return; }
        A.toast("Checked in — One Click can see you've arrived"); redraw();
      } catch (err) { btn.disabled = false; btn.textContent = "I've arrived — check in"; A.toast(`Couldn't check in: ${LIVE.safeError(err)}`, 5000); }
    });
  }
};

/* ---------- Ops: on a project line ---------- */
const linePanel = {
  render(l) {
    if (!isField(l)) return "";
    const st = status(l), c = checkinOf(l.id);
    const canStaff = !c && st !== "exempt" && window_(l);
    return `<div class="prj-sub" id="ciOps"><h3>Arrival ${tag(st)}</h3>${c ? proof(l, c, "Arrived") : `<p class="muted small" style="margin:0 0 8px">${st === "exempt" ? "Directors are exempt from arrival check-in." : `Starts ${stamp(l.starts_at)}. No check-in yet.`}</p>`}
      ${canStaff ? `<form class="ad-ask" id="ciStaff"><input name="note" maxlength="500" placeholder="Arrived — confirmed by phone with… (required)" required><button class="btn btn-sm" type="submit">Check in for them</button></form>` : ""}</div>`;
  },
  wire(main, l, redraw) {
    EVIDENCE.hydrate(main);
    const f = main.querySelector("#ciStaff"); if (!f) return;
    f.addEventListener("submit", (e) => {
      e.preventDefault(); e.stopPropagation();
      const note = String(f.note.value || "").trim(); if (note.length < 5) return A.toast("Say how the arrival was confirmed");
      const why = cannot(l, null, true); if (why) return A.toast(why, 5000);
      DB.insert("job_checkins", { line_id: l.id, photo_path: null, note, location_shared: false, lat: null, lng: null, accuracy_m: null, staff_id: (DB.me() || {}).id || null, created_at: nowISO() });
      A.toast("Arrival recorded"); redraw();
    });
  }
};

function init(api) {
  A = api;
  PROJECTS.prefetch.push((lineIds) => DB.fetch("job_checkins", "line_id", lineIds));
  PROJECTS.jobPanels.unshift(jobPanel);   // arrival first: it's what the supplier needs on the day
  PROJECTS.linePanels.unshift(linePanel);
}
return { init, status, STATUS, tag, checkinOf, exempt, isField, proof, stamp };
})();
