// Supplier portal changes from the test feedback, in demo mode, in jsdom (Chromium can't always be downloaded
// in build containers). Usage, from tests/:  npm i --no-save jsdom && node supplier-portal/ui-jsdom.mjs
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
const NAMES = [...new Set([...fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js")).flatMap((f) => [...fs.readFileSync(path.join(ROOT, "js", f), "utf8").matchAll(/name="([A-Za-z_][A-Za-z0-9_]*)"/g)].map((m) => m[1])),
  ...["fee_", "rev_"].flatMap((p) => ["cameras", "production", "casting", "crew", "vehicles"].map((k) => p + k))])];   // the last ones are built in templates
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
const api = w.MARKET.api;
const navText = () => [...w.document.querySelectorAll(".pt-nav a")].map((a) => a.textContent.trim());

// ---------- Setup guide: supplier-only, no role tabs ----------
await asSupplier("V-101");
await go("#/portal/setup?step=how");
let t = text();
ok(!/Everyone/.test(t) && !w.document.querySelector("[data-role]"), "the setup guide has no Everyone / Producer / Supplier / LOCATIONATY tabs");
ok(/Your part of a booking/.test(t) && /Documents we need/.test(t) && /What to upload/.test(t) && /Commercial registration/.test(t), "the setup guide explains the supplier's part, the documents and what to upload");
ok(!/Producer|producer's part/i.test([...w.document.querySelectorAll(".sg-steps li")].map((l) => l.textContent).join(" ")), "the guide's steps are only the supplier's steps");

// ---------- My items holds Add and Import; the sidebar is shorter ----------
await go("#/portal/items");
const nav = navText();
ok(!nav.some((n) => /^Add |^Import/.test(n)), "the sidebar no longer has separate Add item and Import entries");
ok(nav.some((n) => /^My items/.test(n)) && !!w.document.querySelector('.pt-head-act a[href="#/portal/item/new"]') && !!w.document.querySelector('.pt-head-act a[href="#/portal/import"]'), "My items has the Add and Import buttons inside it");
await go("#/portal/item/new");
ok(w.document.querySelector('.pt-nav a.on')?.textContent.includes("My items"), "while adding an item, My items stays highlighted");
const before = api.getItems().filter((i) => i.vendor === "V-101").length;

// ---------- Requests: only theirs, Available with a price, or Not available ----------
const reqs = api.getReqs();
const mineNew = reqs.filter((r) => r.vendor === "V-101" && r.status === "New");
const others = reqs.filter((r) => r.vendor !== "V-101");
await go("#/portal/requests");
t = text();
ok(mineNew.length > 0 && w.document.querySelectorAll(".pt-req[data-ref]").length === mineNew.length, `the supplier sees only their own requests waiting (${mineNew.length})`);
ok(others.every((r) => !t.includes(r.ref)), "no other supplier's request shows");
const ref = mineNew[0].ref;
await click(`[data-avail="${ref}"]`);
const card = w.document.querySelector(`.pt-req[data-ref="${ref}"]`);
ok(!card.querySelector(".pt-req-ans").hidden, "Available opens a short form for the price and a note");
setVal(card.querySelector("[data-q]"), "-3"); await click(card.querySelector("[data-ans]"));
ok(card.querySelector("[data-q]").closest(".field").classList.contains("invalid"), "a negative price is refused");
setVal(card.querySelector("[data-q]"), "4200"); setVal(card.querySelector("[data-n]"), "Can deliver the day before");
await click(card.querySelector("[data-ans]")); await sleep(500);
let r1 = api.getReqs().find((r) => r.ref === ref);
ok(r1.status === "Accepted" && r1.available === true && r1.quote === 4200 && r1.answerNote === "Can deliver the day before", "Available saves the status, the price and the note");
const lead = w.A ? w.A.getLeads().find((l) => l.ref === ref) : null;
ok(!lead || /4,200|4200/.test(lead.next), "Ops' lead shows the supplier's price as the next step");
if (mineNew[1]) {
  await go("#/portal/requests");
  await click(`[data-req="${mineNew[1].ref}"][data-to="Declined"]`); await sleep(500);
  const r2 = api.getReqs().find((r) => r.ref === mineNew[1].ref);
  ok(r2.status === "Declined" && r2.available === false && r2.quote === null, "Not available saves the answer with no price");
}
await go("#/portal/requests?tab=answered");
ok(/4,200|4200/.test(text()) && /Can deliver the day before/.test(text()), "answered requests show what the supplier sent");

// ---------- Team & roles: limit of 5, contact LOCATIONATY to raise it ----------
await go("#/portal/team");
ok(/of 5/.test(text()), "the team page shows the limit (x of 5)");
for (let i = 0; i < 7; i++) {
  const f = w.document.querySelector("#invForm"); if (!f) break;
  setVal(f.querySelector('[name="name"]'), "Person " + i); setVal(f.querySelector('[name="email"]'), `p${i}@najd.example`);
  f.querySelector('[name="role"]').value = i % 2 ? "Staff" : "Manager";
  await click(f.querySelector("[data-invite]"));
}
const vt = api.vendorOf("V-101");
ok((vt.team || []).filter((m) => m.status !== "Removed").length === 5, "the owner can't invite more than 5 people");
ok(!w.document.querySelector("#invForm") && /contact LOCATIONATY/i.test(text()), "at the limit, the invite form is replaced by how to get more places");
ok(!/Owner<\/option>/.test(w.document.querySelector("#teamBox").innerHTML), "only Manager or Staff can be invited");

// ---------- Ops raises the limit ----------
await asStaff();
await go("#/ops/market");
const tl = w.document.querySelector('[data-vteam="V-101"]');
ok(!!tl && tl.value === "5", "Ops → Marketplace shows each supplier's team limit");
if (tl) { setVal(tl, "8"); await sleep(100); }
ok(api.vendorOf("V-101").team_limit === 8, "Ops raises the team limit to 8");
await go("#/ops/requests");
const recent = text();
ok(/supplier quoted/.test(recent) || /Available/.test(recent), "Ops sees the supplier's answer in Requests");
await asSupplier("V-101");
await go("#/portal/team");
ok(/5 of 8/.test(text()) && !!w.document.querySelector("#invForm"), "after Ops raises it, the owner can invite again (5 of 8)");

// ---------- Team members (live site only): a stand-in live backend that serves the demo data ----------
// The database enforces all of this (tests/supplier-portal/test_supplier_portal.sql); these checks cover the screens.
const store = { vendors: api.getVendors(), items: api.getItems(), reqs: api.getReqs() };
let who = null, inserted = [];
const fakeClient = { from: (table) => {
  const q = { _t: table, select() { return q; }, eq() { return q; }, order() { return Promise.resolve({ data: table === "vendor_members" ? inserted : [], error: null }); },
    insert(row) { if (inserted.filter((m) => m.status !== "removed").length >= (store.vendors.find((v) => v.id === row.vendor_id).team_limit ?? 5)) return Promise.resolve({ error: { message: "Your team is at its limit of 5 people. Contact LOCATIONATY to raise it." } }); inserted.push({ id: "m" + inserted.length, status: "invited", created_at: "", ...row }); return Promise.resolve({ error: null }); },
    update() { return q; } };
  return q; } };
w.LIVE = { enabled: true, client: fakeClient, get: (k) => JSON.parse(JSON.stringify(store[k])), save: (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); return true; },
  me: () => who, user: () => (who ? { email: who.email || "x@y.z" } : null), isAdmin: () => false, settings: () => null, flags: () => ({}), saveSettings: () => true,
  safeError: (e) => e.message, takeNotice: () => "", actAs() {}, bumpViews() {}, signOut: async () => {} };
