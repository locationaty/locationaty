/* Website product import test (Supplier studio → Import from website).
   1. The scanner reads three kinds of sample sites served on this machine: a Shopify store,
      a WooCommerce store and a plain website (sitemap, product data for Google, Open Graph tags,
      and a page with only a heading, an Arabic price and a photo). It obeys robots.txt and
      refuses private addresses.
   2. In the browser, a supplier scans the plain website, edits a name, leaves one row out and
      imports the rest; the items show in their studio with photos.
   Needs nothing else running: it serves the site itself on port 8098. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

process.env.SCAN_ALLOW_PRIVATE = "1";   // the sample sites are on 127.0.0.1
const { scanStep, checkUrl, readPage, parseRobots, allowed, num, priceIn } = await import("../locationati/api/_scan/core.mjs");
const handler = (await import("../locationati/api/scan-products.mjs")).default;

const problems = [];
const ok = (cond, msg) => { if (!cond) problems.push(msg); else console.log(`· ${msg}`); };
const serve = (port, routes) => new Promise((done) => {
  const s = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); const key = u.pathname + (u.searchParams.get("page") ? `?page=${u.searchParams.get("page")}` : "");
    const hit = routes[key] ?? routes[u.pathname];
    if (hit == null) { res.statusCode = 404; return res.end("not found"); }
    const [type, body] = hit.gif ? ["image/gif", Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64")] : typeof hit === "string" ? [/^</.test(hit) && !/^<!doctype/i.test(hit) ? "application/xml" : /^<!doctype/i.test(hit) ? "text/html; charset=utf-8" : "text/plain", hit] : ["application/json", JSON.stringify(hit)];
    res.setHeader("Content-Type", type); res.end(body);
  }).listen(port, "127.0.0.1", () => done(s));
});
const scanAll = async (url, budgetMs) => {
  let cursor = null, items = [], steps = 0, last;
  do { last = await scanStep(url, cursor, budgetMs ? { budgetMs } : undefined); items.push(...last.items); cursor = last.cursor; steps++; } while (!last.done && steps < 30);
  return { items, steps, last };
};

/* ---------- sample sites ---------- */
const SHOP = 9101, WOO = 9102, SITE = 9103, CLOSED = 9104;
const shop = await serve(SHOP, {
  "/robots.txt": "User-agent: *\nDisallow: /checkout\n",
  "/meta.json": { name: "Najd Camera Rentals", currency: "SAR" },
  "/products.json?page=1": { products: [
    { title: "ARRI Alexa Mini LF", handle: "alexa-mini-lf", body_html: "<p>Full-frame <b>4.5K</b> camera body.</p>", product_type: "Camera body", variants: [{ title: "Per day", price: "4800.00", available: true }], images: [{ src: "//cdn.example.com/alexa.jpg" }, { src: "https://cdn.example.com/alexa-2.jpg" }] },
    { title: "Aputure 600d Pro", handle: "aputure-600d", body_html: "Daylight LED", product_type: "Lighting", variants: [{ title: "Default", price: "350.00" }], images: [] }
  ] },
  "/products.json?page=2": { products: [] }
});
const woo = await serve(WOO, {
  "/wp-json/wc/store/v1/products?page=1": [
    { name: "Shade tent 6 &amp; 6 m", permalink: `http://127.0.0.1:${WOO}/product/tent`, short_description: "<p>Pop-up tent, per day.</p>", prices: { price: "65000", currency_code: "SAR", currency_minor_unit: 2 }, images: [{ src: `http://127.0.0.1:${WOO}/tent.jpg` }], categories: [{ name: "Tents & shade" }] },
    { name: "Generator 250 kVA", permalink: `http://127.0.0.1:${WOO}/product/gen`, short_description: "", prices: { price: "290000", currency_code: "SAR", currency_minor_unit: 2 }, images: [], categories: [] }
  ],
  "/wp-json/wc/store/v1/products?page=2": []
});
const S = `http://127.0.0.1:${SITE}`;
const GIF = { gif: true };
const page = (title, head, body) => `<!doctype html><html><head><title>${title}</title>${head || ""}</head><body><header><img src="/logo.svg"></header><main>${body}</main></body></html>`;
const site = await serve(SITE, {
  "/robots.txt": `User-agent: *\nDisallow: /rentals/secret\nSitemap: ${S}/sitemap_index.xml\n`,
  "/sitemap_index.xml": `<?xml version="1.0"?><sitemapindex><sitemap><loc>${S}/product-sitemap.xml</loc></sitemap><sitemap><loc>${S}/post-sitemap.xml</loc></sitemap></sitemapindex>`,
  "/product-sitemap.xml": `<?xml version="1.0"?><urlset><url><loc>${S}/rentals/alexa</loc></url><url><loc>${S}/rentals/skypanel</loc></url><url><loc>${S}/rentals/secret</loc></url></urlset>`,
  "/": page("Desert Line", "", `<h1>Desert Line Vehicles</h1><a href="/rentals/">All rentals</a><a href="/about">About</a><a href="/cart">Cart</a>`),
  "/rentals/": page("Rentals", "", `<h1>Rentals</h1><a href="/rentals/tent?utm_source=x">Tent</a><a href="/rentals/og-van">Van</a><a href="/rentals/alexa">Alexa</a>`),
  "/rentals/alexa": page("Alexa", `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: "Vanity caravan — 2 rooms", description: "Air-conditioned caravan with two make-up stations.", image: [`${S}/img/caravan.jpg`, `${S}/img/caravan-2.jpg`], offers: { "@type": "Offer", price: "1800", priceCurrency: "SAR", priceSpecification: { "@type": "UnitPriceSpecification", price: "1800", priceCurrency: "SAR", unitCode: "DAY" } } })}</script>`, "<h1>Vanity caravan</h1>"),
  "/rentals/skypanel": page("Bus", `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: "Coaster" }, { "@type": "Product", name: "Toyota Coaster 30-seat bus", image: { "@type": "ImageObject", url: "/img/bus.jpg" }, offers: { "@type": "AggregateOffer", lowPrice: 950, priceCurrency: "SAR" } }] })}</script>`, "<h1>Bus</h1>"),
  "/rentals/secret": page("Secret", `<script type="application/ld+json">{"@type":"Product","name":"Hidden prototype","offers":{"price":"1"}}</script>`, "<h1>Hidden</h1>"),
  "/rentals/tent": page("خيمة", "", `<h1>حمام متنقل فاخر</h1><p>السعر: ١٬٢٠٠ ر.س / يوم</p><img src="/img/toilet.jpg" alt="">`),
  "/rentals/og-van": page("Van", `<meta property="og:type" content="product"><meta property="og:title" content="Hiace crew van"><meta property="og:image" content="${S}/img/van.jpg"><meta property="product:price:amount" content="650"><meta property="product:price:currency" content="SAR"><meta name="description" content="12-seat crew van with driver &amp; fuel.">`, "<h1>Hiace</h1>"),
  "/about": page("About", "", "<h1>About us</h1><p>Since 2009.</p>"),
  "/logo.svg": GIF, "/img/caravan.jpg": GIF, "/img/caravan-2.jpg": GIF, "/img/bus.jpg": GIF, "/img/toilet.jpg": GIF, "/img/van.jpg": GIF
});
const closed = await serve(CLOSED, { "/robots.txt": "User-agent: *\nDisallow: /\n", "/": page("x", "", "<h1>x</h1>") });

