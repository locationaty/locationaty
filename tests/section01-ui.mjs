/* Section 01 UI checks, run in demo mode like the other tests.
   OC-105  search, filtering, pagination, sorting and record detail consistency on every list.
   OC-106  Arabic / RTL, responsive layouts, date and number formats, accessible controls (axe-core).
   Prints "PASS <id> <what>" / "FAIL <id> <what> — <evidence>" and exits 1 on any FAIL.
   BASE_URL=http://localhost:8111 CHROMIUM_PATH=/tmp/chromium node section01-ui.mjs */
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.env.BASE_URL || "http://localhost:8111";
const CDN = /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/i;
const IGNORE = [/fonts\.g/i, /favicon/i, /jsdelivr|cdnjs|supabase/i, /ERR_BLOCKED_BY_CLIENT/i, /ERR_TUNNEL_CONNECTION_FAILED/i, /ERR_NAME_NOT_RESOLVED/i, /net::ERR_FAILED/i, /Failed to load resource/i];
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean); // e.g. ONLY=105 or ONLY=106.axe
const want = (k) => !ONLY.length || ONLY.some((o) => k.startsWith(o) || o.startsWith(k));

let fails = 0;
const check = (id, what, cond, evidence = "") => {
  if (cond) console.log(`PASS ${id} ${what}`);
  else { fails++; console.log(`FAIL ${id} ${what} — ${evidence || "no detail"}`); }
  return !!cond;
};
const info = (id, what) => console.log(`INFO ${id} ${what}`);
const step = (s) => console.log(`\n== ${s}`);
const short = (a, n = 6) => (a.length > n ? a.slice(0, n).join(" | ") + ` … (+${a.length - n})` : a.join(" | "));

const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({ executablePath: exe || undefined, args: exe ? ["--no-sandbox", "--disable-gpu", "--single-process", "--no-zygote", "--headless=new"] : [] });

const consoleProblems = [];
async function newPage(viewport = { width: 1366, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", (e) => consoleProblems.push(`crash: ${e.message} (${page.url()})`));
  page.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((r) => r.test(m.text()))) consoleProblems.push(`console: ${m.text()} (${page.url()})`); });
  ctx.on("page", (p) => { if (p !== page) p.close().catch(() => {}); });
  return page;
}

// Text that must never reach the screen.
const BAD_TEXT = /\bNaN\b|\bundefined\b|Invalid Date|\[object Object\]|\bnull\b/;
const badSeen = new Map(); // route -> sample
async function scanBad(page, label) {
  const hit = await page.evaluate((src) => { const m = document.body.innerText.match(new RegExp(src)); if (!m) return null; const i = m.index; return document.body.innerText.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, " "); }, BAD_TEXT.source);
  if (hit && !badSeen.has(label)) badSeen.set(label, hit);
}

async function settle(page, ms = 250) {
  await page.waitForFunction(() => !document.documentElement.classList.contains("i18n-wait") && document.querySelector("#view") && document.querySelector("#view").children.length > 0, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(ms);
}
async function go(page, hash, ms) {
  await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" });
  await settle(page, ms);
  await scanBad(page, `${await page.evaluate(() => document.documentElement.lang)} ${hash}`);
}
async function setLang(page, lang) {
  await page.evaluate((l) => localStorage.setItem("loc_lang", JSON.stringify(l)), lang);
  await page.reload({ waitUntil: "domcontentloaded" });
  await settle(page, 300);
}
async function fresh(page, lang = "en") {
  await page.goto(`${BASE}/#/`, { waitUntil: "domcontentloaded" });
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem("loc_lang", JSON.stringify(l)); }, lang);
  await page.reload({ waitUntil: "domcontentloaded" });
  await settle(page);
}
const num = (s) => { const m = String(s || "").replace(/,/g, "").match(/\d+/); return m ? +m[0] : NaN; };
const sarOf = (s) => { const m = String(s || "").match(/SAR\s*([\d,]+)/) || String(s || "").match(/([\d,]+)\s*ر\.س/); return m ? m[1] : /request/i.test(s) ? "request" : null; };
const dupes = (a) => a.filter((x, i) => a.indexOf(x) !== i);
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const sortedBy = (vals, dir) => vals.every((v, i) => i === 0 || (dir > 0 ? vals[i - 1] <= v : vals[i - 1] >= v));

const page = await newPage();
await fresh(page);

