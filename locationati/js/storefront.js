/* Supplier storefront: what a supplier shows clients beyond single listings.
   - Showreel, past work and photos on the public supplier page (edited in Supplier studio → Profile)
   - Rates & delivery (#/portal/rates): every listing's rates and delivery in one table; the public
     supplier page shows the same as a rate card
   - "Book it as a set" on a listing: up to three matching listings requested together
   - Double-booking checks used on requests and the calendar
   Portfolio fields live in vendors.data; supabase/storefront.sql lets visitors read them. */

window.STOREFRONT = (() => {
"use strict";
let A;
const esc = (s) => A.esc(s);
const M = () => MARKET.api;
const link = (u) => (/^https?:\/\/[^\s"'<>]+$/i.test(String(u || "").trim()) ? String(u).trim() : "");
const MAX_WORK = 8, MAX_PHOTOS = 8;

/* ---------- Showreel, past work, photos: edit ---------- */
const workRow = (w = {}) => `<div class="sf-work" data-work>
  <input name="w_title" maxlength="80" value="${esc(w.title || "")}" placeholder="Project, e.g. Ramadan TVC" aria-label="Project">
  <input name="w_client" maxlength="60" value="${esc(w.client || "")}" placeholder="Client or producer" aria-label="Client or producer">
  <input name="w_year" type="number" min="1980" max="2100" value="${esc(w.year || "")}" placeholder="Year" aria-label="Year">
  <input name="w_url" type="url" maxlength="300" value="${esc(w.url || "")}" placeholder="Link (optional)" aria-label="Link">
  <button class="link small" type="button" data-work-rm>Remove</button></div>`;
function editorHTML(v) {
  return `<fieldset class="sf-edit"><legend>Showreel and past work</legend>
    <div class="field"><label for="sfReel">Showreel link <span class="opt">(optional)</span></label><input id="sfReel" name="showreel" type="url" maxlength="300" value="${esc(v.showreel || "")}" placeholder="https://vimeo.com/…"><span class="err">Use a full link that starts with https://</span></div>
    <div class="field"><span class="flabel">Past work <span class="opt">(optional)</span></span><div id="sfWork">${(v.work || []).map(workRow).join("")}</div><div><button class="btn btn-sm" type="button" id="sfAdd">Add a project</button></div><span class="err">Give each project a name, and links that start with https://</span></div>
    <div class="field"><span class="flabel">Portfolio photos <span class="opt">(optional, up to ${MAX_PHOTOS})</span></span><div class="sf-photos" id="sfPhotos"></div></div>
  </fieldset>`;
}
/* Returns { read() } — read() gives the fields to save, or null when something needs fixing. */
function wireEditor(form, v) {
  let photos = [...(v.portfolio || [])];
  const box = A.$("#sfPhotos", form), work = A.$("#sfWork", form);
  const draw = () => {
    box.innerHTML = photos.map((p, i) => `<div><img src="${esc(A.IMG(p, 400))}" alt="Portfolio photo ${i + 1}" loading="lazy"><button class="link small" type="button" data-photo-rm="${i}">Remove</button></div>`).join("")
      + (photos.length < MAX_PHOTOS ? `<label class="btn btn-sm">Add photos<input type="file" accept="image/*" multiple hidden id="sfFile"></label>` : "");
    const f = A.$("#sfFile", box);
    if (f) f.addEventListener("change", async () => {
      for (const file of [...f.files].slice(0, MAX_PHOTOS - photos.length)) { try { photos.push(await A.shrinkImage(file, 1000)); } catch { A.toast(`Couldn't read ${file.name}`); } }
      if (box.isConnected) draw();
    });
  };
  draw();
  A.$("#sfAdd", form).addEventListener("click", () => {
    if (A.$$("[data-work]", work).length >= MAX_WORK) { A.toast(`Up to ${MAX_WORK} projects`); return; }
    work.insertAdjacentHTML("beforeend", workRow()); work.lastElementChild.querySelector("input").focus();
  });
  form.addEventListener("click", (e) => {
    const w = e.target.closest("[data-work-rm]"); if (w) w.closest("[data-work]").remove();
    const p = e.target.closest("[data-photo-rm]"); if (p) { photos.splice(+p.dataset.photoRm, 1); draw(); }
  });
  return {
    read() {
      const reel = form.showreel.value.trim(), okReel = !reel || !!link(reel);
      form.showreel.closest(".field").classList.toggle("invalid", !okReel);
      const rows = A.$$("[data-work]", work).map((r) => Object.fromEntries(["title", "client", "year", "url"].map((k) => [k, A.$(`[name="w_${k}"]`, r).value.trim()]))).filter((w) => w.title || w.client || w.year || w.url);
      const okWork = rows.every((w) => w.title && (!w.url || link(w.url)));
      work.closest(".field").classList.toggle("invalid", !okWork);
      return okReel && okWork ? { showreel: reel, work: rows, portfolio: photos } : null;
    }
  };
}
/* Live: photos go to the same storage as listing photos; anything that fails to upload is left out. */
async function storePhotos(id, photos) {
  if (!(window.LIVE && LIVE.enabled) || !photos.some((p) => /^data:/.test(p))) return photos;
  const up = await LIVE.uploadPhotos({ id, photos });
  return up.photos.filter((p) => !/^data:/.test(p));
}

/* ---------- Public supplier page ---------- */
function publicHTML(v, list) {
  const reel = link(v.showreel), work = (v.work || []).filter((w) => w && w.title), photos = v.portfolio || [];
  const priced = list.filter((i) => M().clientPrice(i));
  const weekly = priced.some((i) => i.f?.week);
  const rate = (i, n) => A.fmtSAR(M().clientPrice({ ...i, price: n }));
  return `${reel || work.length || photos.length ? `<section class="section-tight"><div class="section-head"><h2>Past work</h2>${reel ? `<a class="btn btn-sm" href="${esc(reel)}" target="_blank" rel="noopener nofollow">Watch showreel ↗</a>` : ""}</div>
      ${photos.length ? `<div class="sf-gallery">${photos.map((p, i) => `<img src="${esc(A.IMG(p, 600))}" alt="${esc(v.company)}, past work ${i + 1}" loading="lazy" decoding="async">`).join("")}</div>` : ""}
      ${work.length ? `<ul class="sf-list">${work.map((w) => `<li><b>${link(w.url) ? `<a href="${esc(link(w.url))}" target="_blank" rel="noopener nofollow">${esc(w.title)}</a>` : esc(w.title)}</b><span class="muted">${esc([w.client, w.year].filter(Boolean).join(", "))}</span></li>`).join("")}</ul>` : ""}</section>` : ""}
    ${priced.length > 1 ? `<section class="section-tight"><div class="section-head"><h2>Rate card</h2></div><div style="overflow-x:auto"><table class="dtable sf-rates"><thead><tr><th>Listing</th><th>Rate</th>${weekly ? "<th>Per week</th>" : ""}<th>Delivery</th></tr></thead><tbody>
      ${priced.map((i) => `<tr><td><a href="#/item/${i.id}">${esc(i.title)}</a></td><td>${rate(i, i.price)} <span class="muted">/ ${esc(i.unit)}</span></td>${weekly ? `<td>${i.f?.week ? rate(i, i.f.week) : "—"}</td>` : ""}<td>${esc(i.f?.delivery || i.f?.areaServed || "Ask us")}${i.f?.deliveryFee ? ` <span class="muted">${rate(i, i.f.deliveryFee)}</span>` : ""}</td></tr>`).join("")}</tbody></table></div></section>` : ""}`;
}

/* ---------- Supplier studio → Rates & delivery ---------- */
function ratesPage(main, v) {
  A.setTitle("Rates & delivery");
  const cat = MARKET_CATS[v.cat], has = (k) => cat.fields.some((f) => f.k === k);
  const cols = [has("week") && ["week", "Per week"], has("overtime") && ["overtime", "Overtime / hour"], has("deposit") && ["deposit", "Deposit"], has("deliveryFee") && ["deliveryFee", "Delivery cost"]].filter(Boolean);
  const dv = cat.fields.find((f) => f.k === "delivery");
  const mine = M().getItems().filter((i) => i.vendor === v.id), split = M().showsSplit();
  const num = (i, k, val, lb) => `<td><input type="number" min="0" inputmode="numeric" data-rate="${i.id}" data-k="${k}" value="${esc(val ?? "")}" placeholder="—" aria-label="${esc(lb)}, ${esc(i.title)}"></td>`;
  main.innerHTML = `<div class="pt-head"><div><h1>Rates & delivery</h1><p>One table for all your prices, in SAR. Clients see it as your rate card, with the LOCATIONATY fee included.</p></div></div>
    <section class="pt-card pt-table-wrap">${mine.length ? `<table class="pt-table sf-edit-rates"><thead><tr><th>Listing</th><th>Rate</th><th>Per</th>${split ? "<th>Client price</th>" : ""}${cols.map(([, lb]) => `<th>${lb}</th>`).join("")}${dv ? "<th>Delivery</th>" : ""}</tr></thead><tbody>
      ${mine.map((i) => `<tr><td><a href="#/portal/item/${i.id}">${esc(i.title)}</a></td>${num(i, "price", i.price, "Rate")}<td>${esc(i.unit)}</td>${split ? `<td data-split="${i.id}">${M().splitHTML(i, i.price)}</td>` : ""}${cols.map(([k, lb]) => num(i, k, i.f?.[k], lb)).join("")}${dv ? `<td><select data-rate="${i.id}" data-k="delivery" aria-label="Delivery, ${esc(i.title)}"><option value="">—</option>${dv.options.map((o) => `<option ${i.f?.delivery === o ? "selected" : ""}>${o}</option>`).join("")}</select></td>` : ""}</tr>`).join("")}</tbody></table>` : `<div class="pt-empty">Add a listing first, then set its rates here.</div>`}</section>
    ${mine.length ? `<p class="muted small" style="margin-top:10px">Each price saves when you leave its box. Leave it empty to quote on request.</p>` : ""}`;
  main.onchange = (e) => {
    const el = e.target.closest("[data-rate]"); if (!el) return;
    const all = M().getItems(), it = all.find((x) => x.id === el.dataset.rate), k = el.dataset.k; if (!it) return;
    let val = el.value;
    if (k !== "delivery") {
      if (val !== "" && !(+val >= 0)) { A.toast("Enter a price of 0 or more"); el.value = (k === "price" ? it.price : it.f?.[k]) ?? ""; return; }
      if (k === "price" && val === "" && it.status === "live") { A.toast("A live listing needs a rate. Hide it first to remove the price."); el.value = it.price; return; }
      val = val === "" ? "" : +val;
    }
    if (k === "price") it.price = val; else it.f = { ...(it.f || {}), [k]: val };
    M().saveItems(all); A.toast(`${it.title}: saved`);
    const cell = split && k === "price" && A.$(`[data-split="${it.id}"]`, main); if (cell) cell.innerHTML = M().splitHTML(it, val);
  };
}

/* ---------- Listing page: book it as a set ---------- */
const NEEDS = {
  cameras: [["cameras", "Full camera package", "Camera body"], ["cameras", "Lighting"], ["cameras", "Grip & support"], ["crew", "DOP / Cinematographer", "Camera operator", "Gaffer"], ["cameras", "Audio"]],
  production: [["production", "Catering truck"], ["production", "Tents & shade"], ["production", "Generator"], ["production", "Portable toilets"], ["vehicles", "Vanity caravan"]],
  casting: [["crew", "Makeup artist"], ["vehicles", "Makeup / wardrobe caravan", "Vanity caravan"], ["production", "Catering truck", "Craft service / coffee"]],
  crew: [["cameras", "Full camera package", "Camera body"], ["cameras", "Lighting"], ["cameras", "Audio"], ["cameras", "Grip & support"]],
  vehicles: [["production", "Generator"], ["production", "Catering truck"], ["vehicles", "Crew van / minibus"], ["vehicles", "Vanity caravan"]]
};
function setFor(item) {
  const live = M().getItems().filter((i) => M().isPublic(i) && i.id !== item.id && +i.price);
  const out = [];
  for (const [cat, ...subs] of NEEDS[item.cat] || []) {
    if (out.length === 3) break;
    if (cat === item.cat && subs.includes(item.subtype)) continue;
    // The same supplier first (one delivery), then the most reliable.
    const best = live.filter((i) => i.cat === cat && subs.includes(i.subtype) && !out.includes(i)).sort((a, b) => (b.vendor === item.vendor) - (a.vendor === item.vendor) || MARKET.hooks.rank(b.vendor) - MARKET.hooks.rank(a.vendor))[0];
    if (best) out.push(best);
  }
  return out;
}
function setHTML(item) {
  const set = setFor(item); if (!set.length) return "";
  return `<section class="block sf-set"><h2 class="label" style="margin-bottom:12px">Book it as a set</h2><p class="muted" style="margin:0 0 10px">Tick what you need. We request everything for the same dates and send one answer.</p>
    ${set.map((i) => `<label class="sf-pick"><input type="checkbox" form="reqForm" name="set" value="${i.id}"><span class="mk-thumb-sm">${MARKET.thumb(i, { small: true })}</span><span><b>${esc(i.title)}</b><span class="muted small">${esc(i.subtype)}, ${esc(M().vendorOf(i.vendor)?.company || "")}</span></span><span class="sf-price">${A.fmtSAR(M().clientPrice(i))}<span class="muted small"> / ${esc(i.unit)}</span></span></label>`).join("")}
    <p class="sf-sum" id="sfSum" aria-live="polite"></p></section>`;
}
function wireSet(item) {
  const sum = A.$("#sfSum"); if (!sum) return;
  const upd = () => {
    const on = A.$$('input[name="set"]:checked').map((x) => M().itemOf(x.value));
    const all = [item, ...on], sameUnit = all.every((i) => i.unit === "day");
    sum.textContent = on.length ? `${all.length} items${sameUnit && +item.price ? `: ${A.fmtSAR(all.reduce((a, i) => a + (M().clientPrice(i) || 0), 0))} per day` : " in this request"}` : "";
  };
  A.$$('input[name="set"]').forEach((x) => x.addEventListener("change", upd)); upd();
}
const picked = () => A.$$('input[name="set"]:checked').map((x) => M().itemOf(x.value)).filter(Boolean);

/* ---------- Double bookings ---------- */
const over = (a, from, to) => a.from <= to && a.to >= from;
/* What a supplier has promised for one listing: accepted requests plus accepted jobs. A request that
   became a job is counted once. */
function promised(item) {
  const jobs = CALENDAR.entries({ item_id: item.id }).filter((e) => e.kind === "booked").map((e) => ({ from: e.starts_on, to: e.ends_on, qty: 1, label: e.label || "Confirmed job" }));
  const prj = new Set(DB.all("projects").map((p) => p.request_ref).filter(Boolean));
  const reqs = M().getReqs().filter((r) => r.item === item.id && r.status === "Accepted" && !prj.has(r.ref)).map((r) => ({ ref: r.ref, from: r.from, to: r.to || r.from, qty: +r.qty || 1, label: r.ref }))
    .filter((r) => !jobs.some((j) => j.from === r.from && j.to === r.to));
  return [...jobs, ...reqs];
}
const stock = (item) => (MARKET_CATS[item.cat]?.person ? 1 : +item.qty || 1);
/* For a request that isn't answered yet: why saying "Available" would double-book, or "". */
function clash(r) {
  const it = M().itemOf(r.item); if (!it || !window.CALENDAR || it.unit === "person") return "";
  const to = r.to || r.from, hits = promised(it).filter((p) => p.ref !== r.ref && over(p, r.from, to));
  if (hits.length && hits.reduce((a, h) => a + h.qty, 0) + (+r.qty || 1) > stock(it)) return `Already promised on these dates (${hits.map((h) => h.label).join(", ")}).`;
  const b = CALENDAR.entries({ item_id: it.id }).find((e) => e.kind !== "booked" && e.starts_on <= to && e.ends_on >= r.from);
  return b ? `${b.kind === "tentative" ? "On hold" : "Marked unavailable"} in your calendar on these dates.` : "";
}
function conflicts(v) {
  const today = A.TODAY;
  return M().getItems().filter((i) => i.vendor === v.id && i.unit !== "person").flatMap((it) => {
    const p = promised(it).filter((x) => x.to >= today);
    const bad = p.filter((x) => p.filter((y) => over(y, x.from, x.to)).reduce((a, y) => a + y.qty, 0) > stock(it) && p.some((y) => y !== x && over(y, x.from, x.to)));
    return bad.length ? [{ item: it, from: bad.map((b) => b.from).sort()[0], labels: bad.map((b) => b.label) }] : [];
  });
}

function init(api) {
  A = api;
  const icon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12l-8 8-8-8V4h8z"/><circle cx="8.5" cy="8.5" r="1.3"/></svg>`;
  MARKET.hooks.portalTabs.push({ key: "rates", label: "Rates & delivery", icon, render: ratesPage });
}
return { init, link, editorHTML, wireEditor, storePhotos, publicHTML, setHTML, wireSet, picked, clash, conflicts };
})();