/* ---------- 1. scanner ---------- */
{
  const { items, last } = await scanAll(`http://127.0.0.1:${SHOP}/collections/all`);
  const a = items.find((x) => x.title === "ARRI Alexa Mini LF");
  ok(last.source === "Shopify store" && items.length === 2, "Shopify store: both products read from /products.json");
  ok(a && a.price === 4800 && a.currency === "SAR" && a.images.length === 2 && a.images[0] === "http://cdn.example.com/alexa.jpg" && a.description === "Full-frame 4.5K camera body." && a.url === `http://127.0.0.1:${SHOP}/products/alexa-mini-lf`, "Shopify product has price, currency, photos, plain-text description and link");
}
{
  const { items, last } = await scanAll(`http://127.0.0.1:${WOO}/`);
  const t = items.find((x) => /Shade tent/.test(x.title));
  ok(last.source === "WooCommerce store" && items.length === 2, "WooCommerce store: both products read from the Store API");
  ok(t && t.title === "Shade tent 6 & 6 m" && t.price === 650 && t.category === "Tents & shade" && t.unit === "day", "WooCommerce price is converted from minor units (65000 → 650 SAR), unit read from the text");
}
{
  const { items, steps, last } = await scanAll(`${S}/`, 3500);
  const by = (re) => items.find((x) => re.test(x.title));
  ok(last.source === "Website pages" && steps > 1, `plain website is read in ${steps} steps, continuing from where each step stopped`);
  ok(by(/Vanity caravan/)?.price === 1800 && by(/Vanity caravan/)?.unit === "day" && by(/Vanity caravan/)?.images.length === 2, "JSON-LD product: price, unit (per day) and photos");
  ok(by(/Coaster/)?.price === 950 && by(/Coaster/)?.images[0] === `${S}/img/bus.jpg`, "JSON-LD @graph product with a price range and a relative photo link");
  ok(by(/Hiace/)?.price === 650 && by(/Hiace/)?.description === "12-seat crew van with driver & fuel.", "Open Graph product tags");
  ok(by(/حمام متنقل/)?.price === 1200 && by(/حمام متنقل/)?.currency === "SAR" && by(/حمام متنقل/)?.unit === "day" && by(/حمام متنقل/)?.images[0] === `${S}/img/toilet.jpg`, "page with only a heading, an Arabic price (١٬٢٠٠ ر.س / يوم) and a photo; logo skipped");
  ok(!by(/Hidden prototype/), "page blocked by robots.txt is not read");
  ok(!by(/About us|Desert Line Vehicles|Rentals/), "pages that aren't products are not listed");
  ok(items.length === 4, `exactly 4 products found (${items.length})`);
}
{
  let err; try { await scanStep(`http://127.0.0.1:${CLOSED}/`, null); } catch (e) { err = e; }
  ok(err?.code === "robots", "a site whose robots.txt blocks everything is refused with a clear message");
}
{
  delete process.env.SCAN_ALLOW_PRIVATE;
  const code = async (u) => { try { await checkUrl(u); return "allowed"; } catch (e) { return e.code; } };
  ok(await code(`http://127.0.0.1:${SITE}/`) === "blocked" && await code("http://169.254.169.254/latest/meta-data") === "blocked" && await code("http://localhost/") === "blocked" && await code("http://[::1]/") === "blocked" && await code("http://10.0.0.5/") === "blocked", "private and internal addresses are refused");
  ok(await code("ftp://example.com/") === "bad_url" && await code("not a url") === "bad_url" && await code("https://user:pw@example.com/") === "bad_url", "non-website addresses are refused");
  process.env.SCAN_ALLOW_PRIVATE = "1";
}
{
  const r = parseRobots("User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nAllow: /shop/public\nDisallow: /shop\nDisallow: /*.pdf$\n");
  ok(allowed(r, "https://x.com/") && !allowed(r, "https://x.com/shop/a") && allowed(r, "https://x.com/shop/public/b") && !allowed(r, "https://x.com/a/b.pdf"), "robots.txt rules: longest match wins, Allow beats Disallow, wildcards");
  ok(num("1.200,50") === 1200.5 && num("١٬٢٠٠") === 1200 && num("4,800.00") === 4800 && priceIn("Only $49 today")?.currency === "USD", "prices: Arabic digits, European and US number formats, currency");
  ok(readPage(page("x", "", "<h1>Contact</h1><p>Call 0551234567</p>"), "https://x.com/contact").items.length === 0, "a page without product data or a price is skipped");
}

