/* Monkey test: walks through LOCATIONATY like a curious, non-technical visitor.
   1. Opens every page and checks it renders (no blank page, no "page doesn't exist").
   2. Runs the main journeys (supplier sign-in → edit a listing, actor sign-up → 3D profile).
   3. Clicks around at random (links, buttons, filters, form fields, the 3D viewer) for a while.
   Any uncaught error or console error fails the run, so a broken build never deploys.

   Runs against a local copy in demo mode (no database).  BASE_URL=http://localhost:8099  SEED=42  STEPS=250 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:8099";
const STEPS = +(process.env.STEPS || 250);
let seed = +(process.env.SEED || Date.now() % 100000);
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];

const ROUTES = ["#/", "#/explore", "#/library", "#/library?g=food", "#/collections", "#/how", "#/how/verify", "#/how/protect", "#/owners", "#/brief", "#/shortlist",
  "#/market", "#/market/cameras", "#/market/production", "#/market/casting", "#/market/crew", "#/market/vehicles",
  "#/item/ITM-1001", "#/item/ITM-3001", "#/item/ITM-6002", "#/supplier/V-101", "#/location/LOC-0142", "#/location/LOC-0178",
  "#/suppliers", "#/access", "#/portal", "#/portal/signup", "#/crew", "#/crew/join?kind=talent", "#/crew/join?kind=crew", "#/crew/field",
  "#/ops", "#/ops/leads", "#/ops/market",
  "#/ops/sourcing", "#/ops/sourcing/LOC-5001", "#/ops/sourcing/LOC-5004", "#/ops/sourcing/sources", "#/ops/outreach", "#/ops/outreach/templates", "#/photo-guide", "#/location/LOC-5001"];
// Third-party noise we don't control (fonts / analytics) is ignored; everything from our own code counts.
const IGNORE = [/fonts\.g/i, /favicon/i, /ERR_BLOCKED_BY_CLIENT/i, /WebGL.*(warning|GPU stall)/i, /GL Driver Message/i];

const problems = [];
const note = (kind, msg, where) => { if (!IGNORE.some((r) => r.test(msg))) problems.push({ kind, msg: String(msg).slice(0, 400), where }); };

const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
page.on("pageerror", (e) => note("crash", e.message, page.url()));
page.on("console", (m) => { if (m.type() === "error") note("console", m.text(), page.url()); });
page.on("requestfailed", (r) => { if (r.url().startsWith(BASE)) note("missing file", `${r.url()} ${r.failure()?.errorText}`, page.url()); });
page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) note("missing file", `${r.status()} ${r.url()}`, page.url()); });
page.on("dialog", (d) => d.dismiss().catch(() => {}));

const go = async (hash) => { await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(500); };
const step = (s) => console.log(`· ${s}`);

// 1. Every page renders.
for (const r of ROUTES) {
  await go(r);
  const text = (await page.locator("#view").innerText().catch(() => "")).trim();
  if (text.length < 20) note("blank page", `nothing rendered`, r);
  if (/That page doesn't exist/i.test(text)) note("not found", "route shows the not-found page", r);
}
step(`visited ${ROUTES.length} pages`);

// 1b. Same pages in Arabic: they render right-to-left with Arabic text, no errors.
// Changing only the "#..." part doesn't reload the page, so reload once to switch language.
await page.evaluate(() => localStorage.setItem("loc_lang", '"ar"'));
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.LOC_AR && !document.documentElement.classList.contains("i18n-wait"), null, { timeout: 15000 })
  .catch(() => note("arabic", "Arabic text never loaded", page.url()));
for (const r of ROUTES) {
  await go(r);
  const ok = await page.evaluate(() => document.documentElement.dir === "rtl" && /[؀-ۿ]{3}/.test(document.querySelector("#view")?.innerText || ""));
  if (!ok) note("arabic", `page isn't showing in Arabic`, r);
}
await page.evaluate(() => localStorage.setItem("loc_lang", '"en"'));
await page.reload({ waitUntil: "domcontentloaded" });
step(`visited ${ROUTES.length} pages in Arabic`);

// 2a. Supplier: demo sign-in → open a listing → save it as a draft.
await go("#/portal");
await page.locator("[data-demo]").first().click();
await page.waitForTimeout(600);
if (!/#\/portal/.test(page.url())) note("journey", "demo supplier sign-in didn't open the portal", page.url());
await go("#/portal/items");
const edit = page.locator('a[href^="#/portal/item/ITM-"]').first();
if (await edit.count()) { await edit.click(); await page.waitForTimeout(500); await page.locator("#draftBtn").click().catch(() => note("journey", "no Save as draft button", page.url())); await page.waitForTimeout(400); }
else note("journey", "supplier has no listings to edit", page.url());
await go("#/portal/logout");
step("supplier journey done");

// 2b. Actor signs up from the Crew tab → lands in the 3D profile editor.
await go("#/crew/join?kind=talent");
await page.fill("#jn", "Sara Test");
await page.selectOption("#jr", { index: 1 });
await page.fill("#ja", "27"); await page.fill("#jp", "+966500000000"); await page.fill("#je", `sara${Date.now()}@example.com`); await page.fill("#jx", "secret123");
await page.check('input[name="ok"]');
await page.click('#jForm button[type="submit"]');
await page.waitForTimeout(800);
if (!/#\/portal\/item\//.test(page.url())) note("journey", "talent sign-up didn't open the profile editor", page.url());
else {
  await page.waitForSelector(".fe-3d canvas", { timeout: 45000 }).catch(() => note("journey", "3D body double didn't appear in the editor", page.url()));
  await page.fill('[name="fe_waist"]', "74").catch(() => {});
  await page.locator('[data-mqb="side"]').click().catch(() => {});
  await page.locator('[data-mqb="face"]').click().catch(() => {});
  await page.waitForTimeout(1500);
  await page.locator("#draftBtn").click().catch(() => note("journey", "couldn't save the new profile", page.url()));
}
step("talent journey done");

// 3. Monkey: random clicks and typing all over the site.
const SAFE = 'a[href^="#/"]:visible, button:visible, [role="button"]:visible, select:visible, input[type="checkbox"]:visible, input[type="radio"]:visible, input[type="text"]:visible, input[type="search"]:visible, input[type="number"]:visible, textarea:visible, summary:visible';
for (let i = 0; i < STEPS; i++) {
  if (i % 25 === 0) await go(pick(ROUTES));
  if (i && i % 25 === 0) step(`${i} random actions…`);
  const els = (await Promise.race([page.locator(SAFE).all(), new Promise((ok) => setTimeout(() => ok(null), 5000))]).catch(() => [])) ;
  if (els === null) { note("slow", "page didn't respond for 5 s", page.url()); await go(pick(ROUTES)).catch(() => {}); continue; }
  els.splice(150);
  if (!els.length) { await go(pick(ROUTES)); continue; }
  const el = pick(els);
  const guard = new Promise((_, no) => setTimeout(() => no(new Error("action took > 5 s")), 5000));
  try { await Promise.race([guard, (async () => {
    const tag = await el.evaluate((n) => n.tagName + ":" + (n.type || "") + ":" + (n.getAttribute("href") || ""));
    if (/logout|download|^A:.*:https?:/.test(tag)) return;
    if (/^SELECT/.test(tag)) await el.selectOption({ index: 1 }, { timeout: 800 });
    else if (/^(INPUT:(text|search|number)|TEXTAREA)/.test(tag)) await el.fill(pick(["Riyadh", "12", "test 🙂", "", "<b>x</b>", "9999999"]), { timeout: 800 });
    else await el.click({ timeout: 800 });
    await page.waitForTimeout(120);
  })()]); } catch (e) {
    if (/> 5 s/.test(e.message)) { note("slow", `an action froze the page for over 5 s`, page.url()); await go(pick(ROUTES)).catch(() => {}); }
    /* otherwise the element moved or went away — normal for a monkey */
  }
}
step(`${STEPS} random actions done (seed ${process.env.SEED || "auto"})`);

await browser.close();
const slow = problems.filter((p) => p.kind === "slow");
if (slow.length) console.warn(`\n⚠ ${slow.length} slow moment(s) (software graphics in CI); not counted as failures:\n` + [...new Set(slow.map((p) => "  " + p.where))].join("\n"));
problems.splice(0, problems.length, ...problems.filter((p) => p.kind !== "slow"));
if (problems.length) {
  const seen = new Set();
  console.error(`\n✗ ${problems.length} problem(s) found:`);
  for (const p of problems) { const k = p.kind + p.msg; if (seen.has(k)) continue; seen.add(k); console.error(`  [${p.kind}] ${p.msg}\n      at ${p.where}`); }
  process.exit(1);
}
console.log("\n✓ No crashes, errors or missing files.");
