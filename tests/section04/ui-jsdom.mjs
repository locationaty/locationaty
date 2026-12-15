// Section 04 screens (OC-401 to OC-408) in demo mode, run in jsdom because Chromium can't be
// downloaded in some build containers. Usage, from tests/:  npm i --no-save jsdom && node section04/ui-jsdom.mjs
// It loads locationati/index.html with every script inlined and walks the flows a person would.
import { JSDOM, VirtualConsole } from "jsdom";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "../../locationati");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdom: " + (e.message || e)));
vc.on("error", (...a) => errors.push("console: " + a.join(" ")));
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
html = html.replace(/<script src="https?:[^"]+"><\/script>/g, "");
html = html.replace(/<script src="js\/config\.js"><\/script>/, `<script>window.LOC_SUPABASE = { url: "", anonKey: "" };</script>`);
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(ROOT, f), "utf8").replace(/<\/script/gi, "<\\/script")}\n//# sourceURL=${f}</script>`);
const NAMES = [...new Set(fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js")).flatMap((f) => [...fs.readFileSync(path.join(ROOT, "js", f), "utf8").matchAll(/name="([a-z_]+)"/g)].map((m) => m[1])))];
const dom = new JSDOM(html, { url: "http://localhost/index.html#/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    for (const n of NAMES) Object.defineProperty(w.HTMLFormElement.prototype, n, { configurable: true, get() { return this.elements.namedItem(n) || undefined; } });
    w.scrollTo = () => {}; w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }; w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
    w.open = () => null; w.URL.createObjectURL = () => "blob:http://localhost/demo"; w.localStorage.clear();
  } });
const w = dom.window;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => w.document.querySelector(s);
const go = async (h) => { w.location.hash = h.replace(/^#/, ""); w.dispatchEvent(new w.HashChangeEvent("hashchange")); await sleep(80); };
const text = () => ($("#view") || {}).textContent || "";
const toast = () => ($("#toast") || {}).textContent || "";
const fire = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));
const setVal = (el, v) => { el.value = v; fire(el, "input"); fire(el, "change"); };
const click = async (sel) => { const el = typeof sel === "string" ? $(sel) : sel; if (!el) throw new Error("no element " + sel); el.click(); await sleep(80); };
const submit = async (f) => { f.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await sleep(120); };
const setFile = (input, name, type) => { const f = new w.File(["%PDF-1.4 demo"], name, { type }); Object.defineProperty(input, "files", { configurable: true, value: [f] }); fire(input, "change"); };
const rows = (t) => JSON.parse(w.localStorage.getItem("oc_db_v1_" + t) || "[]");
const res = []; const ok = (c, m) => { res.push([!!c, m]); console.log(`${c ? "PASS" : "FAIL"} · ${m}`); };
const asStaff = async () => { w.MARKET.api.signIn(null); };
const asSupplier = async (vid) => { w.MARKET.api.signIn(vid); };

await sleep(300);