/* ===================================================================== OC-105 */
if (want("105")) {
  const ID = "OC-105";

  /* ---------- Explore ---------- */
  step("OC-105 · #/explore");
  const LOC = await page.evaluate(() => LOCATIONS.map((l) => ({ id: l.id, name: l.name, category: l.category, zone: l.zone, day: l.pricing.mode === "request" ? null : l.pricing.day, crewMax: l.crewMax, parking: l.parking, verified: l.verified, unfilmed: l.badges.some((b) => b.code === "NEVER_FILMED"), night: l.rules.allowed.some((r) => /night/i.test(r)) ? "yes" : l.rules.onRequest.some((r) => /night/i.test(r)) ? "ask" : "no", hay: (l.name + " " + l.category + " " + l.tags.join(" | ") + " " + l.blurb).toLowerCase() })));
  const exRows = () => page.$$eval("#results .grid a.card, #results .map-list a.map-item", (as) => as.map((a) => ({ id: a.getAttribute("href").split("/").pop(), name: a.querySelector("h3")?.innerText.trim(), price: (a.querySelector(".price") || a.querySelector(".small"))?.innerText.trim(), badges: [...a.querySelectorAll(".badge")].map((b) => b.innerText.trim()) })));
  const exCount = async () => num(await page.locator("#count").innerText());
  await go(page, "#/explore");
  let rows = await exRows();
  check(ID, `explore: unfiltered list shows every location once (${rows.length}/${LOC.length})`, rows.length === LOC.length && !dupes(rows.map((r) => r.id)).length, `rendered ${rows.length}, data ${LOC.length}, dupes ${dupes(rows.map((r) => r.id))}`);
  check(ID, "explore: count label equals rendered rows", (await exCount()) === rows.length, `label ${await exCount()} vs ${rows.length}`);
  check(ID, "explore: no pagination — whole result set is rendered (no 'show more' control)", !(await page.locator("#view :is(button,a):text-matches('show more|load more|next page', 'i')").count()), "found a paging control");

  // search
  for (const term of ["rooftop", "warehouse", "kitchen"]) {
    await page.fill("#eq", term); await page.press("#eq", "Enter"); await page.waitForTimeout(250);
    rows = await exRows();
    const expect = LOC.filter((l) => l.hay.includes(term)).map((l) => l.id);
    const wrong = rows.filter((r) => !LOC.find((l) => l.id === r.id).hay.includes(term)).map((r) => r.id);
    check(ID, `explore: search "${term}" narrows to matching rows (${rows.length})`, rows.length > 0 && rows.length < LOC.length && !wrong.length && sameSet(rows.map((r) => r.id), expect), `shown ${rows.map((r) => r.id)} expected ${expect} non-matching ${wrong}`);
    check(ID, `explore: count label matches rows for "${term}"`, (await exCount()) === rows.length, `label ${await exCount()} vs ${rows.length}`);
  }
  await page.click("#interpret [data-rm='*']"); await page.waitForTimeout(250);
  check(ID, "explore: Clear all restores the full count", (await exRows()).length === LOC.length && (await exCount()) === LOC.length && (await page.inputValue("#eq")) === "", `rows ${(await exRows()).length} label ${await exCount()} box "${await page.inputValue("#eq")}"`);

  // filters
  const exFilters = [
    ["f-type", (await page.$$eval("#f-type option", (o) => o.map((x) => x.value).filter(Boolean))), (l, v) => l.category === v],
    ["f-zone", (await page.$$eval("#f-zone option", (o) => o.map((x) => x.value).filter(Boolean))), (l, v) => l.zone === v],
    ["f-budget", (await page.$$eval("#f-budget option", (o) => o.map((x) => x.value).filter(Boolean))), (l, v) => l.day == null || l.day <= +v],
    ["f-crew", (await page.$$eval("#f-crew option", (o) => o.map((x) => x.value).filter(Boolean))), (l, v) => l.crewMax >= +v]
  ];
  for (const [sel, vals, fn] of exFilters) {
    const bad = [];
    for (const v of vals) {
      await page.selectOption("#" + sel, v); await page.waitForTimeout(120);
      rows = await exRows();
      const expect = LOC.filter((l) => fn(l, v)).map((l) => l.id);
      const shown = rows.map((r) => r.id);
      const label = await exCount();
      const emptyOk = expect.length === 0 && (await page.locator("#results .empty h2").count()) > 0;
      if (!(emptyOk || sameSet(shown, expect)) || label !== shown.length) bad.push(`${v}: shown ${shown.length} expected ${expect.length} label ${label}`);
    }
    await page.selectOption("#" + sel, "");
    check(ID, `explore: filter ${sel} (${vals.length} values) returns only matching rows and the count label matches`, !bad.length, short(bad));
  }
  for (const [k, fn] of [["parking", (l) => l.parking >= 3], ["night", (l) => l.night !== "no"], ["unfilmed", (l) => l.unfilmed]]) {
    await page.check(`#filters input[data-k="${k}"]`); await page.waitForTimeout(150);
    rows = await exRows();
    const expect = LOC.filter(fn).map((l) => l.id);
    check(ID, `explore: toggle ${k} returns only matching rows (${rows.length}) and the label matches`, sameSet(rows.map((r) => r.id), expect) && (await exCount()) === rows.length, `shown ${rows.map((r) => r.id)} expected ${expect} label ${await exCount()}`);
    await page.uncheck(`#filters input[data-k="${k}"]`); await page.waitForTimeout(120);
  }
  // sorting (only one direction is offered for each key)
  for (const [v, key, dir] of [["price", (l) => l.day ?? 1e9, 1], ["crew", (l) => l.crewMax, -1], ["verified", (l) => l.verified, -1]]) {
    await page.selectOption("#sort", v); await page.waitForTimeout(150);
    rows = await exRows();
    const vals = rows.map((r) => key(LOC.find((l) => l.id === r.id)));
    check(ID, `explore: sort "${v}" orders rows ${dir > 0 ? "ascending" : "descending"} and keeps all ${LOC.length}`, sortedBy(vals, dir) && rows.length === LOC.length, `order ${vals.join(",")}`);
  }
  info(ID, "explore: each sort key offers one direction only (price low→high, crew high→low, newest verified first)");
  await page.selectOption("#sort", "rec");
  // empty state
  await go(page, "#/explore?type=Rooftop&crew=60&budget=3000");
  const emptyTxt = (await page.locator("#results").innerText()).trim();
  check(ID, "explore: filters with no result show an empty-state message", /Nothing matches/i.test(emptyTxt) && (await exCount()) === 0, `results text "${emptyTxt.slice(0, 80)}"`);
  await go(page, "#/explore");
  await page.fill("#eq", "zzqqxx"); await page.press("#eq", "Enter"); await page.waitForTimeout(200);
  check(ID, "explore: a nonsense search says there is no exact match (not a silent full list)", /no exact match/i.test(await page.locator("#count").innerText()), `count "${await page.locator("#count").innerText()}"`);
  // back navigation keeps filters (they live in the URL)
  await go(page, "#/explore");
  const someCat = LOC[3].category;
  await page.selectOption("#f-type", someCat); await page.selectOption("#sort", "price"); await page.waitForTimeout(150);
  const before = (await exRows()).map((r) => r.id);
  await page.click("#results a.card >> nth=0"); await page.waitForTimeout(300);
  await page.goBack(); await settle(page);
  check(ID, "explore: filter + sort survive opening a record and going back", (await page.inputValue("#f-type")) === someCat && (await page.inputValue("#sort")) === "price" && JSON.stringify((await exRows()).map((r) => r.id)) === JSON.stringify(before), `type "${await page.inputValue("#f-type")}" sort "${await page.inputValue("#sort")}"`);
  // record detail consistency
  await go(page, "#/explore");
  rows = await exRows();
  const exPick = [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1], rows.find((r) => /request/i.test(r.price))].filter(Boolean);
  for (const r of exPick) {
    await go(page, `#/location/${r.id}`);
    const d = await page.evaluate(() => ({ name: document.querySelector("#view h1")?.innerText.trim(), price: document.querySelector("#view .amount")?.innerText.trim(), id: document.querySelector(".crumbs .mono")?.innerText.trim(), text: document.querySelector("#view").innerText }));
    const missingBadges = r.badges.filter((b) => !d.text.includes(b));
    check(ID, `explore→detail ${r.id}: same name, SAR price, ID and badges as the list row`, d.name === r.name && sarOf(d.price) === sarOf(r.price) && d.id === r.id && !missingBadges.length, `list "${r.name}" ${r.price} [${r.badges}] / detail "${d.name}" ${d.price} ${d.id} missing badges [${missingBadges}]`);
  }

  // map view lists the same rows as the grid
  await go(page, "#/explore?parking=1&sort=crew");
  const gridIds = (await exRows()).map((r) => r.id);
  await page.click("[data-view=map]"); await page.waitForTimeout(200);
  const mapIds = (await exRows()).map((r) => r.id);
  const pins = await page.$$eval("#results .pin", (ps) => ps.map((p) => p.dataset.pin));
  check(ID, `explore: map view lists the same ${gridIds.length} rows, same order, one pin each`, JSON.stringify(mapIds) === JSON.stringify(gridIds) && sameSet(pins, gridIds), `grid ${gridIds} map ${mapIds} pins ${pins}`);
  // shortlist: first four compared, the rest listed below — nobody lost or doubled
  await go(page, "#/explore");
  rows = await exRows();
  const saveIds = rows.slice(0, 6).map((r) => r.id);
  for (const id of saveIds) { await page.click(`[data-save="${id}"]`); await page.waitForTimeout(40); }
  await go(page, "#/shortlist");
  const sl = await page.evaluate(() => ({ cmp: [...document.querySelectorAll(".compare thead a")].map((a) => a.getAttribute("href").split("/").pop()), more: [...document.querySelectorAll(".grid a.card")].map((a) => a.getAttribute("href").split("/").pop()), head: document.querySelector(".page-head p").innerText, badge: document.querySelector("#slCount").innerText, rate: [...document.querySelectorAll(".compare tbody tr:first-child td")].map((td) => td.innerText.trim()) }));
  check(ID, `shortlist: ${saveIds.length} saved = 4 compared + ${saveIds.length - 4} below, header and badge agree`, sameSet([...sl.cmp, ...sl.more], saveIds) && sl.cmp.length === 4 && num(sl.head) === saveIds.length && +sl.badge === saveIds.length, JSON.stringify(sl));
  const rateBad = sl.cmp.filter((id, i) => sarOf(sl.rate[i]) !== sarOf(rows.find((r) => r.id === id).price));
  check(ID, "shortlist: compare table day rate equals the list price for each location", !rateBad.length, `mismatch ${rateBad} (${sl.rate})`);
  await page.click(`[data-save="${saveIds[0]}"]`); await page.waitForTimeout(150);
  check(ID, "shortlist: removing one updates columns, header and badge", (await page.locator(".compare thead a").count()) === 4 && num(await page.locator(".page-head p").innerText()) === saveIds.length - 1 && +(await page.locator("#slCount").innerText()) === saveIds.length - 1, await page.locator(".page-head p").innerText());
  await page.evaluate(() => localStorage.removeItem("loc_shortlist"));

  /* ---------- Library ---------- */
  step("OC-105 · #/library");
  const LIB = await page.evaluate(() => LIBRARY.map((l) => ({ ...l, hay: `${l.rn} ${l.name} ${l.type} ${LIBRARY_GROUPS[l.group]}`.toLowerCase() })));
  const GROUPS = await page.evaluate(() => Object.keys(LIBRARY_GROUPS));
  const libRows = () => page.$$eval(".lib-grid .lib-card", (bs) => bs.map((b) => ({ rn: b.dataset.rn, name: b.querySelector(".lib-name").innerText.trim(), price: b.querySelector(".lib-price").innerText.trim(), av: b.querySelector(".lib-av")?.innerText.trim() || "" })));
  const libCount = async () => { const t = await page.locator("#view p.muted.small").filter({ hasText: /of \d+ shown/ }).innerText(); return { shown: num(t), total: num(t.split("of")[1]) }; };
  await go(page, "#/library");
  let lr = await libRows();
  check(ID, `library: unfiltered list shows every RN once (${lr.length}/${LIB.length})`, lr.length === LIB.length && !dupes(lr.map((r) => r.rn)).length, `rendered ${lr.length} dupes ${short(dupes(lr.map((r) => r.rn)))}`);
  check(ID, "library: 'N of M shown' equals rendered rows", (await libCount()).shown === lr.length && (await libCount()).total === LIB.length, JSON.stringify(await libCount()));
  for (const term of ["villa", "hospital", "rn 1"].slice(0, 2).concat([LIB[10].name.split(" ")[0]])) {
    await page.fill("#libForm input[name=q]", term); await page.waitForTimeout(600); await settle(page, 100);
    lr = await libRows();
    const w = term.toLowerCase().split(/\s+/);
    const expect = LIB.filter((l) => w.every((x) => l.hay.includes(x))).map((l) => l.rn);
    check(ID, `library: search "${term}" narrows to matching rows (${lr.length}) and label matches`, lr.length > 0 && sameSet(lr.map((r) => r.rn), expect) && (await libCount()).shown === lr.length, `shown ${lr.length} expected ${expect.length} label ${(await libCount()).shown}`);
  }
  // the box says "Search name, type or RN…" and each card is labelled "RN 12": typing the label must find that RN
  for (const term of ["RN 12", "rn12"]) {
    await page.fill("#libForm input[name=q]", term); await page.waitForTimeout(600); await settle(page, 100);
    lr = await libRows();
    check(ID, `library: searching "${term}" (as printed on the card) finds RN 12 and only RN 12`, lr.length === 1 && lr[0].rn === "12", `shown ${lr.length}: ${short(lr.map((r) => "RN " + r.rn + " " + r.name), 4)}`);
  }
  await page.fill("#libForm input[name=q]", ""); await page.waitForTimeout(600); await settle(page, 100);
  check(ID, "library: clearing the search restores the full count", (await libRows()).length === LIB.length, `rows ${(await libRows()).length}`);
  await page.fill("#libForm input[name=q]", "zzqqxx"); await page.waitForTimeout(600); await settle(page, 100);
  check(ID, "library: a search with no results shows an empty-state message", (await libRows()).length === 0 && /No locations match/i.test(await page.locator(".lib-grid").innerText()), `grid "${(await page.locator(".lib-grid").innerText()).slice(0, 60)}"`);
  const badG = [];
  for (const g of GROUPS) {
    await go(page, `#/library?g=${g}`);
    lr = await libRows();
    const tab = num(await page.locator(`.lib-groups a[href="#/library?g=${g}"] .mono`).innerText());
    const expect = LIB.filter((l) => l.group === g).map((l) => l.rn);
    if (!sameSet(lr.map((r) => r.rn), expect) || tab !== lr.length || (await libCount()).shown !== lr.length) badG.push(`${g}: shown ${lr.length} expected ${expect.length} tab ${tab}`);
  }
  check(ID, `library: each of ${GROUPS.length} group tabs returns only its rows and its count badge matches`, !badG.length, short(badG));
  for (const av of ["weekdays", "weekends"]) {
    await go(page, `#/library?av=${av}`);
    lr = await libRows();
    const expect = LIB.filter((l) => l.avail === "both" || l.avail === av).map((l) => l.rn);
    check(ID, `library: availability "${av}" returns only matching rows (${lr.length}) and label matches`, sameSet(lr.map((r) => r.rn), expect) && (await libCount()).shown === lr.length, `shown ${lr.length} expected ${expect.length}`);
  }
  await go(page, "#/library?priced=1");
  lr = await libRows();
  check(ID, `library: "With a day rate" returns only priced rows (${lr.length})`, sameSet(lr.map((r) => r.rn), LIB.filter((l) => l.lo != null).map((l) => l.rn)) && lr.every((r) => /SAR/.test(r.price)), `shown ${lr.length}`);
  await go(page, "#/library?sort=price");
  lr = await libRows();
  const prices = lr.map((r) => LIB.find((l) => l.rn === r.rn).lo ?? 1e9);
  check(ID, "library: sort by price is ascending, unpriced last, nothing lost", sortedBy(prices, 1) && lr.length === LIB.length, `first ${prices.slice(0, 8)}`);
  await go(page, "#/library?sort=name");
  lr = await libRows();
  check(ID, "library: sort by name is alphabetical", lr.every((r, i) => i === 0 || lr[i - 1].name.localeCompare(r.name) <= 0), `bad pair near ${lr.findIndex((r, i) => i && lr[i - 1].name.localeCompare(r.name) > 0)}`);
  await go(page, "#/library");
  lr = await libRows();
  check(ID, "library: default sort follows RN order", JSON.stringify(lr.map((r) => r.rn)) === JSON.stringify(LIB.map((l) => l.rn)), "order differs from data");
  info(ID, "library: sorts offer one direction only (price low→high, name A→Z)");
  // back navigation
  await go(page, "#/library?g=homes&sort=price");
  await page.click(".main-nav a[href='#/explore']"); await settle(page);
  await page.goBack(); await settle(page);
  check(ID, "library: group + sort survive navigating away and back", (await page.locator(".lib-groups a.on").innerText()).includes("Villas") && (await page.inputValue("#libForm select[name=sort]")) === "price", `tab "${await page.locator(".lib-groups a.on").innerText()}"`);
  // record detail (the request dialog)
  await go(page, "#/library");
  lr = await libRows();
  for (const r of [lr[0], lr[40], lr.find((x) => /request/i.test(x.price)) || lr[80]].filter(Boolean)) {
    await page.click(`.lib-card[data-rn="${r.rn}"]`); await page.waitForTimeout(150);
    const d = await page.evaluate(() => { const m = document.querySelector("#libModal"); return m && { name: m.querySelector("h2").innerText.trim(), rn: m.querySelector(".lib-rn").innerText.trim(), price: m.querySelector(".lib-facts div b").innerText.trim(), av: m.querySelectorAll(".lib-facts div b")[1].innerText.trim() }; });
    check(ID, `library→detail RN ${r.rn}: dialog shows the same name, RN, SAR price and availability`, d && d.name === r.name && d.rn.startsWith(`RN ${r.rn}`) && d.price === r.price.replace(/\s*\/ day$/, "") && (r.av ? d.av === r.av : true), `list ${JSON.stringify(r)} dialog ${JSON.stringify(d)}`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(100);
  }

  /* ---------- Marketplace browse ---------- */
  step("OC-105 · marketplace browse (#/market/<cat>, #/supplier/<id>)");
  const MK = await page.evaluate(() => {
    const vs = MARKET.api.getVendors(); const items = MARKET.api.getItems();
    const vOk = (id) => (vs.find((v) => v.id === id)?.status || "Active") === "Active" && MARKET.hooks.bookable(id);
    return { cats: Object.keys(MARKET_CATS), items: items.map((i) => ({ id: i.id, cat: i.cat, vendor: i.vendor, title: i.title, subtype: i.subtype, created: i.created, views: i.views || 0, f: i.f || {}, pub: i.status === "live" && vOk(i.vendor), client: MARKET.api.clientPrice(i), hay: [i.title, i.subtype, i.desc, vs.find((v) => v.id === i.vendor)?.company, ...Object.values(i.f || {}).flat()].join(" ").toLowerCase() })), vendors: vs.map((v) => ({ id: v.id, status: v.status || "Active", company: v.company })) };
  });
  const mkRows = () => page.$$eval(".mk-grid a.mk-card", (as) => as.map((a) => ({ id: a.getAttribute("href").split("/").pop(), title: a.querySelector("h3").innerText.trim(), price: a.querySelector(".mk-price").innerText.trim() })));
  const mkCount = async () => num(await page.locator(".results-meta span").first().innerText());
  await go(page, "#/market");
  const homeSeeAll = await page.$$eval("a.link.arrow[href^='#/market/']", (as) => as.map((a) => [a.getAttribute("href").split("/").pop(), parseInt(a.innerText.replace(/\D+/g, ""), 10)]));
  for (const cat of MK.cats) {
    const pub = MK.items.filter((i) => i.pub && i.cat === cat);
    await go(page, `#/market/${cat}`);
    const r = await mkRows();
    const tab = num(await page.locator(`.mk-tabs a[href="#/market/${cat}"] .mono`).innerText());
    const seeAll = (homeSeeAll.find(([c]) => c === cat) || [])[1];
    check(ID, `market ${cat}: lists every public item once (${r.length}/${pub.length}); label, tab and "See all" counts agree`, sameSet(r.map((x) => x.id), pub.map((x) => x.id)) && !dupes(r.map((x) => x.id)).length && (await mkCount()) === r.length && tab === r.length && seeAll === r.length, `shown ${r.length} data ${pub.length} label ${await mkCount()} tab ${tab} seeAll ${seeAll}`);
    // price must be the client price, never the supplier rate
    const wrongPrice = r.filter((x) => { const it = MK.items.find((i) => i.id === x.id); return it.client ? sarOf(x.price) !== it.client.toLocaleString("en-US") : !/request/i.test(x.price); });
    check(ID, `market ${cat}: every card shows the client price (supplier rate + fee)`, !wrongPrice.length, short(wrongPrice.map((x) => `${x.id} ${x.price}`)));
    // sorting both ways
    const order = async (s) => { await go(page, `#/market/${cat}?sort=${s}`); return (await mkRows()).map((x) => MK.items.find((i) => i.id === x.id)); };
    const low = await order("low"), high = await order("high");
    check(ID, `market ${cat}: price sort low→high and high→low are correctly ordered, unpriced last both ways`, sortedBy(low.filter((x) => x.client).map((x) => x.client), 1) && sortedBy(high.filter((x) => x.client).map((x) => x.client), -1) && low.findIndex((x) => !x.client) < 0 === (high.findIndex((x) => !x.client) < 0) && (low.every((x, i) => x.client || low.slice(i).every((y) => !y.client))) && high.every((x, i) => x.client || high.slice(i).every((y) => !y.client)) && low.length === pub.length && high.length === pub.length, `low ${low.map((x) => x.client)} high ${high.map((x) => x.client)}`);
    const nw = await order("new");
    check(ID, `market ${cat}: "Newest" sorts by created date, newest first`, sortedBy(nw.map((x) => x.created), -1), `${nw.map((x) => x.created)}`);
    // subtype chips
    await go(page, `#/market/${cat}`);
    const subs = await page.$$eval("[data-sub]", (bs) => bs.map((b) => b.dataset.sub).filter(Boolean));
    const badSub = [];
    for (const s of subs) {
      await go(page, `#/market/${cat}?sub=${encodeURIComponent(s)}`);
      const rr = await mkRows(); const exp = pub.filter((i) => i.subtype === s).map((i) => i.id);
      if (!sameSet(rr.map((x) => x.id), exp) || (await mkCount()) !== rr.length) badSub.push(`${s}: ${rr.length}/${exp.length} label ${await mkCount()}`);
    }
    check(ID, `market ${cat}: each of ${subs.length} type chips returns only that type, label matches`, !badSub.length, short(badSub));
    // search
    const word = (pub[0]?.title || "x").split(/\s+/).find((w) => w.length > 3) || "x";
    await go(page, `#/market/${cat}`);
    await page.fill("#mkf input[name=q]", word); await page.click("#mkf button[type=submit]"); await settle(page, 150);
    const rs = await mkRows(); const exp = pub.filter((i) => i.hay.includes(word.toLowerCase())).map((i) => i.id);
    check(ID, `market ${cat}: search "${word}" returns only matching items (${rs.length}) and label matches`, rs.length > 0 && sameSet(rs.map((x) => x.id), exp) && (await mkCount()) === rs.length, `shown ${rs.map((x) => x.id)} expected ${exp}`);
  }
  // casting-only filters
  const cast = MK.items.filter((i) => i.pub && i.cat === "casting");
  const castChecks = [["age", "18-30", (i) => +i.f.age >= 18 && +i.f.age <= 30], ["ht", "165-179", (i) => { const h = +(i.f.body?.height || i.f.height); return h >= 165 && h <= 179; }], ["build", "Athletic", (i) => i.f.body?.build === "Athletic"], ["look", "Saudi", (i) => (i.f.look || []).includes("Saudi")]];
  for (const [k, v, fn] of castChecks) {
    await go(page, `#/market/casting?${k}=${encodeURIComponent(v)}`);
    const rr = await mkRows(); const exp = cast.filter(fn).map((i) => i.id);
    check(ID, `market casting: filter ${k}=${v} returns only matching talent (${rr.length}) and label matches`, sameSet(rr.map((x) => x.id), exp) && (await mkCount()) === rr.length, `shown ${rr.map((x) => x.id)} expected ${exp}`);
  }
  await go(page, "#/market/cameras?q=zzqqxx");
  check(ID, "market: a search with no results shows an empty-state message", (await page.locator("#view .empty h2").count()) > 0 && (await mkCount()) === 0, "no .empty block");
  // back navigation
  await go(page, "#/market/cameras?sort=high");
  await page.click(".mk-grid a.mk-card >> nth=0"); await settle(page);
  await page.goBack(); await settle(page);
  check(ID, "market: sort survives opening an item and going back", (await page.inputValue("#mkf select[name=sort]")) === "high", `sort "${await page.inputValue("#mkf select[name=sort]")}"`);
  // detail consistency: list row vs item page
  const picks = [];
  for (const cat of ["cameras", "production", "casting", "vehicles"]) { await go(page, `#/market/${cat}`); const r = await mkRows(); if (r[0]) picks.push(r[0]); if (r[2]) picks.push(r[2]); }
  for (const r of picks.slice(0, 6)) {
    await go(page, `#/item/${r.id}`);
    const d = await page.evaluate(() => ({ title: document.querySelector("#view h1")?.innerText.trim(), price: document.querySelector("#reqPanel > div")?.innerText.trim(), id: document.querySelector(".detail-sub .mono")?.innerText.trim() }));
    check(ID, `market→item ${r.id}: same title, ID and client SAR price on the item page`, d.title === r.title && d.id === r.id && sarOf(d.price) === sarOf(r.price), `list "${r.title}" ${r.price} / item "${d.title}" ${d.price} ${d.id}`);
  }
  // supplier pages
  const badV = [];
  for (const v of MK.vendors.filter((x) => x.status === "Active")) {
    await go(page, `#/supplier/${v.id}`);
    const r = await mkRows(); const exp = MK.items.filter((i) => i.pub && i.vendor === v.id).map((i) => i.id);
    const lbl = num(await page.locator(".detail-sub span").last().innerText());
    if (!sameSet(r.map((x) => x.id), exp) || lbl !== r.length) badV.push(`${v.id}: ${r.length}/${exp.length} label ${lbl}`);
  }
  check(ID, "market: each supplier page lists exactly that supplier's public items, label matches", !badV.length, short(badV));

  /* ---------- Ops ---------- */
  step("OC-105 · Ops tables");
  // Inventory
  await go(page, "#/ops/inventory");
  const invBtns = await page.$$eval(".ops-filters button", (bs) => bs.map((b) => [b.dataset.f, parseInt(b.querySelector(".mono").innerText, 10)]));
  const invTotal = invBtns.find(([f]) => f === "All")[1];
  const badInv = [];
  for (const [f, n] of invBtns) {
    await page.click(`.ops-filters button[data-f="${f}"]`); await page.waitForTimeout(80);
    const st = await page.$$eval(".dtable tbody tr[data-id]", (tr) => tr.map((r) => r.querySelector("[data-status] .tag").innerText.trim()));
    const want = f === "Needs review" ? ["In review", "Changes pending", "Needs evidence"] : [f];
    if (st.length !== n || (f !== "All" && st.some((s) => !want.includes(s)))) badInv.push(`${f}: rows ${st.length} label ${n} statuses ${[...new Set(st)]}`);
    if (f !== "All" && (await page.getAttribute(`.ops-filters button[data-f="${f}"]`, "aria-pressed")) !== "true") badInv.push(`${f}: aria-pressed not set`);
  }
  check(ID, `ops inventory: each status filter shows only that status and its count label equals the rows (${invBtns.length} filters)`, !badInv.length, short(badInv));
  check(ID, "ops inventory: header total equals the All count", num(await page.locator(".ops-top .muted").first().innerText()) === invTotal, `header "${await page.locator(".ops-top .muted").first().innerText()}" All ${invTotal}`);
  await page.click('.ops-filters button[data-f="Published"]');
  const invPub = await page.$$eval(".dtable tbody tr", (tr) => tr.slice(0, 3).map((r) => ({ id: r.dataset.id, name: r.querySelector("b").innerText.trim() })));
  for (const r of invPub) {
    await go(page, `#/location/${r.id}`);
    check(ID, `ops inventory→live page ${r.id}: same name and ID`, (await page.locator("#view h1").innerText()).trim() === r.name && (await page.locator(".crumbs .mono").innerText()).trim() === r.id, `list "${r.name}" page "${await page.locator("#view h1").innerText()}"`);
  }
  await go(page, "#/ops/inventory");
  await page.click('.ops-filters button[data-f="Draft"]');
  await page.click(".dtable tbody tr >> nth=0 >> a"); await settle(page);
  await page.goBack(); await settle(page);
  const invAfter = await page.$$eval(".ops-filters button[aria-pressed=true]", (b) => b.map((x) => x.dataset.f));
  info(ID, `ops inventory: status filter after open+back is "${invAfter}" (filter is kept in memory only; the UI makes no claim to keep it)`);

  // Sourcing
  const SRC = await page.evaluate(() => DB.all("locations", (l) => !l.duplicate_of).map((l) => ({ id: l.id, name: l.name, stage: l.stage, cat: l.category_code, who: l.assigned_to, due: l.next_action_due, hay: `${l.id} ${l.name} ${l.neighborhood || ""} ${(DB.get("location_categories", l.category_code) || { name: l.category_code || "—" }).name}`.toLowerCase() })));
  const STAGE = await page.evaluate(() => Object.fromEntries(SRC_STAGES));
  const srcRows = () => page.$$eval(".dtable tbody tr", (tr) => tr.filter((r) => r.children.length > 1).map((r) => ({ id: r.children[0].innerText.trim(), name: r.children[1].querySelector("b").innerText.trim(), stage: r.children[2].innerText.trim() })));
  await go(page, "#/ops/sourcing");
  let sr = await srcRows();
  check(ID, `ops sourcing: unfiltered table lists every location once (${sr.length}/${SRC.length})`, sameSet(sr.map((r) => r.id), SRC.map((l) => l.id)) && !dupes(sr.map((r) => r.id)).length, `shown ${sr.length}`);
  const dueKey = sr.map((r) => SRC.find((l) => l.id === r.id).due || "9");
  check(ID, "ops sourcing: rows are ordered by next action due date (soonest first)", sortedBy(dueKey, 1), dueKey.join(","));
  const stageLinks = await page.$$eval(".ops-filters a", (as) => as.map((a) => [new URL(a.href).hash.match(/stage=(\w+)/)?.[1] || "", parseInt(a.querySelector(".mono").innerText, 10)]));
  const badStage = [];
  for (const [k, n] of stageLinks) {
    await go(page, `#/ops/sourcing${k ? "?stage=" + k : ""}`);
    sr = await srcRows();
    if (sr.length !== n || (k && sr.some((r) => r.stage !== STAGE[k]))) badStage.push(`${k || "All"}: rows ${sr.length} label ${n}`);
  }
  check(ID, `ops sourcing: each stage filter (${stageLinks.length}) returns only that stage, count label equals rows`, !badStage.length, short(badStage));
  for (const term of ["café", "olaya", SRC[0].id.toLowerCase()]) {
    await go(page, `#/ops/sourcing?q=${encodeURIComponent(term)}`);
    sr = await srcRows();
    const exp = SRC.filter((l) => l.hay.includes(term)).map((l) => l.id);
    check(ID, `ops sourcing: search "${term}" returns only matching rows (${sr.length})`, sr.length > 0 && sameSet(sr.map((r) => r.id), exp), `shown ${sr.map((r) => r.id)} expected ${exp}`);
  }
  await go(page, "#/ops/sourcing?q=zzqqxx");
  check(ID, "ops sourcing: a search with no results shows an empty-state row", /No locations match/i.test(await page.locator(".dtable tbody").innerText()), "no empty message");
  await go(page, "#/ops/sourcing?q=zzqqxx");
  await page.fill("#srcForm input[name=q]", ""); await page.waitForTimeout(600); await settle(page, 100);
  check(ID, "ops sourcing: clearing the search restores the full list", (await srcRows()).length === SRC.length, `rows ${(await srcRows()).length}`);
  const cats = [...new Set(SRC.map((l) => l.cat))].slice(0, 4);
  const badCat = [];
  for (const c of cats) { await go(page, `#/ops/sourcing?cat=${c}`); sr = await srcRows(); const exp = SRC.filter((l) => l.cat === c).map((l) => l.id); if (!sameSet(sr.map((r) => r.id), exp)) badCat.push(`${c}: ${sr.length}/${exp.length}`); }
  const whos = [...new Set(SRC.map((l) => l.who).filter(Boolean))];
  for (const w of whos) { await go(page, `#/ops/sourcing?who=${w}`); sr = await srcRows(); const exp = SRC.filter((l) => l.who === w).map((l) => l.id); if (!sameSet(sr.map((r) => r.id), exp)) badCat.push(`who ${w}: ${sr.length}/${exp.length}`); }
  check(ID, `ops sourcing: category (${cats.length}) and assignee (${whos.length}) filters return only matching rows`, !badCat.length, short(badCat));
  await go(page, "#/ops/sourcing");
  const flagStats = await page.$$eval(".stats a.stat", (as) => as.map((a) => [new URL(a.href).hash.match(/flag=(\w+)/)?.[1], parseInt(a.querySelector("b").innerText, 10), a.querySelector("span").innerText]));
  const badFlag = [];
  for (const [k, n, label] of flagStats) { await go(page, `#/ops/sourcing?flag=${k}`); sr = await srcRows(); if (sr.length !== n) badFlag.push(`${label}: tile says ${n}, table shows ${sr.length} (${sr.filter((r) => /Published|Declined|Inactive/i.test(r.stage)).map((r) => r.id + " " + r.stage).join(", ")})`); }
  check(ID, "ops sourcing: each flag tile's number equals the rows shown when it is clicked", !badFlag.length, short(badFlag, 5));
  await go(page, "#/ops/sourcing?stage=reviewed&q=al");
  await page.click(".dtable tbody tr >> nth=0 >> td >> nth=0 >> a"); await settle(page);
  await page.goBack(); await settle(page);
  check(ID, "ops sourcing: stage + search survive opening a record and going back", (await page.inputValue("#srcForm input[name=q]")) === "al" && /stage=reviewed/.test(page.url()), `url ${page.url()}`);
  await go(page, "#/ops/sourcing");
  sr = await srcRows();
  for (const r of [sr[0], sr[Math.floor(sr.length / 2)], sr[sr.length - 1]]) {
    await go(page, `#/ops/sourcing/${r.id}`);
    const d = await page.evaluate(() => ({ name: document.querySelector("#opsMain h1")?.innerText.trim(), id: document.querySelector("#opsMain .ops-top .mono")?.innerText.trim(), stage: document.querySelector("#opsMain .ops-top .tag")?.innerText.trim() }));
    check(ID, `ops sourcing→record ${r.id}: same name, ID and stage`, d.name === r.name && d.id === r.id && d.stage === r.stage, `list ${JSON.stringify(r)} record ${JSON.stringify(d)}`);
  }

  // Leads (kanban)
  await go(page, "#/ops/leads");
  const cols = await page.$$eval(".kcol", (cs) => cs.map((c) => ({ stage: c.getAttribute("aria-label"), label: parseInt(c.querySelector("h3 .mono").innerText, 10), cards: c.querySelectorAll(".kcard").length, refs: [...c.querySelectorAll(".kcard .ref")].map((r) => r.innerText) })));
  const leadsData = await page.evaluate(() => (JSON.parse(localStorage.getItem("loc_leads_v1") || "null") || SEED_LEADS).map((l) => ({ ref: l.ref, stage: l.stage })));
  check(ID, "ops leads: every column's count equals its cards and each card sits in its stage", cols.every((c) => c.label === c.cards && c.refs.every((r) => leadsData.find((l) => l.ref === r)?.stage === c.stage)), JSON.stringify(cols.map((c) => [c.stage, c.label, c.cards])));
  const allRefs = cols.flatMap((c) => c.refs);
  check(ID, `ops leads: all ${leadsData.length} leads shown once`, sameSet(allRefs, leadsData.map((l) => l.ref)) && !dupes(allRefs).length, `shown ${allRefs.length} dupes ${dupes(allRefs)}`);
  check(ID, "ops leads: header 'N open' equals cards outside Won/Lost", num(await page.locator(".ops-top .muted").innerText()) === cols.filter((c) => !["Won", "Lost"].includes(c.stage)).reduce((a, c) => a + c.cards, 0), `header "${await page.locator(".ops-top .muted").innerText()}"`);

  // Projects
  const PRJ = await page.evaluate(() => DB.all("projects").map((p) => ({ id: p.id, title: p.title, status: p.status })));
  const PST = await page.evaluate(() => Object.fromEntries(Object.entries(PROJECTS.P_STATUS).map(([k, [lb]]) => [k, lb])));
  const prjRows = () => page.$$eval(".dtable tbody tr", (tr) => tr.filter((r) => r.children.length > 1).map((r) => ({ id: r.querySelector(".mono").innerText.trim(), title: r.querySelector("a").innerText.trim(), status: r.children[3].innerText.trim(), quote: r.children[5].innerText.trim() })));
  const badP = [];
  for (const s of ["open", ...Object.keys(PST), "all"]) {
    await go(page, `#/ops/projects?s=${s}`);
    const r = await prjRows();
    const exp = PRJ.filter((p) => (s === "open" ? !["completed", "cancelled"].includes(p.status) : s === "all" ? true : p.status === s)).map((p) => p.id);
    if (!sameSet(r.map((x) => x.id), exp)) badP.push(`${s}: ${r.length}/${exp.length}`);
    if (!r.length && !(await page.locator(".dtable tbody").innerText()).includes("No projects")) badP.push(`${s}: empty without message`);
  }
  check(ID, "ops projects: each status filter returns only matching projects (empty filters say so)", !badP.length, short(badP));
  await go(page, "#/ops/projects?s=all");
  const pr = await prjRows();
  for (const r of pr.slice(0, 3)) {
    await go(page, `#/ops/projects/${r.id}`);
    const d = await page.evaluate(() => ({ title: document.querySelector("#opsMain h1")?.innerText.trim(), id: document.querySelector("#opsMain .small.muted .mono")?.innerText.trim(), status: document.querySelector("#opsMain .ops-top .tag")?.innerText.trim(), total: document.querySelector("#opsMain .stats .stat b")?.innerText.trim() }));
    check(ID, `ops projects→project ${r.id}: same title, ID, status and client SAR total`, d.title === r.title && d.id === r.id && d.status === r.status && sarOf(d.total) === sarOf(r.quote), `list ${JSON.stringify(r)} page ${JSON.stringify(d)}`);
  }

  // Marketplace admin table vs public supplier pages
  await go(page, "#/ops/market");
  const vRows = await page.$$eval("#suppliers tbody tr", (tr) => tr.map((r) => ({ id: r.querySelector("a").getAttribute("href").split("/").pop(), live: parseInt(r.children[2].innerText, 10), status: r.querySelector("select[data-vstat]").value })));
  const badMv = vRows.filter((v) => v.status === "Active" && v.live !== MK.items.filter((i) => i.vendor === v.id && i.pub).length).map((v) => `${v.id}: ops says ${v.live} live, public shows ${MK.items.filter((i) => i.vendor === v.id && i.pub).length}`);
  check(ID, "ops marketplace: supplier 'Live' counts equal what their public page shows", !badMv.length, short(badMv));
}

