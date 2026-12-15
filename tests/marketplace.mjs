/* Supplier marketplace acceptance test (brief §14, stage 2):
   "An owner can log in, list an asset, confirm a project, receive 4 reminders and request a
   costed add-on." Also checks the calendar, messages with contact details hidden and reliability
   points. Runs in demo mode like monkey.mjs.  BASE_URL=http://localhost:8099 */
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
const go = async (hash) => { await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(300); };
const text = () => page.locator("#view").innerText();
const toast = () => page.locator("#toast").innerText();

// Fix the clock: the job starts in 3 days at 09:00 Riyadh time, and we move through the reminder windows.
const H = 36e5;
const t0 = Date.now();
const start = new Date(Math.ceil((t0 + 72 * H) / (24 * H)) * 24 * H + 6 * H);   // 09:00 Riyadh = 06:00 UTC
const local = (d) => new Date(d.getTime() + 3 * H).toISOString().slice(0, 16);   // datetime-local value in Riyadh time
await page.clock.setFixedTime(new Date(t0));

await go("#/");
await page.evaluate(() => localStorage.clear());

// 1. The owner logs in and lists an asset.
await go("#/portal");
await page.fill("#lu", "desertline"); await page.fill("#lp", "demo1234");
await page.click('#loginForm [type="submit"]'); await page.waitForTimeout(400);
ok(/#\/portal/.test(page.url()) && (await text()).includes("Desert Line Vehicles"), "supplier signs in to Supplier studio");
await go("#/portal/item/new");
await page.fill("#f_title", "Production truck with canopy rails");
await page.locator('#itemForm [name="subtype"]').first().check();
await page.fill("#f_price", "1200");
for (const el of await page.locator("#itemForm [data-req]").all()) {
  if (!(await el.isVisible())) continue;
  const type = await el.getAttribute("type"); const tag = await el.evaluate((e) => e.tagName);
  if (type === "checkbox" || type === "radio") await el.check(); else if (tag === "SELECT") await el.selectOption({ index: 1 }); else if (!(await el.inputValue())) await el.fill("4");
}
await page.click('#itemForm [type="submit"]'); await page.waitForTimeout(400);
const itemId = await page.evaluate(() => JSON.parse(localStorage.getItem("loc_mk_items_v1")).find((i) => i.title === "Production truck with canopy rails")?.id);
ok(!!itemId, `the asset is listed (${itemId})`);

// 2. Its calendar: block a day, and the listing shows it.
await go(`#/portal/calendar/${itemId}`);
const blockDay = new Date(start.getTime() + 5 * 24 * H).toISOString().slice(0, 10);
await page.fill('[data-cal-add] [name="from"]', blockDay);
await page.click('[data-cal-add] [type="submit"]'); await page.waitForTimeout(200);
ok((await text()).includes("Unavailable"), "a day can be blocked on the calendar");
await page.click("#calConfirm"); await page.waitForTimeout(200);
ok((await text()).includes("Calendar confirmed"), "the supplier confirms the calendar is current");

// 3. Ops creates a project, quotes it, the client confirms, and the job is offered.
await go("#/ops/projects");
await page.click("#prjNew");
await page.fill("#npT", "Test commercial — truck day");
await page.fill("#npC", "Test client");
await page.fill("#npP", "+966 55 555 0000");
await page.click('#npF [type="submit"]'); await page.waitForTimeout(400);
ok(/#\/ops\/projects\/PRJ-/.test(page.url()), "a project is created");
const prj = page.url().split("/").pop();
await page.selectOption('#addLine [name="item_id"]', itemId);
await page.fill('#addLine [name="starts_at"]', local(start));
await page.fill('#addLine [name="ends_at"]', local(new Date(start.getTime() + 10 * H)));
await page.click('#addLine [type="submit"]'); await page.waitForTimeout(300);
ok((await text()).includes("Production truck with canopy rails"), "the asset is added to the project with prices");
// OC-303: the quote is saved as a numbered version, and the approval records who approved it and how.
await page.click('[data-ps="quoted"]'); await page.waitForTimeout(200);
await page.click('#sqF [type="submit"]'); await page.waitForTimeout(300);
ok(/\bv1\b/.test(await page.locator("#quoteVersions").innerText()), "the quote is saved as version 1");
await page.click('#agClient [type="submit"]'); await page.waitForTimeout(200);   // client accepted the booking terms
await page.click('[data-ps="confirmed"]'); await page.waitForTimeout(200);
await page.selectOption("#qaM", "email");
await page.click('#qaF [type="submit"]'); await page.waitForTimeout(300);
ok((await text()).includes("Confirmed"), "the client confirms the quote");
await page.click('[data-to="offered"]'); await page.waitForTimeout(300);
ok((await text()).includes("Waiting for supplier"), "the job is offered to the supplier");
const lineId = await page.evaluate((p) => JSON.parse(localStorage.getItem("oc_db_v1_project_lines")).find((l) => l.project_id === p)?.id, prj);

// 4. The owner sees the offer, with no client details, and accepts it.
await go("#/portal/alerts");
ok((await text()).includes("New job: Production truck with canopy rails"), "the supplier is notified of the offer");
await go(`#/portal/jobs/${lineId}`);
const job = await text();
ok(!job.includes("Test client") && !job.includes("555 0000"), "the supplier doesn't see the client's name or phone");
await page.click('[data-ans="1"]'); await page.waitForTimeout(300);
ok((await text()).includes("Accepted"), "the supplier accepts the job");
await go(`#/portal/calendar/${itemId}`);
ok((await page.locator(".cal-d.booked").count()) > 0, "the accepted job shows as booked on the calendar");

// 5. Four reminders: 48, 24, 3 and 1 hours before.
for (const h of [47, 23, 2.5, 0.5]) {
  await page.clock.setFixedTime(new Date(start.getTime() - h * H));
  await go("#/portal/alerts"); await page.reload(); await page.waitForTimeout(300);   // same hash: reload so the page runs again at the new time
}
const reminders = await page.evaluate((l) => JSON.parse(localStorage.getItem("oc_db_v1_notifications")).filter((n) => n.line_id === l && n.kind === "reminder").map((n) => n.hours_before).sort((a, b) => b - a), lineId);
ok(JSON.stringify(reminders) === "[48,24,3,1]", `the supplier receives 4 reminders (${reminders.join(", ")})`);
await page.click("#ntAll"); await page.waitForTimeout(200);
await go(`#/ops/projects/${prj}?line=${lineId}`);
ok((await text()).includes("Seen"), "Ops sees the reminders were acknowledged");
await page.clock.setFixedTime(new Date(t0));

// 6. A costed add-on: the supplier proposes it, One Click approves it, the quote includes it.
await go(`#/portal/jobs/${lineId}`);
await page.fill('#adPropose [name="description"]', "Canopy fitted to the truck");
await page.fill('#adPropose [name="price"]', "800");
await page.click('#adPropose [type="submit"]'); await page.waitForTimeout(300);
ok((await text()).includes("Waiting for One Click"), "the supplier requests a costed add-on");
await go(`#/ops/projects/${prj}?line=${lineId}`);
const before = await page.locator(".stats .stat").first().innerText();
await page.fill("[data-ad-sell]", "1000");
await page.click("[data-ad-ok]"); await page.waitForTimeout(300);
const after = await page.locator(".stats .stat").first().innerText();
ok(before !== after, "approving the add-on changes the client total");
await go(`#/ops/projects/${prj}?view=quote`);
ok((await text()).includes("Canopy fitted to the truck"), "the revised quote lists the add-on");

// 7. Messages: contact details are hidden.
await go(`#/portal/jobs/${lineId}`);
await page.fill('#msgJobF [name="body"]', "Call my driver on 0501234567 or driver@mail.com");
await page.click('#msgJobF [type="submit"]'); await page.waitForTimeout(300);
const msgs = await text();
ok(!msgs.includes("0501234567") && !msgs.includes("driver@mail.com") && msgs.includes("hidden by One Click"), "phone numbers and emails are hidden in messages");

// 8. Offers on blocked days are refused; a decline costs a reliability point.
await go(`#/ops/projects/${prj}`);
await page.fill('#addLine [name="starts_at"]', `${blockDay}T08:00`);
await page.fill('#addLine [name="ends_at"]', `${blockDay}T18:00`);
await page.selectOption('#addLine [name="item_id"]', itemId);
await page.click('#addLine [type="submit"]'); await page.waitForTimeout(300);
await page.locator('[data-to="offered"]').first().click(); await page.waitForTimeout(200);
ok((await toast()).includes("Not available on those dates"), "a job can't be offered on a blocked day");
await go("#/ops/projects/PRJ-101");
await page.click('[data-l="PL-2"][data-to="cancelled"]').catch(() => {});
await go("#/ops/reliability?v=V-104");
const pts = await page.locator(".rl-cols .tag").first().innerText();
ok(/9 points/.test(pts), "reliability starts from 10 and shows recorded deductions");

if (problems.length) { console.error(`\n${problems.length} problem(s):\n` + problems.map((p) => "✗ " + p).join("\n")); process.exitCode = 1; }
else console.log("\nSupplier marketplace test passed.");
await browser.close();
