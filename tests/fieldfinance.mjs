/* Field execution and finance acceptance test (brief §14, stage 3):
   "A project shows arrival proof, before/after photos, any damage, payment status and supplier
   settlement." Walks the demo warehouse shoot (PRJ-103): a supplier checks in with a photo, the
   location manager files the after report (a worse area becomes a damage report), Ops resolves
   it, accepts the handover and pays the owner; the client is invoiced and pays; the closeout shows
   all of it. Runs in demo mode like monkey.mjs.  BASE_URL=http://localhost:8099 */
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
const go = async (hash) => { await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(350); };
const text = () => page.locator("#view").innerText();
const toast = () => page.locator("#toast").innerText().catch(() => "");
// A small JPEG for every photo the test takes.
const PHOTO = { name: "photo.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC", "base64") };

const t0 = Date.now();
await page.clock.setFixedTime(new Date(t0));
await go("#/");
await page.evaluate(() => localStorage.clear());

// 1. The field board shows who arrived, who is late and who is absent.
await go("#/ops/field");
const board = await text();
ok(/Arrived on time/.test(board) && /Arrived late/.test(board) && /Absent/.test(board), "field board shows on time, late and absent");
ok((await page.locator(".fd-alert, [data-handled]").count()) > 0, "late and absent jobs raise alerts");

// 2. A supplier checks in for their job with an arrival photo.
const vendor = await page.evaluate(() => PROJECTS.lineVendor(DB.get("project_lines", "PL-35")));
await page.evaluate((v) => localStorage.setItem("loc_mk_session", JSON.stringify(v)), vendor);
await go("#/portal/jobs/PL-35");
await page.setInputFiles("#ciForm [name=photo]", PHOTO);
await page.click("#ciForm [type=submit]"); await page.waitForTimeout(600);
ok(/Checked in/.test(await text()), "supplier checks in with an arrival photo");
await page.evaluate(() => localStorage.removeItem("loc_mk_session"));
await go("#/ops/projects/PRJ-103?line=PL-35");
ok((await page.locator("#ciOps .ci-proof img").count()) === 1, "Ops sees the arrival photo on the job");

// Keep today's rows, then move the clock past the end of the shoot.
await page.selectOption("#insMgr", "ST-abdullah").catch(() => {});
await go("#/ops/projects/PRJ-103?line=PL-36");
await page.selectOption("#insMgr", "ST-abdullah");
await page.clock.setFixedTime(new Date(t0 + 12 * 36e5));
await page.reload(); await page.waitForTimeout(400);

// 3. The location manager photographs every area at wrap; one is worse than before.
await go("#/crew/site/PL-36?p=after");
const areas = await page.locator("form.ins-add").count();
for (let i = 0; i < areas; i++) {
  const f = page.locator("form.ins-add").nth(i);
  await f.locator("[name=media]").setInputFiles(PHOTO);
  if (i === 0) { await f.locator("[name=condition]").selectOption("damaged"); await f.locator("[name=note]").fill("Gate frame bent"); }
  await f.locator("[type=submit]").click(); await page.waitForTimeout(350);
}
await page.click("#insSubmit [type=submit]"); await page.waitForTimeout(400);
ok(/1 damage report/.test(await toast()), "after report flags the worse area as a damage report");

// 4. Ops marks the jobs done and the payout is held for the handover and the damage.
await go("#/ops/projects/PRJ-103");
for (const id of ["PL-31", "PL-32", "PL-34", "PL-35", "PL-36"]) { const b = page.locator(`[data-l="${id}"][data-to="completed"]`); if (await b.count()) { await b.click(); await page.waitForTimeout(200); } }
await go("#/ops/projects/PRJ-103?line=PL-36");
ok(/Held until handover is accepted/.test(await page.locator("#poOps").innerText()), "location payout waits for the handover");
await page.click("#poAccept"); await page.click("#poAccept"); await page.waitForTimeout(300);
ok(/Held: open damage or dispute/.test(await page.locator("#poOps").innerText()), "…and then for the open damage report");
const dmg = page.locator("form.dmg").first();
await dmg.locator("[name=status]").selectOption("resolved");
await dmg.locator("[name=resolution]").fill("Client paid SAR 800 for the repair");
await dmg.locator("[type=submit]").click(); await page.waitForTimeout(300);
ok(/Ready to pay/.test(await page.locator("#poOps").innerText()), "resolved damage releases the payout");

// 5. Ops records the payout; the owner/supplier is told.
await page.fill("#poPay [name=reference]", "TRX 7001");
await page.click("#poPay [type=submit]"); await page.click("#poPay [type=submit]"); await page.waitForTimeout(400);
ok(/Supplier payment\s*Paid/.test(await page.locator("#poOps").innerText()), "payout recorded for the location");

// 6. The client is invoiced for the balance and pays it.
await go("#/ops/projects/PRJ-103");
await page.click('[data-issue="final"]'); await page.click('[data-issue="final"]'); await page.waitForTimeout(400);
const fin = await page.evaluate(() => INVOICES.invoicesOf("PRJ-103").find((i) => i.kind === "final"));
ok(!!fin, "final invoice issued (services less the deposit, plus VAT)");
await page.click(`[data-pay="${fin.id}"]`);
await page.fill("#invForm [name=reference]", "TRX 7002");
await page.click("#invForm [type=submit]"); await page.waitForTimeout(400);
ok(await page.evaluate(() => INVOICES.money("PRJ-103").clientPaid), "client has paid everything invoiced");

// 7. The supplier who checked in is paid, and sees it in Earnings.
await go("#/ops/projects/PRJ-103?line=PL-35");
await page.click("#poPay [type=submit]"); await page.click("#poPay [type=submit]"); await page.waitForTimeout(400);
await page.evaluate((v) => localStorage.setItem("loc_mk_session", JSON.stringify(v)), vendor);
await go("#/portal/earnings");
ok((await page.locator(".pt-table tbody tr", { hasText: "Unit base tent" }).innerText()).includes("Paid"), "supplier sees the payment in Earnings");
await page.evaluate(() => localStorage.removeItem("loc_mk_session"));

// 8. The closeout shows arrival proof, before/after photos, damage, payment status and settlement.
await go("#/ops/projects/PRJ-103");
const co = await page.locator("#coPrj").innerText();
ok(/Arrival proof/.test(co) && (await page.locator("#coPrj .co-thumb").count()) >= 3, "closeout shows arrival proof and before/after photos");
ok(/Resolved/.test(co), "closeout shows the damage and how it ended");
ok(/Client paid/.test(co), "closeout shows the client's payment status");
ok(/Paid/.test(await page.locator("#coPrj tr", { hasText: "Industrial Warehouse" }).innerText()), "closeout shows each supplier's settlement");

// 9. The invoice and statements print.
await go(`#/ops/projects/PRJ-103?view=invoice&inv=${fin.id}`);
ok(/Tax invoice/.test(await text()) && /VAT 15%/.test(await text()), "printable tax invoice with VAT");
await go("#/ops/projects/PRJ-103?view=statement");
ok(/Balance due/.test(await text()), "client statement");

if (problems.length) { console.error(`\n${problems.length} problem(s):\n` + problems.map((p) => "✗ " + p).join("\n")); process.exitCode = 1; }
else console.log("\nField execution and finance test passed.");
await browser.close();