/* ---------- 2. in the browser ---------- */
const SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../locationati");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".bin": "application/octet-stream" };
const app = await new Promise((done) => {
  const s = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    if (u.pathname === "/api/scan-products") return handler(req, res);
    if (u.pathname === "/js/config.js") { res.setHeader("Content-Type", "text/javascript"); return res.end('window.LOC_SUPABASE = { url: "", anonKey: "" };\n'); }
    const f = path.join(SITE_DIR, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
    if (!f.startsWith(SITE_DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader("Content-Type", TYPES[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(res);
  }).listen(8098, "127.0.0.1", () => done(s));
});
const BASE = "http://127.0.0.1:8098";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route((url) => !url.href.startsWith(BASE) && !url.href.startsWith(S), (r) => r.abort());
const pg = await ctx.newPage();
const IGNORE = [/fonts\.g/i, /favicon/i, /ERR_BLOCKED_BY_CLIENT/i, /ERR_FAILED/i, /ERR_NAME_NOT_RESOLVED/i, /ERR_TUNNEL/i];
pg.on("pageerror", (e) => problems.push(`crash: ${e.message}`));
pg.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((r) => r.test(m.text()))) problems.push(`console: ${m.text()}`); });
const go = async (hash) => { await pg.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await pg.waitForTimeout(300); };

