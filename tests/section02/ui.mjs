/* Section 02 (locations & sourcing) checks in the browser, demo mode. Covers the front-end side of
   OC-202 (supermarket and natural-landscape listings and filters), OC-203 (switched-off sources),
   OC-206 (price history), OC-207 (a published location that stops being ready leaves the website)
   and OC-208 (owner confirmation and double-booking). Nothing is sent: every request that isn't
   to the local copy is aborted.   BASE_URL=http://localhost:8102 node section02/ui.mjs */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:8102";
const IGNORE = [/fonts\.g/i, /favicon/i, /ERR_BLOCKED_BY_CLIENT/i, /ERR_TUNNEL_CONNECTION_FAILED/i, /ERR_NAME_NOT_RESOLVED/i, /net::ERR_FAILED/i];
const problems = [];
const ok = (cond, msg) => { if (!cond) problems.push(msg); console.log(`${cond ? "PASS" : "FAIL"} · ${msg}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort());
const page = await ctx.newPage();
page.on("pageerror", (e) => problems.push(`crash: ${e.message} (${page.url()})`));
page.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((r) => r.test(m.text()))) problems.push(`console: ${m.text()} (${page.url()})`); });
ctx.on("page", (p) => { if (p !== page) p.close().catch(() => {}); });
const go = async (hash) => { await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(300); };
const text = () => page.locator("#view").innerText();
const toast = () => page.locator("#toast").innerText();

await go("#/");
await page.evaluate(() => localStorage.clear());
await go("#/ops/sourcing");

// Add a location by hand and return its id.
async function add(name, cat) {
  await go("#/ops/sourcing");
  await page.click("#srcAdd");
  await page.fill("#aN", name);
  await page.selectOption("#aC", cat);
  await page.fill("#aP", "24.71234, 46.67567");
  await page.fill("#aCN", "Owner " + name);
  await page.click("#addF button[type=submit]");
  await page.waitForTimeout(300);
  return (page.url().match(/LOC-\d+/) || [])[0];
}
// Fill in everything a location needs to be ready to book (the same facts the UI forms set).
async function makeReady(id) {
  await page.evaluate((id) => {
    const lc = DB.all("location_contacts", (c) => c.location_id === id)[0];
    DB.update("location_contacts", lc.id, { decision_maker: true, authority: "verified" });
    DB.update("locations", id, { pin_verified: true, consent: "granted", contract_signed_on: "2026-12-01", last_verified_on: "2026-12-02", supplier_cost: 3000, sell_price: 4500 });
    for (let i = 0; i < 3; i++) DB.insert("location_photos", { location_id: id, url: `img/photo-1652047567284-66229598070d.jpg`, origin: "one_click", approved: true, sort: i, caption: null, created_at: new Date().toISOString() });
  }, id);
}
async function publish(id) {
  await go(`#/ops/sourcing/${id}`);
  await page.selectOption("#recStage", "published");
  await page.waitForTimeout(300);
  return toast();
}

// ---------- OC-202: supermarket and natural landscape ----------
const sm = await add("Test Hyper Al Narjis", "supermarket");
const nl = await add("Test Wadi Trail", "landscape");
ok(sm && nl, `supermarket and natural landscape locations created (${sm}, ${nl})`);
await makeReady(sm); await makeReady(nl);
ok((await publish(sm)).includes("Moved to Published"), "OC-202 supermarket publishes once ready");
ok((await publish(nl)).includes("Moved to Published"), "OC-202 natural landscape publishes once ready");
await go("#/ops/sourcing?cat=supermarket");
ok((await text()).includes("Test Hyper Al Narjis") && !(await text()).includes("Test Wadi Trail"), "OC-202 Ops list filters by Supermarket");
await go("#/explore?type=" + encodeURIComponent("Supermarket"));
let ex = await text();
ok(ex.includes("Test Hyper Al Narjis") && !ex.includes("Test Wadi Trail"), "OC-202 website Explore filters by Supermarket");
await go("#/explore?type=" + encodeURIComponent("Natural landscape"));
ex = await text();
ok(ex.includes("Test Wadi Trail") && !ex.includes("Test Hyper Al Narjis"), "OC-202 website Explore filters by Natural landscape");

// ---------- OC-207: published but no longer ready ----------
await go(`#/ops/sourcing/${sm}`);
await page.locator("input[data-appr]").first().uncheck();
await page.waitForTimeout(200);
await go("#/ops/sourcing");
ok((await text()).includes("Published, not ready"), "OC-207 Ops list flags a published location that is no longer ready");
await go("#/explore?type=Supermarket");
ok(!(await text()).includes("Test Hyper Al Narjis"), "OC-207 it drops off the website until it is ready again");
await go(`#/ops/sourcing/${sm}`);
await page.locator("input[data-appr]").first().check();
await page.waitForTimeout(200);
await go("#/explore?type=Supermarket");
ok((await text()).includes("Test Hyper Al Narjis"), "OC-207 re-approving the photo brings it back");

// ---------- OC-206: price history ----------
await go(`#/ops/sourcing/${nl}`);
await page.fill("#r-owner_ask", "5000");
await page.fill("#r-supplier_cost", "3200");
await page.click('[data-form="price"] button[type=submit]');
await page.waitForTimeout(200);
const hist = await page.evaluate((id) => DB.all("location_events", (e) => e.location_id === id && e.kind === "price").map((e) => e.detail), nl);
ok(hist.length === 1 && hist[0].includes("Owner ask") && hist[0].includes("Agreed cost"), `OC-206 one price-history entry per save (${hist.join(" | ")})`);

// ---------- OC-203: switched-off source ----------
await go("#/ops/sourcing/sources");
await page.locator('input[data-src="SRC-manual"][data-k="enabled"]').uncheck();
await page.waitForTimeout(200);
await go(`#/ops/sourcing/${nl}`);
const opts = await page.locator('[data-form="source"] select[name="source_id"] option').allInnerTexts();
const manualName = await page.evaluate(() => DB.get("sources", "SRC-manual").name);
ok(!opts.includes(manualName), "OC-203 a switched-off source isn't offered for new provenance");
const threw = await page.evaluate(() => { try { SOURCING.createLocation({ name: "Blocked", category_code: "cafe", source_id: "SRC-manual" }); return ""; } catch (e) { return e.message; } });
ok(/switched off/.test(threw), "OC-203 nothing can be created from a switched-off source");
await go("#/ops/sourcing/sources");
await page.locator('input[data-src="SRC-manual"][data-k="enabled"]').check();
await page.waitForTimeout(200);

// ---------- OC-208: owner confirmation and double-booking ----------
await page.evaluate(() => {
  const pl = DB.get("project_lines", "PL-3");
  DB.insert("projects", { id: "PRJ-T8", title: "Section 02 test shoot", client_name: "Test Client", client_company: null, client_contact: null, request_ref: null, status: "confirmed", owner: "ST-noura", notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  const base = { project_id: "PRJ-T8", item_id: null, vendor_id: null, description: null, qty: 1, address: null, map_url: null, instructions: null, supplier_cost: 3000, sell_price: 4500, status: "draft", offered_at: null, responded_at: null, decline_reason: null, created_at: new Date().toISOString() };
  DB.insert("project_lines", { ...base, id: "PL-T1", location_id: "LOC-5002", starts_at: "2027-03-01T05:00:00.000Z", ends_at: "2027-03-01T15:00:00.000Z" });
  DB.insert("project_lines", { ...base, id: "PL-T2", location_id: "LOC-5001", starts_at: pl.starts_at, ends_at: pl.ends_at });   // same time as PL-3, already confirmed
});
await go("#/ops/projects/PRJ-T8");
await page.click('button[data-to="accepted"][data-l="PL-T1"]');
await page.waitForTimeout(200);
ok(await page.locator("#ownF").isVisible(), "OC-208 'Owner confirmed' asks how the owner confirmed");
await page.click("#ownF button[type=submit]");
await page.waitForTimeout(150);
ok(await page.evaluate(() => DB.get("project_lines", "PL-T1").status === "draft"), "OC-208 an empty confirmation isn't accepted");
await page.fill("#ownC", "Abu Fahad on WhatsApp, 15 Dec 10:40");
await page.click("#ownF button[type=submit]");
await page.waitForTimeout(250);
const pt1 = await page.evaluate(() => DB.get("project_lines", "PL-T1"));
ok(pt1.status === "accepted" && pt1.owner_confirmation.includes("Abu Fahad") && !!pt1.owner_confirmed_by, "OC-208 the confirmation, and who recorded it, is saved");
ok((await text()).includes("Owner: Abu Fahad on WhatsApp"), "OC-208 the confirmation shows on the project");
await page.click('button[data-to="accepted"][data-l="PL-T2"]');
await page.waitForTimeout(250);
ok((await toast()).includes("already booked"), "OC-208 a location already booked for those dates can't be confirmed again");
await page.click('button[data-to="cancelled"][data-l="PL-T1"]');
await page.waitForTimeout(200);
ok(await page.evaluate(() => DB.get("project_lines", "PL-T1").status === "cancelled"), "OC-208 a booking can be cancelled");

await browser.close();
if (problems.length) { console.log(`✗ ${problems.length} problem(s):\n  ` + problems.join("\n  ")); process.exit(1); }
console.log("✓ section 02 browser checks pass");