const asMember = (role) => { who = { ...store.vendors.find((v) => v.id === "V-101"), member: true, role, name: "Sara Member", email: "sara@najd.example" }; };
asMember("Manager");
await go("#/portal");
ok(w.location.hash === "#/portal/items", "a manager opening the portal lands on My items");
ok(JSON.stringify(navText().map((n) => n.replace(/\d+$/, ""))) === JSON.stringify(["My items", "Requests"]), "a manager's sidebar has only My items and Requests");
for (const sec of ["team", "profile", "setup", "payouts", "jobs", "verification", ""]) {
  await go("#/portal/" + sec);
  if (!/^#\/portal\/(items|requests)/.test(w.location.hash)) { ok(false, `a manager is sent away from #/portal/${sec} (got ${w.location.hash})`); break; }
}
ok(true, "a manager can't open the team, profile, setup, payouts, jobs or verification pages");
await go("#/portal/requests?tab=waiting");
ok(/Booking requests/.test(text()) && (!!w.document.querySelector("[data-avail]") || /Nothing waiting/.test(text())), "a manager can open and answer requests");
asMember("Staff");
await go("#/portal/items");
ok(w.location.hash === "#/portal/requests", "staff are sent from My items to Requests");
ok(JSON.stringify(navText().map((n) => n.replace(/\d+$/, ""))) === JSON.stringify(["Requests"]), "staff see only Requests");
await go("#/portal/item/new");
ok(w.location.hash === "#/portal/requests", "staff can't open Add item");
const st = store.reqs; st.push({ ref: "MKT-TEAM-1", item: store.items.find((i) => i.vendor === "V-101").id, vendor: "V-101", status: "New", from: "2027-02-01", qty: 1, name: "Client" });
await go("#/portal/requests?tab=waiting");
await click('[data-avail="MKT-TEAM-1"]');
const sc = w.document.querySelector('.pt-req[data-ref="MKT-TEAM-1"]');
ok(sc && !sc.querySelector("[data-q]") && /owner or a manager adds the price/.test(sc.textContent), "staff confirm availability without a price field");
await click(sc.querySelector("[data-ans]")); await sleep(500);
ok(store.reqs.find((r) => r.ref === "MKT-TEAM-1").status === "Accepted", "staff can mark a request available");
// The owner, live: the team comes from the database, and the database's limit message shows.
who = { ...store.vendors.find((v) => v.id === "V-101"), team_limit: 1 }; store.vendors.find((v) => v.id === "V-101").team_limit = 1;
await go("#/portal/team"); await sleep(100);
let f = w.document.querySelector("#invForm");
setVal(f.querySelector('[name="name"]'), "Ali"); setVal(f.querySelector('[name="email"]'), "ali@najd.example"); await click(f.querySelector("[data-invite]")); await sleep(100);
ok(inserted.length === 1 && inserted[0].email === "ali@najd.example" && /1 of 1/.test(text()), "live: the owner's invite is saved to the team table and counts toward the limit");
ok(!w.document.querySelector("#invForm") && /contact LOCATIONATY/i.test(text()), "live: at the limit the invite form is replaced");
await go("#/portal/join");
ok(!!w.document.querySelector("#joinForm") && /Invited email/.test(text()), "live: invited people have a Join your team page");
w.LIVE = undefined;

const errs = errors.filter((e) => !/Not implemented: (navigation|window.scrollTo|HTMLCanvasElement)/.test(e));
ok(errs.length === 0, "no script errors" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
const bad = res.filter(([c]) => !c);
console.log(`\n${res.length - bad.length} of ${res.length} checks passed`);
process.exit(bad.length ? 1 : 0);
