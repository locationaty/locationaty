/* Website product scanner: reads a supplier's own website and returns their products
   (name, price, photos, description, link) for the "Import from website" page.

   Order of attempts, best data first:
     1. Shopify stores      /products.json
     2. WooCommerce stores  /wp-json/wc/store/v1/products
     3. Any other website   product pages found from the sitemap and the page the supplier gave,
                            read from the product data sites publish for Google (JSON-LD "Product"),
                            then Open Graph product tags, then the page's heading, price and photo.
                            Pages that list several things at once (packages, price cards, price
                            tables) give one item per card or row.
   Every item has a kind: "product", "package" or "location".

   The work is done in short steps. Each call returns what it found plus a `cursor`; the page
   calls again with that cursor until `done`. That keeps every call well inside the server's time
   limit and lets the page show progress.

   Polite by design: obeys robots.txt, one request at a time with a pause between them, a page cap,
   and only the supplier's own site (same domain). Private and internal addresses are refused.
   No packages: Node 20+ only. */

import dns from "node:dns/promises";
import net from "node:net";

export const UA = "OneClick-catalogue-import/1.0 (+supplier-requested import)";
const STEP_MS = 18000;          // work per call; the function limit is 30 s
const DELAY_MS = 400;           // pause between requests to the supplier's site
const MAX_PAGES = 120;          // product pages read per scan
const MAX_QUEUE = 400;
const MAX_BYTES = 3_000_000;
const MAX_ITEMS = 1000;

const allowPrivate = () => process.env.SCAN_ALLOW_PRIVATE === "1";   // tests only
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- address safety ---------- */
function privateIPv4(ip) {
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19));
}
function privateIP(ip) {
  if (net.isIPv4(ip)) return privateIPv4(ip);
  const x = ip.toLowerCase();
  const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateIPv4(mapped[1]);
  return x === "::" || x === "::1" || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x);
}
export async function checkUrl(raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch { throw new ScanError("bad_url", "That doesn't look like a website address."); }
  if (!/^https?:$/.test(u.protocol)) throw new ScanError("bad_url", "Use a website address that starts with http:// or https://.");
  if (u.username || u.password) throw new ScanError("bad_url", "Leave the login details out of the address.");
  if (allowPrivate()) return u;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (u.port && !["80", "443"].includes(u.port)) throw new ScanError("blocked", "Only normal website addresses can be scanned.");
  if (/^localhost$|\.(local|internal|localhost|lan|home|corp)$/i.test(host) || !host.includes(".") && !net.isIP(host)) throw new ScanError("blocked", "Only public websites can be scanned.");
  let addrs = [];
  if (net.isIP(host)) addrs = [{ address: host }];
  else { try { addrs = await dns.lookup(host, { all: true }); } catch { throw new ScanError("unreachable", `We couldn't find ${host}. Check the address.`); } }
  if (!addrs.length || addrs.some((a) => privateIP(a.address))) throw new ScanError("blocked", "Only public websites can be scanned.");
  return u;
}
export class ScanError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