await go("#/"); await pg.evaluate(() => localStorage.clear());
await go("#/portal");
await pg.fill("#lu", "desertline"); await pg.fill("#lp", "demo1234");
await pg.click('#loginForm [type="submit"]'); await pg.waitForTimeout(400);
await go("#/portal/import");
await pg.fill("#siteUrl", `${S}/`);
await pg.click('#scanForm [type="submit"]');
await pg.waitForFunction(() => /(Done|Stopped) ·/.test(document.querySelector("#scanLog")?.innerText || ""), null, { timeout: 90000 });
const rows = pg.locator("#review tr[data-row]");
ok(await rows.count() === 4, `review table lists the 4 products found on the website (${await rows.count()})`);
ok(await pg.locator('#review img[src$="/img/caravan.jpg"]').count() === 1, "review table shows the product photo");
ok((await pg.locator("#review").innerText()).includes("Air-conditioned caravan"), "review table shows the description");
const caravan = rows.filter({ has: pg.locator('input[data-title][value^="Vanity caravan"]') });
await caravan.locator("[data-title]").fill("Vanity caravan, 2 rooms (VIP)");
const bus = rows.filter({ has: pg.locator('input[data-title][value^="Toyota Coaster"]') });
await bus.locator("[data-chk]").uncheck();
ok((await pg.locator("#doImport").innerText()).includes("Import 3 selected"), "supplier can leave a row out");
await pg.click("#doImport"); await pg.waitForTimeout(500);
ok(/#\/portal\/items/.test(pg.url()), "import opens My items");
const saved = await pg.evaluate(() => JSON.parse(localStorage.getItem("loc_mk_items_v1") || "[]").filter((i) => i.source === "import"));
const c = saved.find((i) => i.title === "Vanity caravan, 2 rooms (VIP)");
ok(c && c.price === 1800 && c.photos.length === 2 && c.sourceUrl === `${S}/rentals/alexa`, "edited name, price, both photos and source link are saved");
ok(saved.length === 3 && !saved.some((i) => /Coaster/.test(i.title)), "only the selected rows are imported");
ok(saved.every((i) => i.status !== "live" || i.price), "nothing goes live without a price");

// Arabic: the scan messages and the review table are translated.
await pg.evaluate(() => localStorage.setItem("loc_lang", '"ar"'));
await go("#/portal/import"); await pg.reload({ waitUntil: "domcontentloaded" });
await pg.waitForFunction(() => window.LOC_AR && !document.documentElement.classList.contains("i18n-wait"), null, { timeout: 15000 });
await pg.fill("#siteUrl", `http://127.0.0.1:${SHOP}/`);
await pg.click('#scanForm [type="submit"]');
await pg.waitForFunction(() => /متجر Shopify/.test(document.querySelector("#scanLog")?.innerText || "") && document.querySelector("#review tr[data-row]"), null, { timeout: 60000 });
const arLog = await pg.locator("#scanLog").innerText();
ok(/تم العثور على 2 منتج/.test(arLog) && /الصورة/.test(await pg.locator("#review thead").innerText()), "scan messages and the review table show in Arabic");
await pg.evaluate(() => localStorage.setItem("loc_lang", '"en"'));
await go("#/"); await pg.reload({ waitUntil: "domcontentloaded" });

await go("#/portal/setup?step=listings");
ok(await pg.locator('a[href="#/portal/import?scan=1"]').count() === 1, "onboarding step offers to import from the supplier's own website");

await browser.close();
[shop, woo, site, closed, app].forEach((s) => s.close());
if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  ` + problems.join("\n  ")); process.exit(1); }
console.log("\nWebsite import test passed.");
