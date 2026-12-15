// Section 06 browser checks in jsdom (no Chromium can be downloaded in this container).
// Usage: cd tests && npm install jsdom@24 && node section06/ui.mjs <demo-mode copy of locationati>
import { JSDOM, VirtualConsole } from "jsdom";
import fs from "node:fs";
import path from "node:path";
const ROOT = process.argv[2];
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { const m = String(e.message || e) + " " + String((e.detail && e.detail.stack) || ""); if (/getContext|canvas|reading .translate./.test(m)) return; errors.push("jsdom: " + (e.message || e)); });
vc.on("error", (...a) => errors.push("console: " + a.join(" ")));
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
html = html.replace(/<script src="https?:[^"]+"><\/script>/g, "");
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(ROOT, f), "utf8").replace(/<\/script/gi, "<\\/script")}\n//# sourceURL=${f}</script>`);
const NAMES = [...new Set([...fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js")).flatMap((f) => [...fs.readFileSync(path.join(ROOT, "js", f), "utf8").matchAll(/name="([a-z_]+)"/g)].map((m) => m[1]))])];
const dom = new JSDOM(html, { url: "http://localhost/index.html#/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) { for (const n of NAMES) Object.defineProperty(w.HTMLFormElement.prototype, n, { configurable: true, get() { const el = this.elements.namedItem(n); return el || undefined; } }); w.scrollTo = () => {}; w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }; w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} }; w.open = () => null; w.localStorage.clear(); } });
const w = dom.window;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => w.document.querySelector(s);
const $$ = (s) => [...w.document.querySelectorAll(s)];
const go = async (h) => { w.location.hash = h.replace(/^#/, ""); w.dispatchEvent(new w.HashChangeEvent("hashchange")); await sleep(60); };
const text = () => ($("#view") || {}).textContent || "";
const toast = () => ($("#toast") || {}).textContent || "";
const fire = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));
const setVal = (sel, v) => { const el = typeof sel === "string" ? $(sel) : sel; el.value = v; fire(el, "input"); fire(el, "change"); };
const click = (sel) => { const el = typeof sel === "string" ? $(sel) : sel; if (!el) throw new Error("no element " + sel); el.click(); };
const submit = (sel) => { const f = $(sel); f.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); };
const check = (el, on) => { el.checked = on; fire(el, "change"); };
const res = []; const ok = (c, m) => { res.push([!!c, m]); console.log(`${c ? "PASS" : "FAIL"} · ${m}`); };


w.localStorage.clear();
w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
let downloaded = null; const origClick = w.HTMLAnchorElement.prototype.click;
w.HTMLAnchorElement.prototype.click = function () { if (this.download) { downloaded = this.download; return; } return origClick.call(this); };
const OrigBlob = w.Blob; let lastBlob = ""; w.Blob = class extends OrigBlob { constructor(parts, o) { super(parts, o); lastBlob = parts.join(""); } };

await go("#/ops/finance"); await sleep(300);
ok(text().includes("Revenue, cost and margin"), "OC-603 Finance page shows the revenue, cost and margin report");
const I = w.INVOICES;
const t = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const rows = I.demoReport("2000-01-01", "2100-01-01");
ok(rows.length > 0, `OC-603 report has project rows (${rows.length})`);
ok(rows.every((r) => Math.abs(r.margin - (r.invoiced_net - r.supplier_cost)) < 0.01), "OC-607 every row: margin = invoiced net − supplier cost");
const narrow = I.demoReport(t, t);
ok(narrow.every((r) => r.first_day === t), "OC-607 date filter keeps only projects starting in the dates");
const f = $("#repF"); setVal(f.querySelector("[name=from]"), "2000-01-01"); setVal(f.querySelector("[name=to]"), "2100-01-01"); submit("#repF"); await sleep(150);
const foot = ($("#finRep tfoot") || {}).textContent || "";
const sumNet = rows.reduce((a, r) => a + r.invoiced_net, 0);
ok(foot.includes("Total") && foot.includes(sumNet.toLocaleString("en-US")), `OC-607 report total shows the sum of rows (SAR ${sumNet.toLocaleString("en-US")})`);
click("#repCsv"); await sleep(150);
ok(downloaded && /^finance-2000-01-01-to-2100-01-01\.csv$/.test(downloaded) && lastBlob.split("\r\n").length === rows.length + 1, `OC-603 admin download gives a CSV with every row (${downloaded})`);
ok(I.csvCell("=HYPERLINK(\"x\")") === "\"'=HYPERLINK(\"\"x\"\")\"" && I.csvCell("-5") === "\"'-5\"" && I.csvCell("Sadu") === "\"Sadu\"", "OC-603 exported cells that start with = + - @ are kept as text (no spreadsheet formulas)");

// OC-601 payment checks in the payment form
const inv = w.DB.all("invoices", (i) => !i.voided_at && I.total(i) > I.paid(i))[0];
ok(inv, `an unpaid demo invoice to test with (${inv && inv.id})`);
ok(I.cannotPay(inv, 1, "card", "").includes("provider's payment reference"), "OC-601 a card payment without a reference is refused");
w.DB.insert("payments", { invoice_id: inv.id, amount: 1, method: "bank_transfer", reference: "TRX-DUP-1", received_on: t, created_at: new Date().toISOString() });
ok(I.cannotPay(inv, 1, "bank_transfer", " trx-dup-1 ").includes("already recorded"), "OC-601 the same reference twice on one invoice is refused");
ok(I.cannotPay(inv, 1, "bank_transfer", "TRX-NEW") === "", "OC-601 a new reference is accepted");

// Walk the main pages for crashes (regression stand-in for the monkey test)
for (const h of ["#/", "#/explore", "#/marketplace", "#/crew", "#/ops", "#/ops/leads", "#/ops/projects", "#/ops/calendar", "#/ops/finance", "#/ops/sourcing", "#/ops/suppliers", "#/portal"]) { await go(h); await sleep(120); }
ok(true, "walked 12 main pages");
ok(!errors.length, "no console or script errors" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));
const failed = res.filter((r) => !r[0]).length;
console.log(`\n${res.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
