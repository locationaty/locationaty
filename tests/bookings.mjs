/* Section 03 booking request checks (OC-302), demo mode like monkey.mjs.  BASE_URL=http://localhost:8099
   A request with a past date is refused on the page, and pressing "Request booking" twice makes one request.
   The database enforces the same rules in live mode: see tests/db/test_section03.sql. */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:8099";
const IGNORE = [/fonts\.g/i, /favicon/i, /ERR_BLOCKED_BY_CLIENT/i, /ERR_TUNNEL_CONNECTION_FAILED/i, /ERR_NAME_NOT_RESOLVED/i, /net::ERR_FAILED/i];
const problems = [];
const fail = (msg) => problems.push(msg);
const ok = (cond, msg) => { if (!cond) fail(msg); else console.log(`· ${msg}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort());
const page = await ctx.newPage();
page.on("pageerror", (e) => fail(`crash: ${e.message} (${page.url()})`));
page.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((r) => r.test(m.text()))) fail(`console: ${m.text()} (${page.url()})`); });
const reqCount = () => page.evaluate(() => (JSON.parse(localStorage.getItem("loc_mk_requests_v1") || "null") || []).filter((r) => r.name === "Test producer").length);

await page.goto(`${BASE}/#/market/cameras`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(300);
await page.locator("a.mk-card[href]").first().click(); await page.waitForTimeout(300);
ok(await page.locator("#reqForm").count() === 1, "an item page shows the request form");

// A start date in the past is refused before anything is saved.
await page.evaluate(() => { const i = document.querySelector('#reqForm [name="from"]'); i.removeAttribute("min"); i.value = "2020-01-01"; });
await page.fill('#reqForm [name="name"]', "Test producer");
await page.fill('#reqForm [name="contact"]', "+966 55 555 0000");
await page.click('#reqForm [type="submit"]'); await page.waitForTimeout(200);
ok(await reqCount() === 0 && await page.locator("#reqForm").count() === 1, "a past start date is refused");

// Two quick presses make one request with one reference.
const today = await page.evaluate(() => document.querySelector('#reqForm [name="from"]').getAttribute("min") || new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10)); // Riyadh day, as on the site
await page.evaluate((d) => { document.querySelector('#reqForm [name="from"]').value = d; }, today);
await page.evaluate(() => { const b = document.querySelector('#reqForm [type="submit"]'); b.click(); b.click(); });
await page.waitForTimeout(400);
ok(await reqCount() === 1, "two presses save one request");
ok(/Reference/.test(await page.locator("#reqPanel").innerText()), "the visitor gets a reference number");

await browser.close();
if (problems.length) { console.error(`\n${problems.length} problem(s):\n- ${problems.join("\n- ")}`); process.exit(1); }
console.log("\nBooking request checks passed.");
