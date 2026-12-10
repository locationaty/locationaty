/* POST /api/scan-products  { url, cursor? }  →  { items, done, cursor, source, pages, left, log }
   Used by Supplier studio → Import from website. See _scan/core.mjs for how a site is read.
   The page calls again with the returned cursor until done is true. */
import { scanStep, ScanError } from "./_scan/core.mjs";

const hits = new Map();   // best-effort limit per visitor (per server instance)
const LIMIT = 40, WINDOW = 10 * 60e3;
function limited(ip) {
  const now = Date.now(); const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "POST") { res.statusCode = 405; res.setHeader("Allow", "POST"); return res.end(JSON.stringify({ error: "Use POST." })); }
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (limited(ip)) { res.statusCode = 429; return res.end(JSON.stringify({ error: "Too many scans in a short time. Wait a few minutes and try again.", code: "rate" })); }
  let body = req.body;
  if (body == null || typeof body === "string") {
    try {
      if (body == null) { let raw = ""; for await (const c of req) { raw += c; if (raw.length > 200_000) throw new Error("big"); } body = raw; }
      body = JSON.parse(body || "{}");
    } catch { res.statusCode = 400; return res.end(JSON.stringify({ error: "Send JSON: { url }." })); }
  }
  if (!body || typeof body.url !== "string" || !body.url.trim()) { res.statusCode = 400; return res.end(JSON.stringify({ error: "Enter your website address.", code: "bad_url" })); }
  try {
    const out = await scanStep(body.url, body.cursor || null);
    res.statusCode = 200; res.end(JSON.stringify(out));
  } catch (e) {
    const known = e instanceof ScanError;
    res.statusCode = known ? 422 : 500;
    res.end(JSON.stringify({ error: known ? e.message : "The scan stopped unexpectedly. Try again, or upload a CSV file.", code: known ? e.code : "error" }));
    if (!known) console.error("scan-products", e);
  }
}
