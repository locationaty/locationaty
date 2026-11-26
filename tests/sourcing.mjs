/* Location inventory acceptance test (brief §14, stage 1):
   "I can find a Riyadh location, see its photos/pin/decision-maker, contact it, price it,
   approve it and publish it." Runs in demo mode like monkey.mjs.  BASE_URL=http://localhost:8099 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:8099";
const IGNORE = [/fonts\.g/i, /favicon/i, /ERR_BLOCKED_BY_CLIENT/i, /ERR_TUNNEL_CONNECTION_FAILED/i, /ERR_NAME_NOT_RESOLVED/i, /net::ERR_FAILED/i];
const problems = [];
const fail = (msg) => problems.push(msg);
const ok = (cond, msg) => { if (!cond) fail(msg); else console.log(`· ${msg}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
// Only our own files: fonts and CDN scripts aren't needed in demo mode and keep the test offline.
await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort());
const page = await ctx.newPage();
page.on("pageerror", (e) => fail(`crash: ${e.message} (${page.url()})`));
page.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((r) => r.test(m.text()))) fail(`console: ${m.text()} (${page.url()})`); });
ctx.on("page", (p) => { if (p !== page) p.close().catch(() => {}); }); // "Send via WhatsApp" opens a tab
const go = async (hash) => { await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(300); };
const text = () => page.locator("#view").innerText();

await go("#/");
await page.evaluate(() => localStorage.clear());

// 1. The list shows the demo locations and their flags.
await go("#/ops/sourcing");
ok((await text()).includes("Al Rawdah Courtyard Café"), "sourcing list shows locations");
await go("#/ops/sourcing?flag=dup");
ok((await text()).includes("Baqala Al Malaz"), "possible duplicates are flagged");

// 2. An unready location can't be published.
await go("#/ops/sourcing/LOC-5003");
await page.selectOption("#recStage", "published");
await page.waitForTimeout(200);
ok((await page.locator("#toast").innerText()).includes("Can't move to Published"), "publishing an unready location is blocked");

// 3. Add a new Riyadh location by hand.
await go("#/ops/sourcing");
await page.click("#srcAdd");
await page.fill("#aN", "Test Rooftop Olaya");
await page.selectOption("#aC", "rooftop");
await page.fill("#aD", "Al Olaya");
await page.fill("#aP", "https://www.google.com/maps/@24.69501,46.68502,17z");
await page.fill("#aCN", "Test Owner");
await page.fill("#aCP", "+966 50 111 2222");
await page.click("#addF button[type=submit]");
await page.waitForTimeout(300);
const id = (page.url().match(/LOC-\d+/) || [])[0];
ok(!!id, `location created (${id})`);

// 4. Decision-maker with verified authority.
await page.check("input[data-dm]");
await page.waitForTimeout(150);
await page.selectOption('select[data-k="authority"]', "verified");
await page.waitForTimeout(150);

// 5. Contact the owner with an approved template, send it, record the reply.
await page.selectOption('[data-form="compose"] select[name="template_id"]', "TPL-1");
ok((await page.inputValue('[data-form="compose"] textarea')).includes("Test Owner"), "template fills in the owner's name");
await page.click('[data-form="compose"] button[type=submit]');
await page.waitForTimeout(200);
await page.click("a[data-sent]");
await page.waitForTimeout(300);
ok((await text()).includes("Contacted"), "sending moves the location to Contacted");
await page.fill('[data-form="reply"] input', "نعم موافق");
await page.click('[data-form="reply"] button');
await page.waitForTimeout(200);
ok((await text()).includes("نعم موافق"), "reply saved in the history");

// 6. An edited message needs approval (shown in Ops → Outreach).
await page.selectOption('[data-form="compose"] select[name="template_id"]', "");
await page.fill('[data-form="compose"] textarea', "Custom note for the owner");
await page.click('[data-form="compose"] button[type=submit]');
await page.waitForTimeout(200);

// 7. Price it, clear it, verify it.
await page.fill("#r-owner_ask", "5000"); await page.fill("#r-cost_limit", "4500");
await page.fill("#r-supplier_cost", "4000"); await page.fill("#r-sell_price", "6000");
await page.click('[data-form="price"] button[type=submit]');
await page.waitForTimeout(200);
ok((await text()).includes("33%"), "margin is worked out");
await page.selectOption("#r-consent", "granted");
await page.fill("#r-contract_signed_on", "2026-11-03");
await page.fill("#r-last_verified_on", "2026-11-03");
await page.click('[data-form="details"] button[type=submit]');
await page.waitForTimeout(200);
await page.check('[data-form="pin"] input[name="pin_verified"]');
await page.click('[data-form="pin"] button[type=submit]');
await page.waitForTimeout(200);

// 8. Photos: three approved.
for (const p of ["photo-1652047567284-66229598070d", "photo-1517574394752-94986fc2c084", "photo-1600489000022-c2086d79f9d4"]) {
  await page.fill('[data-form="photo"] input[name="url"]', `${BASE}/img/${p}.jpg`);
  await page.selectOption('[data-form="photo"] select[name="origin"]', "one_click");
  await page.click('[data-form="photo"] button[type=submit]');
  await page.waitForTimeout(200);
}
for (const c of await page.locator("input[data-appr]").all()) { await c.check(); await page.waitForTimeout(150); }

// 9. Publish.
await page.selectOption("#recStage", "published");
await page.waitForTimeout(300);
ok((await page.locator("#toast").innerText()).includes("Moved to Published"), "ready location publishes");

// 10. It is on the website, without private details.
await go(`#/location/${id}`);
const pub = await text();
ok(pub.includes("Test Rooftop Olaya") && pub.includes("6,000"), "published location has a public page with the sell price");
ok(!pub.includes("Test Owner") && !pub.includes("4,000"), "owner contact and cost stay private");
await go("#/explore");
ok((await text()).includes("Test Rooftop Olaya"), "published location appears in Explore");

// 11. Approval queue.
await go("#/ops/outreach");
ok((await text()).includes("Custom note for the owner"), "edited message waits for approval");
await page.click("button[data-ok]");
await page.waitForTimeout(200);
ok((await page.locator("#oc-ready").innerText()).includes("Custom note"), "approved message is ready to send");

// 12. Import venues.csv: new rows import, repeated rows are skipped.
const csv = "﻿place_id,name,category,zone,primary_type,types,address,lat,lng,rating,reviews,phone,phone_intl,website,maps_url,status,photo_count,photo_files,found_by_query\n" +
  'ChIJtest1,"Desert Camp, Thumamah",Farm,North,farm,farm,"Thumamah Rd",25.05,46.80,4.5,10,050,+966500000000,,https://maps.google.com/?cid=9,OPERATIONAL,0,,farm\n' +
  "ChIJdemoMalazBaqala,Corner baqala,Grocery,Central,grocery_store,grocery_store,Malaz,24.6648,46.7319,4,3,,,,,OPERATIONAL,0,,grocery\n";
await go("#/ops/sourcing");
await page.click("#srcImport");
await page.setInputFiles("#impFile", { name: "venues.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
await page.waitForTimeout(300);
ok((await page.locator(".modal:not([hidden])").innerText()).includes("Already imported"), "already-imported place is recognised");
await page.click("#impGo");
await page.waitForTimeout(300);
ok((await text()).includes("Desert Camp, Thumamah"), "new place imported");

// 13. A switched-off source blocks imports.
await go("#/ops/sourcing/sources");
await page.locator('input[data-src="SRC-google-places"][data-k="enabled"]').uncheck();
await page.waitForTimeout(200);
await go("#/ops/sourcing");
await page.click("#srcImport");
ok((await page.locator(".modal:not([hidden])").innerText()).includes("switched off"), "disabled source can't be imported from");

// 14. Arabic: the new pages render right-to-left without errors.
await page.evaluate(() => localStorage.setItem("loc_lang", '"ar"'));
for (const r of ["#/ops/sourcing", `#/ops/sourcing/${id}`, "#/ops/outreach", "#/ops/outreach/templates", "#/photo-guide", `#/location/${id}`]) {
  await page.goto(`${BASE}/${r}`, { waitUntil: "domcontentloaded" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.documentElement.dir === "rtl" && /[؀-ۿ]{3}/.test(document.querySelector("#view").innerText)), `Arabic renders on ${r}`);
}

await browser.close();
if (problems.length) { console.log(`✗ ${problems.length} problem(s):\n  ` + problems.join("\n  ")); process.exit(1); }
console.log("✓ location inventory flow works end to end");