/* ===================================================================== OC-106 */
const ROUTES_PUBLIC = ["#/", "#/explore", "#/library", "#/location/LOC-0142", "#/collections", "#/how", "#/how/verify", "#/how/protect", "#/owners", "#/brief", "#/market", "#/market/cameras", "#/item/ITM-1001", "#/suppliers"];
const ROUTES_PORTAL = ["#/portal", "#/portal/items"]; // signed in as V-104
const ROUTES_OPS = ["#/ops", "#/ops/inventory", "#/ops/sourcing", "#/ops/leads", "#/ops/projects", "#/ops/market"];
const signInSupplier = (p) => p.evaluate(() => localStorage.setItem("loc_mk_session", JSON.stringify("V-104")));
const signOutSupplier = (p) => p.evaluate(() => localStorage.removeItem("loc_mk_session"));

if (want("106")) {
  const ID = "OC-106";

  /* ---------- 1. Language switch ---------- */
  if (want("106.lang")) {
    step("OC-106 · language switch");
    await fresh(page, "en");
    await go(page, "#/explore");
    await page.click("#langBtn"); await page.waitForLoadState("domcontentloaded"); await settle(page, 400);
    const ar = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, nav: [...document.querySelectorAll(".main-nav a")].map((a) => a.innerText.trim()), btn: document.querySelector("#langBtn").innerText.trim(), h1: document.querySelector("#view h1")?.innerText.trim() }));
    check(ID, "lang: عربي switches to html[lang=ar][dir=rtl]", ar.lang === "ar" && ar.dir === "rtl", JSON.stringify(ar));
    check(ID, "lang: main navigation labels are in Arabic", ar.nav.every((x) => /[؀-ۿ]/.test(x)), `nav ${ar.nav}`);
    check(ID, "lang: page heading and language button flip", /[؀-ۿ]/.test(ar.h1 || "") && ar.btn === "English", `h1 "${ar.h1}" btn "${ar.btn}"`);
    await page.reload({ waitUntil: "domcontentloaded" }); await settle(page);
    check(ID, "lang: Arabic persists after reload", (await page.evaluate(() => document.documentElement.lang + "/" + document.documentElement.dir)) === "ar/rtl", await page.evaluate(() => document.documentElement.lang));
    await page.click("#langBtn"); await page.waitForLoadState("domcontentloaded"); await settle(page, 400);
    const en = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, nav: [...document.querySelectorAll(".main-nav a")].map((a) => a.innerText.trim()) }));
    check(ID, "lang: English restores lang=en dir=ltr and English labels", en.lang === "en" && en.dir === "ltr" && en.nav[0] === "Verified locations", JSON.stringify(en));
    await page.reload({ waitUntil: "domcontentloaded" }); await settle(page);
    check(ID, "lang: English persists after reload", (await page.evaluate(() => document.documentElement.lang)) === "en", "");

    // Untranslated English in visible headings / buttons / labels
    step("OC-106 · untranslated strings in Arabic (headings, buttons, labels, table heads)");
    await setLang(page, "ar");
    const names = await page.evaluate(() => {
      const s = new Set(["LOCATIONATY", "OPS", "RN", "SAR", "ARRI", "RED", "DJI", "Unsplash", "WhatsApp", "PDF", "CSV"]);
      LOCATIONS.forEach((l) => { s.add(l.name); s.add(l.area); });
      LIBRARY.forEach((l) => s.add(l.name));
      MARKET.api.getVendors().forEach((v) => { s.add(v.company); s.add(v.contact); });
      MARKET.api.getItems().forEach((i) => s.add(i.title));
      (window.DB ? DB.all("locations") : []).forEach((l) => s.add(l.name));
      (window.DB ? DB.all("projects") : []).forEach((p) => { s.add(p.title); s.add(p.client_company); s.add(p.client_name); });
      (window.DB ? DB.all("staff") : []).forEach((p) => s.add(p.name));
      SEED_LEADS.forEach((l) => { s.add(l.company); s.add(l.name); });
      return [...s].filter(Boolean);
    });
    const routeTotals = [];
    for (const r of [...ROUTES_PUBLIC, "#/portal?login", ...ROUTES_PORTAL, ...ROUTES_OPS]) {
      const signed = ROUTES_PORTAL.includes(r);
      if (signed) await signInSupplier(page); else await signOutSupplier(page);
      await go(page, r.replace("?login", ""), 400);
      const left = await page.evaluate((names) => {
        const N = new Set(names);
        const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
        const out = new Set();
        document.querySelectorAll("h1,h2,h3,h4,button,a.btn,label,th,legend,.label,.main-nav a,.ops-side a,.pt-nav a,.mk-tabs a,.ops-filters > *,.chip,.stat span").forEach((el) => {
          if (!vis(el) || el.closest("[translate=no],.mono,.card h3,.mk-card h3,.lib-name,.kcard .co")) return;
          const t = el.innerText.replace(/\s+/g, " ").trim();
          if (!t || /[؀-ۿ]/.test(t) || !/[A-Za-z]{3,}/.test(t)) return;
          const core = t.replace(/[\d,.:+×·•—–\-()/%#↗←→“”"'&]+/g, " ").replace(/\s+/g, " ").trim();
          if (N.has(t) || N.has(core) || [...N].some((n) => n && t.includes(n) && t.replace(n, "").replace(/[^A-Za-z]/g, "").length < 3)) return;
          if (/^([A-Z]{1,4}-[\w-]+|[\w.+-]+@[\w.-]+)$/.test(t)) return;
          out.add(t.slice(0, 60));
        });
        return [...out];
      }, names);
      routeTotals.push([r, left.length]);
      check(ID, `ar ${r}: visible headings/buttons/labels are translated (${left.length} left in English)`, left.length === 0, short(left, 8));
    }
    await signOutSupplier(page);
    info(ID, `untranslated per route: ${routeTotals.map(([r, n]) => `${r}=${n}`).join(", ")}`);
    // Lists filter the same way in Arabic: rows and the (translated) count label match English
    const LISTS = [["#/explore?type=Café", "#results a.card", "#count"], ["#/explore?parking=1&crew=20", "#results a.card", "#count"], ["#/library?g=food&av=weekends", ".lib-card", "#view p.muted.small"], ["#/market/casting?look=Saudi", ".mk-grid a.mk-card", ".results-meta span"], ["#/ops/sourcing?stage=contacted", ".dtable tbody tr td.mono", ".ops-filters a[aria-pressed=true] .mono"]];
    const counts = {};
    for (const lang of ["en", "ar"]) {
      await setLang(page, lang);
      for (const [r, rowSel, lblSel] of LISTS) { await go(page, r, 300); counts[lang + r] = [await page.locator(rowSel).count(), num(await page.locator(lblSel).first().innerText())]; }
    }
    const badAr = LISTS.map(([r]) => r).filter((r) => JSON.stringify(counts["en" + r]) !== JSON.stringify(counts["ar" + r]) || counts["ar" + r][0] !== counts["ar" + r][1]);
    check(ID, `ar: ${LISTS.length} filtered lists show the same rows and count label in Arabic as in English`, !badAr.length, short(badAr.map((r) => `${r} en ${counts["en" + r]} ar ${counts["ar" + r]}`)));
    await setLang(page, "en");
  }

  /* ---------- 2. Responsive ---------- */
  if (want("106.resp")) {
    step("OC-106 · responsive layouts (375, 768, 1366; EN + AR)");
    const VIEWS = [[375, 812], [768, 1024], [1366, 900]];
    const RROUTES = ["#/", "#/explore", "#/library", "#/location/LOC-0142", "#/market/casting", "#/item/ITM-1001", "#/portal?login", ...ROUTES_PORTAL, "#/ops", "#/ops/inventory", "#/ops/sourcing", "#/ops/projects", "#/crew"];
    for (const lang of ["en", "ar"]) {
      for (const [w, h] of VIEWS) {
        const p = page; // one page: closing extra contexts kills a --single-process browser
        await p.setViewportSize({ width: w, height: h });
        await fresh(p, lang);
        const overflow = [], navBad = [];
        for (const r of RROUTES) {
          const signed = ROUTES_PORTAL.includes(r);
          if (signed) await signInSupplier(p); else await signOutSupplier(p);
          await go(p, r.replace("?login", ""), 350);
          const res = await p.evaluate(() => {
            const W = innerWidth;
            const desc = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.classList.length ? "." + [...el.classList].slice(0, 2).join(".") : "");
            const flagged = [];
            for (const el of document.body.querySelectorAll("*")) {
              const cs = getComputedStyle(el);
              if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "fixed") continue;
              const b = el.getBoundingClientRect();
              if (!b.width || !b.height) continue;
              if (b.right <= W + 1 && b.left >= -1) continue;
              let p = el.parentElement, clipped = false;
              while (p && p !== document.documentElement) { const ox = getComputedStyle(p).overflowX; if (ox !== "visible") { clipped = true; break; } p = p.parentElement; }
              if (clipped || el.closest(".sr-only,.skip")) continue;
              if (flagged.some((f) => f.contains(el))) continue;
              flagged.push(el);
            }
            const scroll = document.documentElement.scrollWidth;
            const vis = (sel) => [...document.querySelectorAll(sel)].some((a) => { const b = a.getBoundingClientRect(); const cs = getComputedStyle(a); return b.width > 0 && b.height > 0 && cs.visibility !== "hidden" && b.left < W && b.right > 0; });
            const toggle = vis("header [aria-expanded], header .menu-toggle");
            const surface = document.body.className;
            let nav = true, navWhat = "";
            if (/discover/.test(surface)) { nav = toggle || (vis(".main-nav a[href='#/explore']") && vis(".main-nav a[href='#/library']")); navWhat = "header Explore/Library links"; }
            else if (/ops/.test(surface)) { nav = vis(".ops-side a[href='#/ops/sourcing']") || [...document.querySelectorAll(".ops-side a")].some((a) => a.offsetParent); navWhat = "ops side navigation"; }
            else if (/portal/.test(surface) && document.querySelector(".pt-nav")) { nav = [...document.querySelectorAll(".pt-nav a")].some((a) => a.offsetParent); navWhat = "portal navigation"; }
            return { scroll, W, flagged: flagged.slice(0, 4).map((e) => `${desc(e)}[${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)}]`), nav, navWhat };
          });
          if (res.scroll > res.W + 1 || res.flagged.length) overflow.push(`${r}: scrollWidth ${res.scroll}/${res.W} ${res.flagged.join(" ")}`);
          if (!res.nav) navBad.push(`${r} (${res.navWhat})`);
        }
        check(ID, `responsive ${lang} ${w}x${h}: no horizontal page overflow and no element wider than the viewport (${RROUTES.length} routes)`, !overflow.length, short(overflow, 6));
        check(ID, `responsive ${lang} ${w}x${h}: navigation stays reachable`, !navBad.length, `not reachable on ${short(navBad, 6)}`);
      }
    }
    await page.setViewportSize({ width: 1366, height: 900 });
  }

  /* ---------- 3. Dates and numbers ---------- */
  if (want("106.fmt")) {
    step("OC-106 · date and number formats");
    const FROUTES = ["#/", "#/explore", "#/explore?budget=8000", "#/library", "#/location/LOC-0142", "#/location/LOC-0220", "#/market/cameras", "#/item/ITM-1001", "#/ops/inventory", "#/ops/sourcing", "#/ops/projects", "#/ops/market"];
    for (const lang of ["en", "ar"]) {
      await fresh(page, lang);
      const bad = [], cur = [], dates = [];
      for (const r of FROUTES) {
        await go(page, r, 350);
        const f = await page.evaluate((lang) => {
          // Free text typed by staff (e.g. a next action "Counter-offer at SAR 6,500 / day") is data, not formatter output.
          const free = window.DB ? DB.all("locations").flatMap((l) => [l.next_action, l.notes, l.description]).filter(Boolean) : [];
          let T = document.body.innerText; const freeHits = [];
          for (const f of free) if (T.includes(f)) { if (/SAR|\d{4}/.test(f)) freeHits.push(f); T = T.split(f).join(" "); }
          const out = { badNum: [], wrongCur: [], dateBad: [], mixDigits: false, freeHits };
          // amounts: thousands separators on 4+ digit figures next to a currency label
          for (const m of T.matchAll(/SAR\s?([\d,.]+)|([\d,.]+)\s?ر\.س/g)) { const n = m[1] || m[2]; if (!/^\d{1,3}(,\d{3})*(\.\d+)?$/.test(n)) out.badNum.push(m[0]); }
          if (lang === "ar") { for (const m of T.matchAll(/SAR\s?[\d,.]+(?:[–-][\d,.]+)?/g)) { if (free.some((f) => f.includes(m[0]))) freeHits.push(m[0]); else out.wrongCur.push(m[0]); } }
          else { for (const m of T.matchAll(/[\d,.]+\s?ر\.س/g)) out.wrongCur.push(m[0]); }
          // dates
          if (lang === "ar") { for (const m of T.matchAll(/\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4}\b/g)) out.dateBad.push(m[0]); }
          else { for (const m of T.matchAll(/\d{1,2} (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)/g)) out.dateBad.push(m[0]); }
          out.mixDigits = /[٠-٩]/.test(T);
          out.sample = (T.match(lang === "ar" ? /\d{1,2} (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر) \d{4}/ : /\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}/) || [""])[0];
          return out;
        }, lang);
        if (f.badNum.length) bad.push(`${r}: ${short([...new Set(f.badNum)], 3)}`);
        if (f.wrongCur.length) cur.push(`${r}: ${f.wrongCur.length}× e.g. ${short([...new Set(f.wrongCur)], 2)}`);
        if (f.dateBad.length || f.mixDigits) dates.push(`${r}: ${short([...new Set(f.dateBad)], 2)}${f.mixDigits ? " Arabic-Indic digits mixed with Latin" : ""}`);
        if (lang === "ar" && f.freeHits.length) info(ID, `ar ${r}: staff-entered text stays as typed (not formatter output): ${short(f.freeHits, 3)}`);
        if (r === "#/location/LOC-0142") info(ID, `${lang} sample date on ${r}: "${f.sample}"`);
      }
      check(ID, `format ${lang}: every SAR amount uses thousands separators`, !bad.length, short(bad, 4));
      check(ID, `format ${lang}: one currency label per language (${lang === "en" ? "SAR 1,234" : "1,234 ر.س"}) on every route`, !cur.length, short(cur, 6));
      check(ID, `format ${lang}: dates use the ${lang === "en" ? "English" : "Arabic"} month names and Latin digits consistently`, !dates.length, short(dates, 4));
    }
    await fresh(page, "en");
  }

  /* ---------- 4. Accessible controls ---------- */
  if (want("106.a11y")) {
    step("OC-106 · axe-core wcag2a + wcag2aa");
    const AROUTES = ["#/", "#/explore", "#/location/LOC-0142", "#/library", "#/market/cameras", "#/item/ITM-1001", "#/portal?login", "#/ops/sourcing", "#/ops/inventory"];
    const totals = {};
    for (const lang of ["en", "ar"]) {
      await fresh(page, lang);
      for (const r of AROUTES) {
        await go(page, r.replace("?login", ""), 400);
        const res = await new AxeBuilder({ page }).setLegacyMode(true).withTags(["wcag2a", "wcag2aa"]).analyze(); // legacy: no extra page (single-process Chromium)
        const by = res.violations.map((v) => { totals[v.id] = (totals[v.id] || 0) + v.nodes.length; return `${v.id}×${v.nodes.length}${v.id === "color-contrast" ? "" : " [" + v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(", ") + "]"}`; });
        check(ID, `axe ${lang} ${r}: no wcag2a/wcag2aa violations`, !res.violations.length, by.join("; "));
      }
    }
    info(ID, `axe totals by rule (nodes, EN+AR): ${Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}=${v}`).join(", ") || "none"}`);

    step("OC-106 · names, labels, focus, skip link, dialogs");
    await fresh(page, "en");
    for (const r of ["#/", "#/explore", "#/library", "#/market/casting", "#/item/ITM-1001", "#/brief", "#/ops/sourcing", "#/ops/inventory", "#/portal"]) {
      await go(page, r, 300);
      const res = await page.evaluate(() => {
        const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== "hidden" && el.checkVisibility(); };
        const desc = (el) => el.outerHTML.replace(/\s+/g, " ").slice(0, 70);
        const named = (el) => (el.getAttribute("aria-label") || "").trim() || (el.getAttribute("aria-labelledby") && document.getElementById(el.getAttribute("aria-labelledby"))?.innerText.trim()) || el.innerText.trim() || el.getAttribute("title") || [...el.querySelectorAll("img[alt]")].map((i) => i.alt).join("").trim() || (el.querySelector("svg title")?.textContent || "").trim();
        const noName = [...document.querySelectorAll("button, a[href], [role=button]")].filter((el) => vis(el) && !named(el)).map(desc);
        const noLabel = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea")].filter((el) => vis(el) || el.type === "checkbox" || el.type === "radio").filter((el) => !(el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.closest("label") || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.getAttribute("title"))).map(desc);
        return { noName, noLabel };
      });
      check(ID, `names ${r}: every visible button/link has an accessible name`, !res.noName.length, short(res.noName, 3));
      check(ID, `labels ${r}: every form field has a label (placeholder alone does not count)`, !res.noLabel.length, short(res.noLabel, 3));
    }
    // focus visible
    for (const r of ["#/explore", "#/library", "#/market/cameras", "#/ops/sourcing"]) {
      await go(page, r, 300);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      const noRing = [];
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press("Tab");
        const f = await page.evaluate(() => {
          const el = document.activeElement; if (!el || el === document.body) return null;
          const ring = (e) => { const cs = getComputedStyle(e); return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none"); };
          let ok = ring(el); let p = el.parentElement;
          for (let k = 0; !ok && p && k < 3; k++, p = p.parentElement) ok = p.matches(":focus-within") && ring(p);
          return ok ? null : el.outerHTML.replace(/\s+/g, " ").slice(0, 60);
        });
        if (f && !noRing.includes(f)) noRing.push(f);
      }
      check(ID, `focus ${r}: the first 30 Tab stops all show a visible focus indicator`, !noRing.length, short(noRing, 3));
    }
    // skip link
    await page.goto(`${BASE}/#/explore`, { waitUntil: "domcontentloaded" }); await page.reload({ waitUntil: "domcontentloaded" }); await settle(page);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press("Tab");
    const sk = await page.evaluate(() => ({ cls: document.activeElement.className, top: document.activeElement.getBoundingClientRect().top }));
    check(ID, "skip link: first Tab focuses a visible 'Skip to content' link", sk.cls === "skip" && sk.top >= 0, JSON.stringify(sk));
    await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({ hash: location.hash, active: document.activeElement.id, notFound: /doesn't exist/.test(document.querySelector("#view").innerText) }));
    check(ID, "skip link: Enter moves focus to the main content and keeps the current page", after.active === "view" && after.hash === "#/explore" && !after.notFound, JSON.stringify(after));
    // library dialog by keyboard
    await go(page, "#/library");
    await page.focus(".lib-card >> nth=0"); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
    const dlg = await page.evaluate(() => ({ open: !!document.querySelector("#libModal [role=dialog]"), inside: !!document.activeElement.closest("#libModal") }));
    check(ID, "dialog library: opens from the keyboard and moves focus inside", dlg.open && dlg.inside, JSON.stringify(dlg));
    let escaped = 0;
    for (let i = 0; i < 12; i++) { await page.keyboard.press("Tab"); if (!(await page.evaluate(() => !!document.activeElement.closest("#libModal")))) escaped++; }
    check(ID, "dialog library: Tab stays inside the modal dialog", escaped === 0, `focus left the dialog on ${escaped} of 12 Tab presses`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    const back = await page.evaluate(() => ({ closed: !document.querySelector("#libModal"), on: document.activeElement.classList.contains("lib-card") ? document.activeElement.dataset.rn : document.activeElement.tagName }));
    check(ID, "dialog library: Escape closes it and focus returns to the card that opened it", back.closed && back.on === (await page.getAttribute(".lib-card >> nth=0", "data-rn")), JSON.stringify(back));
    // photo lightbox
    await go(page, "#/location/LOC-0142");
    await page.focus(".gallery button >> nth=0"); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
    const lb1 = await page.evaluate(() => ({ open: !document.querySelector("#lb").hidden, inside: !!document.activeElement.closest("#lb") }));
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    const lb2 = await page.evaluate(() => ({ closed: document.querySelector("#lb").hidden, back: document.activeElement.matches(".gallery button") }));
    check(ID, "dialog photos: opens by keyboard, focus inside, Escape closes and returns focus", lb1.open && lb1.inside && lb2.closed && lb2.back, JSON.stringify({ ...lb1, ...lb2 }));
    // sourcing add-location modal
    await go(page, "#/ops/sourcing");
    await page.focus("#srcAdd"); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
    const sm1 = await page.evaluate(() => ({ open: !!document.querySelector(".modal [role=dialog]"), inside: !!document.activeElement.closest(".modal"), named: !!(document.querySelector(".modal [role=dialog]")?.getAttribute("aria-labelledby") || document.querySelector(".modal [role=dialog]")?.getAttribute("aria-label")) }));
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    const sm2 = await page.evaluate(() => ({ closed: !document.querySelector(".modal [role=dialog]"), back: document.activeElement.id }));
    check(ID, "dialog ops add-location: opens by keyboard with focus inside, has a name, Escape closes and returns focus", sm1.open && sm1.inside && sm1.named && sm2.closed && sm2.back === "srcAdd", JSON.stringify({ ...sm1, ...sm2 }));
  }
}

/* ===================================================================== wrap-up */
step("crash / console / bad text");
check("OC-106", `no "NaN", "undefined", "null", "Invalid Date" or "[object Object]" in rendered text (${badSeen.size ? "" : "all visited routes"})`, !badSeen.size, short([...badSeen].map(([r, s]) => `${r}: …${s}…`), 6));
check("OC-105", "no page crashes or console errors (CDN failures ignored)", !consoleProblems.length, short([...new Set(consoleProblems)], 5));
await browser.close();
console.log(`\n${fails ? `✗ ${fails} check(s) failed` : "✓ all checks passed"}`);
process.exit(fails ? 1 : 0);