/* ---------- fetching ---------- */
async function get(url, { accept = "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.5", timeout = 12000 } = {}) {
  let cur = url;
  for (let hop = 0; hop < 5; hop++) {
    const u = await checkUrl(cur);
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
    let r;
    try { r = await fetch(u, { redirect: "manual", signal: ctl.signal, headers: { "User-Agent": UA, Accept: accept, "Accept-Language": "en,ar;q=0.8" } }); }
    catch { clearTimeout(t); return null; }
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { clearTimeout(t); cur = new URL(r.headers.get("location"), u).href; continue; }
    try {
      if (!r.ok) return { status: r.status, url: u.href, type: "", text: "" };
      const reader = r.body.getReader(); const chunks = []; let n = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > MAX_BYTES) { ctl.abort(); break; } chunks.push(value); }
      const buf = Buffer.concat(chunks.map((c) => Buffer.from(c)));
      return { status: r.status, url: u.href, type: r.headers.get("content-type") || "", text: buf.toString("utf8") };
    } catch { return null; } finally { clearTimeout(t); }
  }
  return null;
}
const getJSON = async (url) => {
  const r = await get(url, { accept: "application/json" });
  if (!r || r.status !== 200) return null;
  if (!/json/i.test(r.type) && !/^\s*[[{]/.test(r.text)) return null;
  try { return JSON.parse(r.text); } catch { return null; }
};

/* ---------- robots.txt ---------- */
export function parseRobots(txt) {
  const groups = []; let cur = null, lastWasAgent = false; const sitemaps = [];
  for (const line of String(txt || "").split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2];
    if (k === "sitemap") { if (v) sitemaps.push(v); continue; }
    if (k === "user-agent") { if (!lastWasAgent) groups.push(cur = { agents: [], rules: [] }); cur.agents.push(v.toLowerCase()); lastWasAgent = true; continue; }
    lastWasAgent = false;
    if (cur && (k === "allow" || k === "disallow")) cur.rules.push({ allow: k === "allow", path: v });
  }
  const mine = groups.find((g) => g.agents.some((a) => a !== "*" && UA.toLowerCase().includes(a))) || groups.find((g) => g.agents.includes("*"));
  return { rules: mine ? mine.rules.filter((r) => r.path) : [], sitemaps };
}
const ruleRe = (p) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
export function allowed(robots, url) {
  const u = new URL(url); const path = u.pathname + u.search;
  let best = null;
  for (const r of robots.rules) if (ruleRe(r.path).test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  return !best || best.allow;
}

/* ---------- text helpers ---------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", times: "×" };
export const decode = (s) => String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m);
export const plain = (html, max = 1200) => {
  const t = decode(String(html ?? "").replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|li|div|h\d)>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t\f\v ]+/g, " ").replace(/\s*\n\s*/g, "\n").replace(/\n{2,}/g, "\n").trim();
  return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, "") + "…" : t;
};
const AR_DIGITS = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "٤": 4, "٥": 5, "٦": 6, "٧": 7, "٨": 8, "٩": 9 };
export function num(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : null;
  let s = String(v).replace(/[٠-٩]/g, (d) => AR_DIGITS[d]).replace(/٬/g, ",").replace(/٫/g, ".").replace(/[^\d.,]/g, "");
  if (!s) return null;
  const last = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
  if (last >= 0 && s[last] === "," && /^,\d{1,2}$/.test(s.slice(last))) s = s.slice(0, last).replace(/[.,]/g, "") + "." + s.slice(last + 1);   // 1.200,50
  else if (last >= 0 && s[last] === "." && !/^\.\d{3}$/.test(s.slice(last)) || s.includes(",")) s = s.replace(/,/g, "");   // 4,800.00
  else s = s.replace(/\./g, "");   // 1.200 (dot as thousands)
  const n = parseFloat(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}
const CUR = [[/SAR|SR\b|ر\.?\s?س|﷼|ريال/i, "SAR"], [/AED|د\.?\s?إ|درهم/i, "AED"], [/USD|US\$|\$/, "USD"], [/EUR|€/, "EUR"], [/GBP|£/, "GBP"], [/KWD|د\.?\s?ك/i, "KWD"], [/QAR|ر\.?\s?ق/i, "QAR"], [/BHD/i, "BHD"], [/OMR/i, "OMR"], [/EGP|ج\.?\s?م/i, "EGP"]];
const curOf = (s) => (CUR.find(([re]) => re.test(s)) || [])[1] || null;
const PRICE_RE = /(SAR|SR|ر\.?\s?س|﷼|ريال|AED|USD|US\$|\$|€|£)\s*([\d٠-٩][\d٠-٩,٬.]*)|([\d٠-٩][\d٠-٩,٬.]*)\s*(SAR|SR\b|ر\.?\s?س|﷼|ريال|AED|USD)/i;
export function priceIn(text) {
  const m = String(text || "").match(PRICE_RE); if (!m) return null;
  const n = num(m[2] || m[3]); if (n == null || n === 0) return null;
  return { price: n, currency: curOf(m[1] || m[4]) };
}
const UNIT_RE = /(?:\/|per\s+|لل?|\ba\s)\s*(day|week|hour|person|item|night|month|job|event|يوم|أسبوع|ساعة|شخص|ليلة|شهر)(?![\p{L}\p{N}])/iu;
const UNIT_MAP = { "يوم": "day", "أسبوع": "week", "ساعة": "hour", "شخص": "person", "ليلة": "day", night: "day", "شهر": "month" };
export const unitIn = (text) => { const m = String(text || "").match(UNIT_RE); if (!m) return null; const u = m[1].toLowerCase(); return UNIT_MAP[u] || UNIT_MAP[m[1]] || u; };

const absUrl = (u, base) => { try { const x = new URL(decode(String(u).trim()), base); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };
const sameSite = (a, b) => { const h = (u) => new URL(u).hostname.replace(/^www\./, ""); try { return h(a) === h(b); } catch { return false; } };
const cleanUrl = (u) => { const x = new URL(u); x.hash = ""; [...x.searchParams.keys()].forEach((k) => { if (/^(utm_|fbclid|gclid|ref$|srsltid)/i.test(k)) x.searchParams.delete(k); }); return x.href; };
const IMG_SKIP = /logo|icon|sprite|placeholder|blank|spinner|loader|avatar|payment|badge|flag|\.svg(\?|$)/i;
const imgs = (list, base) => [...new Set(list.flat().map((x) => typeof x === "string" ? x : x?.url || x?.contentUrl || x?.src).filter(Boolean).map((x) => absUrl(x, base)).filter((x) => x && !IMG_SKIP.test(x)))].slice(0, 8);

const PACKAGE_RE = /\b(package|bundle|combo)s?\b|باق[ةه]|باقات|بكج/i;
const PLACE_RE = /\b(villa|warehouse|rooftop|majlis|palace|farmhouse|chalet|istiraha|filming location|studio (space|hire|rental))\b|فيلا|مستودع|قصر|استراحة|شاليه|موقع تصوير/i;
const PLACE_PATH = /\/(locations?|venues?|spaces|properties|مواقع)(\/|$)/i;
/* What was found: a package, a place to film in, or an ordinary product. */
export function kindOf(title, url, category) {
  let path = ""; try { path = decodeURIComponent(new URL(url).pathname); } catch { /* no link */ }
  if (PACKAGE_RE.test(title)) return "package";
  return PLACE_RE.test(`${title} ${category || ""}`) || PLACE_PATH.test(path) ? "location" : "product";
}

function item({ title, price, currency, unit, description, images, url, category }) {
  title = plain(title, 160).replace(/\n/g, " ");
  if (!title) return null;
  return { title, kind: kindOf(title, url, category), price: num(price), currency: currency || null, unit: unit || null, description: plain(description, 1200), images: images || [], url: url || null, category: category ? plain(category, 80) : null };
}

/* ---------- 1. Shopify ---------- */
async function shopifyPage(origin, page) {
  const j = await getJSON(`${origin}/products.json?limit=250&page=${page}`);
  if (!j || !Array.isArray(j.products)) return null;
  return j.products.map((p) => {
    const v = (p.variants || []).find((x) => x.available !== false) || (p.variants || [])[0] || {};
    return item({ title: p.title, price: v.price, description: p.body_html, images: imgs([(p.images || []).map((i) => i.src)], origin), url: `${origin}/products/${p.handle}`, category: p.product_type, unit: unitIn(`${p.title} ${v.title || ""}`) });
  }).filter(Boolean);
}
async function shopifyCurrency(origin) {
  const j = await getJSON(`${origin}/meta.json`);
  return (j && typeof j.currency === "string" && j.currency) || null;
}

/* ---------- 2. WooCommerce ---------- */
async function wooPage(origin, page) {
  const j = await getJSON(`${origin}/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
  if (!Array.isArray(j)) return null;
  return j.map((p) => {
    const pr = p.prices || {}; const minor = +pr.currency_minor_unit || 0;
    const price = pr.price != null && pr.price !== "" ? +pr.price / 10 ** minor : null;
    return item({ title: decode(p.name), price, currency: pr.currency_code, description: p.short_description || p.description, images: imgs([(p.images || []).map((i) => i.src)], origin), url: p.permalink, category: p.categories?.[0]?.name, unit: unitIn(`${p.name} ${plain(p.short_description, 300)}`) });
  }).filter(Boolean);
}

/* ---------- 3. Any website ---------- */
function jsonLd(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { out.push(JSON.parse(m[1].trim().replace(/^<!--|-->$/g, ""))); } catch { /* broken JSON-LD: skip */ }
  }
  const flat = [];
  const walk = (x) => { if (!x || typeof x !== "object") return; if (Array.isArray(x)) return x.forEach(walk); flat.push(x); if (x["@graph"]) walk(x["@graph"]); if (x.itemListElement) walk(x.itemListElement); if (x.item && typeof x.item === "object") walk(x.item); if (x.hasVariant) walk(x.hasVariant); if (x.hasOfferCatalog) walk(x.hasOfferCatalog); };
  walk(out);
  return flat;
}
const isType = (x, t) => [].concat(x["@type"] || []).some((y) => String(y).toLowerCase() === t);
function fromLdProduct(p, base) {
  const offers = [].concat(p.offers || []).flatMap((o) => o && o["@type"] === "AggregateOffer" ? [{ price: o.lowPrice ?? o.price, priceCurrency: o.priceCurrency }, ...[].concat(o.offers || [])] : [o]).filter(Boolean);
  const o = offers.find((x) => x.price != null || x.priceSpecification) || {};
  const spec = [].concat(o.priceSpecification || [])[0] || {};
  const unitTxt = spec.unitText || spec.referenceQuantity?.unitText || spec.unitCode || "";
  return item({
    title: p.name, price: o.price ?? spec.price, currency: o.priceCurrency || spec.priceCurrency,
    description: p.description, images: imgs([[].concat(p.image || [])], base), url: absUrl(p.url || p["@id"] || base, base) || base,
    category: typeof p.category === "string" ? p.category : p.category?.name, unit: unitIn("/" + unitTxt) || ({ DAY: "day", HUR: "hour", WEE: "week", MON: "month" })[unitTxt] || unitIn(p.name)
  });
}
function metas(html) {
  const m = {};
  for (const tag of html.matchAll(/<meta\s[^>]*>/gi)) {
    const a = {}; for (const x of tag[0].matchAll(/([a-zA-Z:_-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) a[x[1].toLowerCase()] = x[3] ?? x[4];
    const k = (a.property || a.name || a.itemprop || "").toLowerCase(); if (k && a.content != null && !(k in m)) m[k] = decode(a.content);
  }
  return m;
}
const firstMatch = (html, re) => { const m = html.match(re); return m ? m[1] : ""; };

/* ---------- pages that list several things ---------- */
const GENERIC = /^(price|prices|pricing|total|from|includes?|what'?s included|our (packages|services|products|prices|rentals|equipment)|packages|services|products|related products|you may also like|contact( us)?|book now|السعر|الأسعار|باقاتنا|خدماتنا|منتجاتنا|تواصل معنا)$/i;
const imgIn = (html) => [...html.matchAll(/<img\s[^>]*?(?:data-src|data-lazy-src|src)\s*=\s*["']([^"']+)["']/gi)].map((x) => x[1]);
/* Cards: a heading, then a price before the next heading. Two or more on a page make a list.
   A page whose first price comes before its first card is one product's own page, not a list. */
function cardItems(main, url) {
  const heads = [...main.matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ at: m.index, end: m.index + m[0].length, html: m[2], text: plain(m[2], 160).replace(/\n/g, " ") }))
    .filter((h) => h.text && !(priceIn(h.text) && h.text.replace(PRICE_RE, "").replace(UNIT_RE, "").replace(/[^\p{L}]/gu, "").length < 6));   // a heading that is only a price belongs to the card above it
  if (heads.length < 2 || priceIn(plain(main.slice(0, heads[0].at), 20000))) return [];
  const imageFirst = imgIn(main.slice(0, heads[0].at)).some((x) => !IMG_SKIP.test(x));
  const out = [];
  heads.forEach((h, i) => {
    const seg = main.slice(h.end, heads[i + 1]?.at ?? main.length), text = plain(seg, 1500), pr = priceIn(text);
    if (!pr || GENERIC.test(h.text)) return;
    const before = main.slice(i ? heads[i - 1].end : 0, h.at);
    const pics = imageFirst ? imgIn(before).slice(-1) : imgIn(seg).slice(0, 4);
    const href = (h.html + seg).match(/<a\s[^>]*href\s*=\s*["']([^"'#][^"']*)["']/i)?.[1] || (/<a\s[^>]*href\s*=\s*["']([^"'#][^"']*)["'][^>]*>(?:(?!<\/a>)[\s\S])*$/i.exec(before) || [])[1];
    const link = href && absUrl(href, url);
    const desc = text.split("\n").map((l) => l.trim()).filter((l) => l && !/^(book|order|add to|view|more|details|احجز|اطلب|المزيد)/i.test(l) && !(priceIn(l) && l.length < 40)).join("\n");
    const it = item({ title: h.text, price: pr.price, currency: pr.currency, unit: unitIn(text), description: desc, images: imgs([pics], url), url: link && sameSite(link, url) && !SKIP_PATH.test(link) ? cleanUrl(link) : url });
    if (it) out.push({ ...it, listed: true });
  });
  return out.length > 1 ? out : [];
}
/* Price tables: a name column and a price column. */
function tableItems(main, url) {
  const out = [];
  for (const t of main.matchAll(/<table\b[\s\S]*?<\/table>/gi)) {
    const rows = [...t[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => [...r[1].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map((c) => plain(c[2], 300).replace(/\n/g, " ")));
    const head = rows[0] || [];
    const col = head.findIndex((c) => /price|rate|cost|per day|daily|سعر|السعر|اليومي/i.test(c));
    const got = [];
    rows.slice(col >= 0 ? 1 : 0).forEach((c) => {
      const pc = col >= 0 ? col : c.findIndex((x) => priceIn(x)); if (pc < 1 || !c[pc]) return;
      const pr = priceIn(c[pc]) || (/^[\d٠-٩][\d٠-٩,.٬]*$/.test(c[pc]) ? { price: num(c[pc]), currency: curOf(head[pc] || "") } : null);
      const nameCol = c.findIndex((x, i) => i !== pc && /\p{L}{2}/u.test(x)); if (!pr || !pr.price || nameCol < 0) return;
      const it = item({ title: c[nameCol], price: pr.price, currency: pr.currency, unit: unitIn(c[pc]) || unitIn(head[pc] || "") || (/daily|اليومي/i.test(head[pc] || "") ? "day" : null), description: c.filter((x, i) => x && i !== pc && i !== nameCol && /\p{L}/u.test(x)).join("\n"), images: [], url });
      if (it) got.push({ ...it, listed: true });
    });
    if (got.length > 1) out.push(...got);
  }
  return out;
}
function listedItems(html, url) {
  const main = (firstMatch(html, /<main[^>]*>([\s\S]*?)<\/main>/i) || firstMatch(html, /<body[^>]*>([\s\S]*)<\/body>/i) || html)
    .replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|nav|footer|header|del|s)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  return dedupe([...cardItems(main, url), ...tableItems(main, url)]);
}
export function readPage(html, url) {
  const found = []; const links = [];
  for (const x of jsonLd(html)) {
    if (isType(x, "product") || isType(x, "productgroup") || isType(x, "vehicle") || isType(x, "individualproduct")) { const it = fromLdProduct(x, url); if (it) found.push(it); }
    else if (isType(x, "offer") && x.itemOffered?.name) { const it = fromLdProduct({ ...x.itemOffered, offers: x }, url); if (it && it.price != null) found.push(it); }
    else if (isType(x, "service") && x.offers) { const it = fromLdProduct(x, url); if (it && it.price != null) found.push(it); }
    else if (isType(x, "listitem") && typeof x.url === "string") links.push(absUrl(x.url, url));
  }
  if (found.length) return { items: dedupe(found), links };
  const listed = listedItems(html, url);
  if (listed.length) return { items: listed, links };
  const m = metas(html);
  const ogProduct = /product/i.test(m["og:type"] || "") || m["product:price:amount"] || m["og:price:amount"];
  const h1 = plain(firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i), 160);
  const body = plain(firstMatch(html, /<main[^>]*>([\s\S]*?)<\/main>/i) || firstMatch(html, /<body[^>]*>([\s\S]*)<\/body>/i) || html, 20000);
  const near = h1 ? body.slice(Math.max(0, body.indexOf(h1)), body.indexOf(h1) + 1500) : body.slice(0, 3000);
  const pr = m["product:price:amount"] || m["og:price:amount"] ? { price: num(m["product:price:amount"] || m["og:price:amount"]), currency: m["product:price:currency"] || m["og:price:currency"] } : priceIn(near);
  const itemprop = firstMatch(html, /itemprop=["']price["'][^>]*content=["']([^"']+)/i);
  const price = pr?.price ?? num(itemprop);
  if (!ogProduct && !(h1 && price != null && looksLikeProductUrl(url))) return { items: [], links };
  const pageImgs = [...html.matchAll(/<img\s[^>]*?(?:data-src|src)\s*=\s*["']([^"']+)["']/gi)].map((x) => x[1]);
  const it = item({
    title: m["og:title"] || h1 || plain(firstMatch(html, /<title[^>]*>([\s\S]*?)<\/title>/i)),
    price, currency: pr?.currency, unit: unitIn(near),
    description: m["og:description"] || m.description, images: imgs([m["og:image"] || [], m["og:image:secure_url"] || [], pageImgs.slice(0, 12)], url), url
  });
  return { items: it ? [it] : [], links };
}
const PRODUCT_PATH = /\/(products?|items?|shop|store|rentals?|rent|equipment|catalog(ue)?|collections\/[^/]+\/products|p|listing|services?|packages?|offers|locations?|venues?|vehicles?|cameras?|منتج|منتجات|باقات|مواقع)\/[^/?#]+/i;
const looksLikeProductUrl = (u) => { try { return PRODUCT_PATH.test(decodeURIComponent(new URL(u).pathname)); } catch { return false; } };
const LIST_PATH = /\/(packages?|pricing|prices|price-list|rates|rentals?|equipment|products|services|locations|venues|catalog(ue)?|fleet|vehicles|الأسعار|باقات|الباقات|خدماتنا)\/?$/i;
const looksLikeList = (u) => { try { return LIST_PATH.test(decodeURIComponent(new URL(u).pathname)); } catch { return false; } };
const SKIP_PATH = /\/(cart|checkout|account|login|signin|register|my-account|wishlist|compare|wp-admin|wp-login|feed|tag|author|search|privacy|terms|policies|blogs?|news|contact|about|faq)(\/|$)|\.(jpe?g|png|gif|webp|svg|pdf|zip|mp4|mp3|css|js|xml|ico)(\?|$)|[?&](add-to-cart|sort|orderby|filter|page)=/i;
function pageLinks(html, base) {
  const out = [];
  for (const m of html.matchAll(/<a\s[^>]*href\s*=\s*["']([^"'#][^"']*)["']/gi)) { const u = absUrl(m[1], base); if (u && sameSite(u, base) && !SKIP_PATH.test(u)) out.push(cleanUrl(u)); }
  return out;
}
function dedupe(list) {
  const seen = new Set();
  return list.filter((x) => { const k = (x.url || "") + "|" + x.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
async function sitemapUrls(origin, robots, deadline) {
  const roots = [...new Set([...robots.sitemaps.filter((s) => sameSite(s, origin)), `${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`])];
  const pages = []; const seen = new Set(); const todo = roots.slice(0, 4);
  while (todo.length && Date.now() < deadline && seen.size < 8 && pages.length < 2000) {
    const sm = todo.shift(); if (seen.has(sm)) continue; seen.add(sm);
    if (!allowed(robots, sm)) continue;
    const r = await get(sm, { accept: "application/xml,text/xml;q=0.9,*/*;q=0.5" });
    if (!r || r.status !== 200) continue;
    const locs = [...r.text.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+?)(?:\]\]>)?\s*<\/loc>/gi)].map((m) => decode(m[1]));
    if (/<sitemapindex/i.test(r.text)) {
      const kids = locs.filter((l) => sameSite(l, origin));
      todo.unshift(...kids.filter((l) => /product|item|rental|shop|catalog/i.test(l)));
      if (!kids.some((l) => /product|item|rental|shop|catalog/i.test(l))) todo.push(...kids.filter((l) => !/post|page|blog|news|author|tag|categor/i.test(l)).slice(0, 3));
    } else pages.push(...locs.filter((l) => sameSite(l, origin)));
    await sleep(DELAY_MS);
  }
  const prod = pages.filter(looksLikeProductUrl);
  return (prod.length ? [...pages.filter(looksLikeList), ...prod] : pages).filter((u) => !SKIP_PATH.test(u)).map(cleanUrl);
}

/* ---------- one step of a scan ---------- */
/* state: { start, origin, phase: "detect"|"shopify"|"woo"|"crawl", page, queue[], done[], pages, currency } */
export async function scanStep(input, cursor, { budgetMs = STEP_MS } = {}) {
  const deadline = Date.now() + budgetMs;
  let st = cursor && typeof cursor === "object" ? cursor : null;
  const start = await checkUrl(st?.start || input);
  const origin = start.origin;
  if (!st || st.origin !== origin) st = { start: start.href, origin, phase: "detect", page: 1, queue: [], done: [], pages: 0, currency: null, source: null };
  st.queue = (Array.isArray(st.queue) ? st.queue : []).filter((u) => typeof u === "string" && sameSite(u, origin)).slice(0, MAX_QUEUE);
  st.done = (Array.isArray(st.done) ? st.done : []).filter((u) => typeof u === "string").slice(-MAX_QUEUE);
  const items = []; const log = [];

  const rob = await get(`${origin}/robots.txt`, { accept: "text/plain" });
  const robots = parseRobots(rob && rob.status === 200 ? rob.text : "");
  if (!allowed(robots, start.href)) throw new ScanError("robots", "This website asks automated tools not to read it, so we can't import from it. Upload a CSV file instead.");

  if (st.phase === "detect") {
    if (allowed(robots, `${origin}/products.json`)) {
      const first = await shopifyPage(origin, 1);
      if (first && first.length) { st.phase = "shopify"; st.source = "Shopify store"; st.currency = await shopifyCurrency(origin); items.push(...first); st.page = 2; log.push(`Shopify store: ${first.length} products on page 1`); if (first.length < 250) st.phase = "end"; }
    }
    if (st.phase === "detect" && allowed(robots, `${origin}/wp-json/wc/store/v1/products`)) {
      const first = await wooPage(origin, 1);
      if (first && first.length) { st.phase = "woo"; st.source = "WooCommerce store"; items.push(...first); st.page = 2; log.push(`WooCommerce store: ${first.length} products on page 1`); if (first.length < 100) st.phase = "end"; }
    }
    if (st.phase === "detect") {
      st.phase = "crawl"; st.source = "Website pages";
      const entry = await get(start.href);
      if (!entry || entry.status !== 200) throw new ScanError("unreachable", `We couldn't open ${start.host} (${entry ? "error " + entry.status : "no answer"}). Check the address, or try again later.`);
      st.pages++; st.done.push(cleanUrl(start.href));
      const p = readPage(entry.text, entry.url); items.push(...p.items);
      const fromPage = [...p.links.filter(Boolean), ...pageLinks(entry.text, entry.url)];
      const prodFirst = (l) => [...l.filter(looksLikeProductUrl), ...l.filter((u) => !looksLikeProductUrl(u))];
      st.queue = [...new Set(prodFirst(fromPage))].filter((u) => !st.done.includes(u)).slice(0, MAX_QUEUE);
      st.phase = "sitemap";
    }
  }
  if (st.phase === "sitemap") {
    const fromMap = await sitemapUrls(origin, robots, Math.max(deadline - 2500, Date.now() + 6000));
    st.queue = [...new Set([...[...st.queue, ...fromMap].filter(looksLikeList), ...st.queue.filter(looksLikeProductUrl), ...fromMap, ...st.queue])].filter((u) => !st.done.includes(u)).slice(0, MAX_QUEUE);
    st.phase = "crawl";
    log.push(`Website read: ${st.queue.length} pages to check${fromMap.length ? ` (${fromMap.length} from the sitemap)` : ""}`);
  }

  while (Date.now() < deadline - 1500 && (st.phase === "shopify" || st.phase === "woo")) {
    await sleep(DELAY_MS);
    const batch = st.phase === "shopify" ? await shopifyPage(origin, st.page) : await wooPage(origin, st.page);
    if (!batch || !batch.length || st.page > 20) { st.phase = "end"; break; }
    items.push(...batch); log.push(`Page ${st.page}: ${batch.length} products`); st.page++;
    if (batch.length < (st.phase === "shopify" ? 250 : 100)) st.phase = "end";
  }

  while (st.phase === "crawl" && Date.now() < deadline - 2500) {
    if (!st.queue.length || st.pages >= MAX_PAGES) { st.phase = "end"; break; }
    const u = st.queue.shift(); if (st.done.includes(u)) continue;
    st.done.push(u);
    if (!allowed(robots, u)) continue;
    await sleep(DELAY_MS);
    const r = await get(u); st.pages++;
    if (!r || r.status !== 200 || !/html/i.test(r.type)) continue;
    const p = readPage(r.text, r.url); items.push(...p.items);
    if (!p.items.length || looksLikeProductUrl(u) === false) {
      const more = [...p.links.filter(Boolean), ...pageLinks(r.text, r.url)].filter((x) => !st.done.includes(x) && !st.queue.includes(x));
      st.queue.push(...more.filter(looksLikeProductUrl)); st.queue = st.queue.slice(0, MAX_QUEUE);
    }
  }
  if (st.phase === "crawl") log.push(`Checked ${st.pages} pages so far`);

  const out = dedupe(items).slice(0, MAX_ITEMS).map((x) => ({ ...x, currency: x.currency || st.currency }));
  const done = st.phase === "end";
  return { items: out, done, source: st.source, pages: st.pages, left: done ? 0 : st.phase === "crawl" ? Math.min(st.queue.length, MAX_PAGES - st.pages) : null, log, cursor: done ? null : st };
}
