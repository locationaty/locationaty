/* Availability calendars (brief §06). Every listing (person, asset, vehicle) and every
   One Click location has a calendar: free, unavailable, tentative hold or booked.
   Suppliers keep theirs in Supplier studio → Calendar (#/portal/calendar) and confirm it is
   current at least monthly. Bookings are not stored here: other modules (projects) report
   them through CALENDAR.bookingSources. Tables: supabase/calendar.sql. */

window.CALENDAR = (() => {
"use strict";
let A;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const RIYADH = 3 * 36e5;
const today = () => iso(Date.now() + RIYADH);
const addDays = (s, n) => iso(Date.parse(s + "T12:00:00Z") + n * DAY);
const CONFIRM_EVERY = 30;   // days between "my calendar is up to date" confirmations
const KIND = { unavailable: ["Unavailable", "red"], tentative: ["Hold", "amber"], booked: ["Confirmed", "teal"] };
/* Prep and wrap days around a job are unavailable blocks with a fixed note, so the database needs nothing new. */
const PREP = "Prep day", WRAP = "Wrap day";
const isPrep = (e) => e.kind === "unavailable" && (e.note === PREP || e.note === WRAP);

const rel = (n) => iso(Date.now() + RIYADH + n * DAY);
DB.define("availability_blocks", { view: "public_item_busy", own: true, order: "starts_on", seed: () => [
  { id: "AB-1", item_id: "ITM-4001", location_id: null, starts_on: rel(6), ends_on: rel(8), kind: "unavailable", note: "Private event", created_at: rel(-3) + "T09:00:00Z" },
  { id: "AB-2", item_id: "ITM-1001", location_id: null, starts_on: rel(12), ends_on: rel(13), kind: "tentative", note: "Held for a repeat client", created_at: rel(-2) + "T09:00:00Z" },
  { id: "AB-3", item_id: "ITM-6001", location_id: null, starts_on: rel(3), ends_on: rel(4), kind: "unavailable", note: "Shooting abroad", created_at: rel(-5) + "T09:00:00Z" },
  { id: "AB-4", item_id: null, location_id: "LOC-5001", starts_on: rel(10), ends_on: rel(10), kind: "unavailable", note: "Café closed for a family event", created_at: rel(-1) + "T09:00:00Z" }
] });
DB.define("availability_confirmations", { own: true, seed: () => [
  { id: "AC-1", vendor_id: "V-101", confirmed_at: rel(-6) + "T08:00:00Z" },
  { id: "AC-2", vendor_id: "V-104", confirmed_at: rel(-41) + "T08:00:00Z" },
  { id: "AC-3", vendor_id: "V-105", confirmed_at: rel(-12) + "T08:00:00Z" }
] });

/* Other modules add functions (target) => [{ starts_on, ends_on, label }] for confirmed bookings. */
const bookingSources = [];
const bookings = (t) => bookingSources.flatMap((f) => f(t)).map((b) => ({ ...b, kind: "booked" }));
const blocksFor = (t) => DB.all("availability_blocks", (b) => (t.item_id ? b.item_id === t.item_id : b.location_id === t.location_id))
  .map((b) => ({ ...b, kind: b.kind || "unavailable" }));      // the public view has no kind: busy is busy
/* Everything on a calendar, bookings first so they win when ranges overlap. */
const entries = (t) => [...bookings(t), ...blocksFor(t)];
const overlaps = (e, from, to) => e.starts_on <= to && e.ends_on >= from;
function stateOn(t, day) { const e = entries(t).find((x) => overlaps(x, day, day)); return e ? e.kind : "free"; }
/* What stops a booking from `from` to `to`. Tentative holds are reported but don't block. */
const clashes = (t, from, to) => entries(t).filter((e) => overlaps(e, from, to || from));

/* ---------- Monthly confirmation ---------- */
const lastConfirmed = (vendorId) => DB.all("availability_confirmations", (c) => c.vendor_id === vendorId).map((c) => c.confirmed_at).sort().pop() || null;
const confirmDue = (vendorId) => { const l = lastConfirmed(vendorId); return !l || Date.now() - Date.parse(l) > CONFIRM_EVERY * DAY; };
function confirmNow(v) { DB.insert("availability_confirmations", { vendor_id: v.id, confirmed_at: new Date().toISOString() }); }

/* ---------- Month grid ---------- */
function month(t, first) {
  const d0 = new Date(first + "T12:00:00Z"); const y = d0.getUTCFullYear(), m = d0.getUTCMonth();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 1) % 7;   // weeks start on Saturday
  const t0 = today();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(`<span class="cal-d empty"></span>`);
  for (let n = 1; n <= days; n++) {
    const day = iso(Date.UTC(y, m, n)); const st = stateOn(t, day);
    cells.push(`<button type="button" class="cal-d ${st} ${day < t0 ? "past" : ""} ${day === t0 ? "today" : ""}" data-day="${day}" ${day < t0 ? "disabled" : ""} title="${KIND[st] ? KIND[st][0] : "Free"}">${n}</button>`);
  }
  const name = d0.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  return `<div class="cal-m"><div class="cal-mh">${name}</div><div class="cal-g">${["Sa", "Su", "Mo", "Tu", "We", "Th", "Fr"].map((w) => `<span class="cal-w">${w}</span>`).join("")}${cells.join("")}</div></div>`;
}
const legend = () => `<div class="cal-legend"><span><i class="cal-d free"></i>Available</span>${Object.entries(KIND).map(([k, [lb]]) => `<span><i class="cal-d ${k}"></i>${lb}</span>`).join("")}</div>`;
const fmt = (s) => A.fmtDate(s);
const range = (e) => e.starts_on === e.ends_on ? fmt(e.starts_on) : `${fmt(e.starts_on)} – ${fmt(e.ends_on)}`;

/* A calendar editor for one target ({ item_id } or { location_id }). Used by the supplier
   portal and by Ops on a location record. `canEdit` is false for bookings (they come from jobs). */
function editorHTML(t, monthStart) {
  const m0 = monthStart || today().slice(0, 8) + "01";
  const m1 = addDays(addDays(m0, 32).slice(0, 8) + "01", 0);
  const list = entries(t).filter((e) => e.ends_on >= today()).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  return `<div class="cal" data-cal-month="${m0}">
    <div class="cal-nav"><button type="button" class="btn btn-sm" data-cal-go="-1" aria-label="Previous month">‹</button>${legend()}<button type="button" class="btn btn-sm" data-cal-go="1" aria-label="Next month">›</button></div>
    <div class="cal-ms">${month(t, m0)}${month(t, m1)}</div>
    <p class="muted small" style="margin:8px 0 14px">Tap a free day to mark it unavailable; tap it again for a hold, and once more to free it. Confirmed days come from your jobs; add prep and wrap days next to each one below.</p>
    <form class="cal-add" data-cal-add>
      <label>From <input type="date" name="from" min="${today()}" required></label>
      <label>To <input type="date" name="to" min="${today()}"></label>
      <label>Status <select name="kind"><option value="unavailable">Unavailable</option><option value="tentative">Hold (tentative)</option></select></label>
      <label class="grow">Note <input name="note" maxlength="200" placeholder="Optional, only One Click sees it"></label>
      <button class="btn btn-sm btn-ink" type="submit">Add</button>
    </form>
    <div class="cal-list">${list.map((e) => `<div class="cal-row"><span class="tag ${isPrep(e) ? "" : KIND[e.kind][1]}">${isPrep(e) ? e.note : KIND[e.kind][0]}</span><span>${range(e)}</span><span class="muted small">${esc(e.label || (isPrep(e) ? "" : e.note) || "")}</span>${e.kind === "booked" ? `<span class="cal-pw"><button type="button" class="link small" data-cal-side="prep" data-from="${e.starts_on}">Add prep day</button> <button type="button" class="link small" data-cal-side="wrap" data-from="${e.ends_on}">Add wrap day</button></span>` : `<button type="button" class="link small" data-cal-del="${e.id}">Remove</button>`}</div>`).join("") || `<p class="muted small">Nothing booked or blocked from today on.</p>`}</div>
  </div>`;
}

function wireEditor(root, t, redraw) {
  const box = root.querySelector(".cal"); if (!box) return;
  box.addEventListener("click", (e) => {
    const go = e.target.closest("[data-cal-go]");
    if (go) { const m0 = box.dataset.calMonth; const next = +go.dataset.calGo > 0 ? addDays(m0, 32).slice(0, 8) + "01" : addDays(m0, -1).slice(0, 8) + "01"; redraw(next); return; }
    const del = e.target.closest("[data-cal-del]");
    if (del) { DB.remove("availability_blocks", del.dataset.calDel); A.toast("Removed"); redraw(box.dataset.calMonth); return; }
    const side = e.target.closest("[data-cal-side]");
    if (side) {
      const prep = side.dataset.calSide === "prep", step = prep ? -1 : 1, note = prep ? PREP : WRAP;
      let day = addDays(side.dataset.from, step), hit;
      while ((hit = entries(t).find((x) => overlaps(x, day, day))) && hit.note === note) day = addDays(day, step);   // next to the ones already added
      if (hit) { A.toast(`${fmt(day)} is already taken (${KIND[hit.kind][0].toLowerCase()})`); return; }
      if (day < today()) { A.toast("That day has passed"); return; }
      DB.insert("availability_blocks", { item_id: t.item_id || null, location_id: t.location_id || null, starts_on: day, ends_on: day, kind: "unavailable", note, created_at: new Date().toISOString() });
      A.toast(`${note} added on ${fmt(day)}`); redraw(box.dataset.calMonth); return;
    }
    const d = e.target.closest("[data-day]"); if (!d || d.disabled) return;
    const day = d.dataset.day;
    const hit = entries(t).find((x) => overlaps(x, day, day));
    if (hit && hit.kind === "booked") { A.toast("Booked through One Click — it can't be changed here"); return; }
    if (!hit) DB.insert("availability_blocks", { ...t, item_id: t.item_id || null, location_id: t.location_id || null, starts_on: day, ends_on: day, kind: "unavailable", note: null, created_at: new Date().toISOString() });
    else if (hit.starts_on !== hit.ends_on) { A.toast("That day is part of a longer block — remove it from the list below"); return; }
    else if (hit.kind === "unavailable") DB.update("availability_blocks", hit.id, { kind: "tentative" });
    else DB.remove("availability_blocks", hit.id);
    redraw(box.dataset.calMonth);
  });
  box.querySelector("[data-cal-add]").addEventListener("submit", (e) => {
    e.preventDefault(); e.stopPropagation();
    const f = Object.fromEntries(new FormData(e.target).entries());
    const to = f.to || f.from;
    if (to < f.from) { A.toast("The end date is before the start date"); return; }
    if (bookings(t).some((b) => overlaps(b, f.from, to))) { A.toast("You have a confirmed job on those dates — talk to One Click first"); return; }
    DB.insert("availability_blocks", { item_id: t.item_id || null, location_id: t.location_id || null, starts_on: f.from, ends_on: to, kind: f.kind, note: f.note.trim() || null, created_at: new Date().toISOString() });
    A.toast("Added to your calendar");
    redraw(box.dataset.calMonth);
  });
}

/* ---------- Supplier studio → Calendar ---------- */
/* Every listing on one strip: the next 28 days, so free and booked days can be compared at a glance. */
function strip(items, picked) {
  const days = Array.from({ length: 28 }, (_, i) => addDays(today(), i));
  const offers = window.PROJECTS ? DB.all("project_lines", (l) => l.status === "offered") : [];
  return `<div class="cal-strip" role="region" aria-label="All listings, next 28 days" tabindex="0"><table><thead><tr><th></th>${days.map((d) => { const x = new Date(d + "T12:00:00Z"); return `<th class="${d === today() ? "now" : ""}"><small>${["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][x.getUTCDay()]}</small>${x.getUTCDate()}</th>`; }).join("")}</tr></thead><tbody>
    ${items.map((i) => `<tr><th><a href="#/portal/calendar/${i.id}" class="${i.id === picked ? "on" : ""}">${esc(i.title)}</a></th>${days.map((d) => {
      let st = stateOn({ item_id: i.id }, d);
      if (st === "free" && offers.some((l) => l.item_id === i.id && PROJECTS.riyDay(l.starts_at) <= d && PROJECTS.riyDay(l.ends_at) >= d)) st = "tentative";
      return `<td><i class="cal-d ${st}" title="${fmt(d)}: ${KIND[st] ? KIND[st][0] : "Free"}"></i></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function portalPage(main, v, q, sub) {
  A.setTitle("Calendar");
  const mine = MARKET.api.getItems().filter((i) => i.vendor === v.id && i.status !== "rejected");
  const pick = mine.find((i) => i.id === sub) || mine[0];
  const last = lastConfirmed(v.id), due = confirmDue(v.id);
  const draw = (m0) => {
    main.innerHTML = `<div class="pt-head"><div><h1>Calendar</h1><p>Clients only see you as available on free days. Keep it current — a job you can't take after showing a day as free costs reliability points.</p></div></div>
      <div class="pt-card cal-confirm ${due ? "due" : ""}" style="margin-bottom:16px">
        <div><b>${due ? "Please confirm your calendar" : "Calendar confirmed"}</b><div class="muted small">${last ? `Last confirmed ${fmt(last.slice(0, 10))}.` : "Never confirmed."} We ask every ${CONFIRM_EVERY} days.</div></div>
        <button class="pt-btn ${due ? "pt-btn-acc" : ""}" type="button" id="calConfirm">${MARKET.UI.check} My calendar is up to date</button>
      </div>
      ${window.STOREFRONT ? STOREFRONT.conflicts(v).map((c) => `<div class="banner" role="alert" style="margin-bottom:16px"><b>Double booking on ${fmt(c.from)}:</b> ${esc(c.item.title)} is promised to ${c.labels.map(esc).join(" and ")}. Message LOCATIONATY to move one of them.</div>`).join("") : ""}
      ${mine.length > 1 ? `<section class="pt-card" style="margin-bottom:16px"><div class="pt-card-h"><div><h2>All listings</h2><span>Next 28 days. Holds include job offers you haven't answered.</span></div></div>${strip(mine, pick.id)}</section>` : ""}
      ${mine.length ? `<div class="cal-pick" role="tablist">${mine.map((i) => `<a href="#/portal/calendar/${i.id}" class="${i.id === pick.id ? "on" : ""}" role="tab">${esc(i.title)}</a>`).join("")}</div>
      <div class="pt-card">${editorHTML({ item_id: pick.id }, m0)}</div>` : `<div class="pt-card"><p class="muted">Add a listing first; each listing has its own calendar.</p></div>`}`;
    main.querySelector("#calConfirm").addEventListener("click", () => { confirmNow(v); A.toast("Thanks — your calendar is confirmed"); portalPage(main, v, q, sub); });
    if (pick) wireEditor(main, { item_id: pick.id }, draw);
  };
  draw();
}

/* ---------- Listing page: busy days next to the request form ---------- */
const itemHook = {
  html(item) {
    const soon = entries({ item_id: item.id }).filter((e) => e.ends_on >= today() && e.starts_on <= addDays(today(), 60)).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
    return `<div class="cal-busy"><span class="label">Not available</span>${soon.length ? `<ul>${soon.slice(0, 6).map((e) => `<li>${range(e)}</li>`).join("")}</ul>` : `<p class="muted small" style="margin:4px 0 0">Free for the next 60 days.</p>`}<p class="muted small cal-warn" hidden></p></div>`;
  },
  wire(item, form) {
    const warn = form.parentElement.querySelector(".cal-warn");
    const check = () => {
      const from = form.from.value, to = form.to.value || from; if (!from || !warn) return;
      const c = clashes({ item_id: item.id }, from, to);
      warn.hidden = !c.length;
      warn.textContent = c.length ? "Those dates overlap days marked not available. Send the request anyway and we'll suggest an alternative." : "";
    };
    form.from.addEventListener("change", check); form.to.addEventListener("change", check);
  }
};

/* ---------- Ops: a calendar panel on every location record ---------- */
const locationPanel = {
  render: (l) => `<section class="box" id="locCal"><div class="box-h"><h2>Calendar</h2><span class="muted small">Owner's blocked days and confirmed shoots</span></div><div style="padding:12px 14px">${editorHTML({ location_id: l.id })}</div></section>`,
  wire(main, l) {
    const box = main.querySelector("#locCal"); if (!box) return;
    const draw = (m0) => { box.querySelector("div[style]").innerHTML = editorHTML({ location_id: l.id }, m0); wireEditor(box, { location_id: l.id }, draw); };
    wireEditor(box, { location_id: l.id }, draw);
  }
};

function init(api) {
  A = api;
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`;
  MARKET.hooks.portalTabs.push({ key: "calendar", label: "Calendar", icon, count: (v) => (confirmDue(v.id) ? "!" : null), render: portalPage });
  MARKET.hooks.itemHooks.push(itemHook);
  if (window.SOURCING) SOURCING.panels.push(locationPanel);
}
return { init, bookingSources, stateOn, clashes, entries, lastConfirmed, confirmDue, editorHTML, CONFIRM_EVERY };
})();