// ---------- OC-402: only verified, active suppliers can be offered a job ----------
const vs = w.MARKET.api.getVendors(); vs.find((v) => v.id === "V-104").verified = false; w.MARKET.api.saveVendors(vs);
await go("#/ops/projects/PRJ-102?line=PL-6");
// PL-6 needs a cost and a confirmed project before it can be offered: confirm the project in storage.
w.DB.update("projects", "PRJ-102", { status: "confirmed" }); w.DB.update("project_lines", "PL-6", { supplier_cost: 900, sell_price: 1200 });
await go("#/ops/projects/PRJ-102");
await click('[data-to="offered"][data-l="PL-6"]');
ok(/isn't verified/.test(toast()) && w.DB.get("project_lines", "PL-6").status === "draft", "OC-402 a job can't be offered to an unverified supplier");

// ---------- OC-401: documents, review decisions, approval needs the required documents ----------
await asSupplier("V-104");
await go("#/portal/verification");
ok(/Verification/.test(text()) && /Still needed/.test(text()), "OC-401 the supplier sees which required documents are missing");
setFile($('[data-up="0"]'), "istimara.pdf", "application/pdf"); await sleep(150);
setFile($('[data-up="0"]'), "istimara-v2.pdf", "application/pdf"); await sleep(150);
ok(rows("supplier_documents").filter((d) => d.vendor_id === "V-104" && d.doc_index === 0).map((d) => d.version).sort().join(",") === "1,2", "OC-401 a replacement upload is kept as version 2, version 1 stays");
await go("#/ops/verification?v=V-104");
await click('[data-dec="approved"]');
ok(/required documents first/.test(toast()), "OC-401 approval is refused while a required document (insurance) is missing");
await click('[data-dec="changes_requested"]');
ok(/note/.test(toast()), "OC-401 asking for changes needs a note for the supplier");
setVal($("#verDec").note, "Please upload valid insurance");
await click('[data-dec="changes_requested"]');
ok(w.VERIFICATION.status(w.MARKET.api.vendorOf("V-104")) === "changes_requested", "OC-401 review status shows changes requested");
setVal($("#verDec").note, "Insurance original seen at the office, 15 Dec");
await click('[data-offline="1"]');
await click('[data-dec="approved"]');
const v104 = w.MARKET.api.vendorOf("V-104");
ok(v104.verified && w.VERIFICATION.status(v104) === "approved", "OC-401 an admin approves once the documents are on file, and the supplier is verified");
ok(rows("vendor_reviews").filter((r) => r.vendor_id === "V-104").length === 2, "OC-401 each decision is kept with its note and time");
await asSupplier("V-104"); await go("#/portal/verification");
ok(/Verified/.test(text()) && /Please upload valid insurance/.test(text()), "OC-401 the supplier sees the decision history and notes");

// ---------- OC-403 / OC-408: reassignment keeps the original assignment ----------
await asStaff();
await go("#/ops/projects/PRJ-101");
ok(!!$('[data-reassign="PL-1"]'), "OC-403 an accepted job has a Reassign action");
await click('[data-reassign="PL-1"]');
const ra = $("#raF");
setVal(ra.kind, "custom"); setVal(ra.vendor_id, "V-102"); setVal(ra.description, "Replacement vanity caravan"); setVal(ra.cost, "4000");
await submit(ra);
ok(/Say why/.test(text()) || ra.reason.closest(".field").classList.contains("invalid"), "OC-408 a reassignment needs a reason");
setVal(ra.reason, "Caravan broke down on the way");
await submit(ra); await sleep(150);
const pl1 = w.DB.get("project_lines", "PL-1"); const rep = pl1.reassigned_to && w.DB.get("project_lines", pl1.reassigned_to);
ok(pl1.status === "cancelled" && pl1.cancel_reason === "Caravan broke down on the way" && pl1.item_id === "ITM-4001", "OC-408 the original job is kept, cancelled with the reason and its listing");
ok(rep && rep.status === "draft" && rep.replaces_line === "PL-1" && rep.vendor_id === "V-102" && rep.starts_at === pl1.starts_at && +rep.supplier_cost === 4000, "OC-408 the replacement is a linked draft with the same dates and the agreed cost");
ok(w.DB.all("job_messages").some((m) => m.line_id === "PL-1"), "OC-408 the original job's messages are kept");
ok(rows("notifications").some((n) => n.vendor_id === "V-104" && n.line_id === "PL-1" && n.kind === "job_update"), "OC-408 the original supplier is told the job was cancelled");
await go(`#/ops/projects/PRJ-101?line=PL-1`);
ok(/Reassigned/.test(text()) && /Open the replacement/.test(text()), "OC-404 the original job's history shows the reassignment and links to the replacement");
await asSupplier("V-104"); await go("#/portal/jobs/PL-1");
ok(/This job was cancelled/.test(text()) && /another supplier/.test(text()), "OC-408 the original supplier sees the job was moved, with their history");

// ---------- OC-405: files, versions, revision, final approval ----------
await asSupplier("V-101");
w.DB.update("project_lines", "PL-2", { status: "accepted", responded_at: new Date().toISOString() });
await go("#/portal/jobs/PL-2");
let ff = $("#jobFileF");
ok(!!ff, "OC-405 the supplier can upload files on an accepted job");
setVal(ff.title, "Lens test chart"); setFile(ff.file, "chart.pdf", "application/pdf"); await submit(ff); await sleep(150);
await asStaff(); await go("#/ops/projects/PRJ-101?line=PL-2");
const f1 = rows("job_files").find((f) => f.line_id === "PL-2");
await click(`[data-frev="${f1.id}"]`);
ok(/Say what needs to change/.test(toast()), "OC-405 a revision request needs a note");
setVal($(`[data-fnote="${f1.id}"]`), "Add the focal lengths");
await click(`[data-frev="${f1.id}"]`);
ok(w.DB.get("job_files", f1.id).status === "changes_requested" && rows("notifications").some((n) => n.line_id === "PL-2" && /Revision requested/.test(n.body)), "OC-405 the supplier is told what to revise");
await asSupplier("V-101"); await go("#/portal/jobs/PL-2");
ff = $("#jobFileF"); setVal(ff.title, "Lens test chart"); setFile(ff.file, "chart-v2.pdf", "application/pdf"); await submit(ff); await sleep(150);
const f2 = rows("job_files").find((f) => f.line_id === "PL-2" && f.version === 2);
ok(!!f2 && w.DB.get("job_files", f1.id).status === "changes_requested", "OC-405 the new upload is version 2 and version 1 is kept");
await asStaff(); await go("#/ops/projects/PRJ-101?line=PL-2");
await click(`[data-fok="${f2.id}"]`);
ok(w.DB.get("job_files", f2.id).status === "approved", "OC-405 One Click approves the final version");
await asSupplier("V-101"); await go("#/portal/jobs/PL-2");
ff = $("#jobFileF"); setVal(ff.title, "Lens test chart"); setFile(ff.file, "chart-v3.pdf", "application/pdf"); await submit(ff);
ok(/final version was approved/.test(toast()), "OC-405 no new version after final approval");

// ---------- OC-407 / OC-408: declines and supplier messages reach Ops ----------
w.DB.update("project_lines", "PL-2", { status: "offered", responded_at: null });
await go("#/portal/jobs/PL-2");
setVal($("#jobAns").reason, "Camera booked elsewhere");
await click('#jobAns [data-ans="0"]');
ok(rows("ops_alerts").some((a) => a.line_id === "PL-2" && a.kind === "declined" && a.staff_id === "ST-noura"), "OC-408 a decline alerts the project's owner");
const mf = $("#msgJobF"); setVal(mf.body, "Can we swap to the Mini LF body?"); await submit(mf); await sleep(50);
ok(rows("ops_alerts").some((a) => a.line_id === "PL-2" && a.kind === "message"), "OC-407 a supplier message reaches Ops as an alert");
await asStaff(); await go("#/ops/field");
await sleep(150);
ok(/Declined — find a replacement/.test(text()) && /Supplier message/.test(text()), "OC-407 the Field board shows both alerts with readable labels");

const bad = errors.filter((e) => !/Not implemented|Could not load|navigation/.test(e));
ok(!bad.length, "no script errors" + (bad.length ? ": " + bad.slice(0, 3).join(" | ") : ""));
const fails = res.filter(([c]) => !c).length;
console.log(`\n${res.length - fails} of ${res.length} checks passed`);
process.exit(fails ? 1 : 0);
