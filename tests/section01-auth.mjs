/* Section 01 browser checks for sign-in, dashboards, Ops access, sign-up, concurrency and error messages.
   OC-101  sign-in: bad credentials, logout, password reset (request + #/account/reset), session ending in another tab
   OC-102  dashboard: navigation, counters match their lists, empty / loading / error states
   OC-103  Ops pages need a staff or admin login in live mode; the demo access page shows no admin login
   OC-104  supplier sign-up: required fields, duplicate username / email, ids that can't collide
   OC-107  optimistic concurrency: updates carry the loaded updated_at and a 0-row update is a conflict
   OC-108  database errors are shown as safe messages
   Demo-mode checks run against the site as served. Live-mode checks never touch a real database:
   js/config.js is replaced with a fake URL and the supabase-js CDN script with a fake client below
   (every other request outside BASE_URL is aborted).
   Prints "PASS <id> <what>" / "FAIL <id> <what> — <evidence>" and exits 1 on any FAIL.
   BASE_URL=http://localhost:8111 CHROMIUM_PATH=/tmp/chromium node section01-auth.mjs
   ONLY=101 (or 101,107 …) runs some groups only. */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BASE = (process.env.BASE_URL || "http://localhost:8111").replace(/\/+$/, "");
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (k) => !ONLY.length || ONLY.some((o) => k.startsWith(o) || o.startsWith(k));
const IGNORE = [/fonts\.g/i, /favicon/i, /ERR_BLOCKED_BY_CLIENT/i, /ERR_FAILED/i, /Failed to load resource/i, /net::/i];
const SUPA_CDN = /cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/;

let fails = 0, passes = 0;
const check = (id, what, cond, evidence = "") => {
  if (cond) { passes++; console.log(`PASS ${id} ${what}`); }
  else { fails++; console.log(`FAIL ${id} ${what} — ${evidence || "no detail"}`); }
  return !!cond;
};
const info = (id, what) => console.log(`INFO ${id} ${what}`);
const step = (s) => console.log(`\n== ${s}`);

const exe = process.env.CHROMIUM_PATH;
const launchOpts = { executablePath: exe || undefined, args: exe ? ["--no-sandbox", "--disable-gpu", "--single-process", "--no-zygote", "--headless=new"] : [] };

/* ------------------------------------------------------------------ fake supabase-js */
/* window.__FAKE (set per test before any page script) decides how it behaves:
   users {email: {password, id, admin, staff}}, tables {name: rows[]}, fail {table: true} (reads fail),
   updateZero {table: true} (updates match nothing), errors {"table.op": {message, code}}, rpc {name: value | {error}},
   insertDup {table: count} (that many inserts fail with a duplicate key), resetError, signUpError,
   confirmEmail (sign-up needs a confirmation link), resendError.
   window.__FAKE_LOG records every call. window.__fakeAuth.expire()/recovery() fire auth events. */
const FAKE_SUPABASE = String.raw`(() => {
  const C = window.__FAKE || (window.__FAKE = {});
  C.users = C.users || {}; C.tables = C.tables || {}; C.fail = C.fail || {}; C.updateZero = C.updateZero || {}; C.errors = C.errors || {}; C.rpc = C.rpc || {}; C.insertDup = C.insertDup || {};
  const log = window.__FAKE_LOG = [];
  const listeners = [];
  let session = null;
  try { session = JSON.parse(sessionStorage.getItem("fake_session") || "null"); } catch (e) {}
  const keep = () => { try { sessionStorage.setItem("fake_session", JSON.stringify(session)); } catch (e) {} };
  const emit = (ev) => listeners.slice().forEach((f) => { try { f(ev, session); } catch (e) { console.warn(e); } });
  const userOf = () => session && Object.values(C.users).find((u) => u.id === session.user.id);
  let tick = 0;
  const stamp = () => new Date(Date.UTC(2026, 11, 15, 10, 0, 0) + (++tick) * 1000).toISOString().replace("Z", "") + "123+00:00";
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const KEY = { requests: "ref", settings: "id" };
  const auth = {
    async getSession() { return { data: { session } }; },
    onAuthStateChange(cb) { listeners.push(cb); setTimeout(() => cb("INITIAL_SESSION", session)); return { data: { subscription: { unsubscribe() {} } } }; },
    async signInWithPassword({ email, password }) {
      log.push(["auth.signIn", email]);
      const u = C.users[email];
      if (!u || u.password !== password) return { data: { session: null }, error: { message: "Invalid login credentials", status: 400 } };
      if (u.unconfirmed) return { data: { session: null }, error: { message: "Email not confirmed", code: "email_not_confirmed", status: 400 } };
      session = { user: { id: u.id, email }, access_token: "fake" }; keep(); emit("SIGNED_IN");
      return { data: { session }, error: null };
    },
    async signUp({ email, password, options }) {
      log.push(["auth.signUp", email, options && options.emailRedirectTo]);
      if (C.signUpError) return { data: {}, error: C.signUpError };
      if (C.confirmEmail) {
        if (C.users[email] && !C.users[email].unconfirmed) return { data: { user: { id: "u-stand-in", email, identities: [] }, session: null }, error: null };
        const nid = "u-" + Math.random().toString(36).slice(2, 9);
        C.users[email] = { password, id: nid, unconfirmed: true };
        return { data: { user: { id: nid, email, identities: [{ provider: "email" }] }, session: null }, error: null };
      }
      if (C.users[email]) return { data: {}, error: { message: "User already registered", status: 422 } };
      const id = "u-" + Math.random().toString(36).slice(2, 9);
      C.users[email] = { password, id };
      session = { user: { id, email }, access_token: "fake" }; keep(); emit("SIGNED_IN");
      return { data: { session, user: session.user }, error: null };
    },
    async resend({ type, email, options }) { log.push(["auth.resend", type, email, options && options.emailRedirectTo]); return { data: {}, error: C.resendError || null }; },
    async signOut() { log.push(["auth.signOut"]); session = null; keep(); emit("SIGNED_OUT"); return { error: null }; },
    async resetPasswordForEmail(email, opts) { log.push(["auth.reset", email, opts && opts.redirectTo]); return C.resetError ? { data: null, error: { message: "For security purposes, you can only request this after 60 seconds.", status: 429 } } : { data: {}, error: null }; },
    async updateUser(attrs) { log.push(["auth.updateUser", Object.keys(attrs).join(",")]); if (!session) return { data: {}, error: { message: "Auth session missing!", status: 401 } }; if (C.updateUserError) return { data: {}, error: C.updateUserError }; return { data: { user: session.user }, error: null }; },
    async setSession({ access_token, refresh_token }) {
      log.push(["auth.setSession", !!access_token, !!refresh_token]);
      if (access_token !== "good-token") return { data: { session: null }, error: { message: "Invalid JWT", status: 401 } };
      const u = C.users[C.recoveryEmail] || { id: "u-rec" };
      session = { user: { id: u.id, email: C.recoveryEmail || "rec@fake.test" }, access_token }; keep();
      return { data: { session }, error: null };
    }
  };
  window.__fakeAuth = {
    expire() { session = null; keep(); emit("SIGNED_OUT"); },
    recovery(email) { const u = C.users[email]; session = { user: { id: u.id, email }, access_token: "fake" }; keep(); emit("PASSWORD_RECOVERY"); }
  };
  window.__fakeDB = { touch(table, id) { const r = (C.tables[table] || []).find((x) => x[KEY[table] || "id"] === id); if (r) r.updated_at = stamp(); return r && r.updated_at; }, rows: (t) => clone(C.tables[t] || []) };
  function builder(table) {
    const s = { table, op: "select", filters: [], payload: null, single: false, maybe: false, ret: false, range: null };
    const b = {
      select() { if (s.op !== "select") s.ret = true; return b; },
      insert(p) { s.op = "insert"; s.payload = p; return b; },
      update(p) { s.op = "update"; s.payload = p; return b; },
      upsert(p) { s.op = "upsert"; s.payload = p; return b; },
      delete() { s.op = "delete"; return b; },
      eq(c, v) { s.filters.push(["eq", c, v]); return b; },
      neq(c, v) { s.filters.push(["neq", c, v]); return b; },
      in(c, v) { s.filters.push(["in", c, v]); return b; },
      order() { return b; }, limit() { return b; },
      range(a, z) { s.range = [a, z]; return b; },
      single() { s.single = true; return b; },
      maybeSingle() { s.maybe = true; return b; },
      then(ok, bad) { return Promise.resolve().then(run).then(ok, bad); }
    };
    const match = (r) => s.filters.every(([op, c, v]) => op === "eq" ? String(r[c]) === String(v) : op === "neq" ? String(r[c]) !== String(v) : v.map(String).includes(String(r[c])));
    const out = (rows) => (s.single || s.maybe) ? { data: rows[0] ? clone(rows[0]) : null, error: (s.single && !rows[0]) ? { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" } : null } : { data: clone(rows), error: null };
    function run() {
      log.push([table, s.op, clone(s.filters), s.payload == null ? null : clone(s.payload)]);
      const e = C.errors[table + "." + s.op]; if (e) return { data: null, error: e };
      const rows = C.tables[table] || (C.tables[table] = []);
      const key = KEY[table] || "id";
      if (s.op === "select") {
        if (C.fail[table]) return { data: null, error: { message: 'relation "public.' + table + '" does not exist', code: "42P01" } };
        let r = rows.filter(match);
        if (s.range) r = r.slice(s.range[0], s.range[1] + 1);
        return out(r);
      }
      if (s.op === "insert" || s.op === "upsert") {
        const list = (Array.isArray(s.payload) ? s.payload : [s.payload]).map((x) => ({ created_at: stamp(), ...clone(x), updated_at: stamp() }));
        if (s.op === "insert" && C.insertDup[table] > 0) { C.insertDup[table]--; return { data: null, error: { message: 'duplicate key value violates unique constraint "' + table + '_pkey"', code: "23505", details: "Key (id)=(" + list[0][key] + ") already exists." } }; }
        for (const x of list) { if (x[key] == null) x[key] = "gen-" + (++tick); const i = rows.findIndex((y) => y[key] === x[key]); if (i >= 0) { if (s.op === "insert") return { data: null, error: { message: 'duplicate key value violates unique constraint "' + table + '_pkey"', code: "23505" } }; rows[i] = { ...rows[i], ...x }; } else rows.push(x); }
        return s.ret ? out(list) : { data: null, error: null };
      }
      if (s.op === "update") {
        const hit = C.updateZero[table] ? [] : rows.filter(match);
        hit.forEach((r) => { Object.assign(r, clone(s.payload)); if ("updated_at" in r) r.updated_at = stamp(); });
        return s.ret ? out(hit) : { data: null, error: null };
      }
      if (s.op === "delete") { const keep = rows.filter((r) => !match(r)); C.tables[table] = keep; return { data: null, error: null }; }
      return { data: null, error: null };
    }
    return b;
  }
  const rpcDefault = { is_admin: () => !!(userOf() || {}).admin, is_staff: () => !!(userOf() || {}).staff, review_flags: () => ({}) };
  window.supabase = { createClient(url, key) {
    log.push(["createClient", url]);
    return {
      auth,
      from: builder,
      async rpc(name, args) {
        log.push(["rpc", name, args || null]);
        const v = C.rpc[name];
        if (v && v.error) return { data: null, error: v.error };
        if (v !== undefined) return { data: v, error: null };
        return { data: rpcDefault[name] ? rpcDefault[name]() : null, error: null };
      },
      storage: { from: () => ({ async upload() { return { error: null }; }, getPublicUrl: (p) => ({ data: { publicUrl: "https://fake.invalid/" + p } }), async createSignedUrls(ps) { return { data: ps.map((p) => ({ path: p, signedUrl: "https://fake.invalid/" + p })), error: null }; } }) }
    };
  } };
})();`;

const FAKE_CONFIG = `window.LOC_SUPABASE = { url: "https://fake-project.supabase.invalid", anonKey: "fake-anon-key" };\n`;
const DEMO_CONFIG = `window.LOC_SUPABASE = { url: "", anonKey: "" };\n`;

/* ------------------------------------------------------------------ fake data */
const PW = "fake-pass-123";
const T0 = "2026-12-01T09:00:00.000001+00:00";
const vendorRow = (id, userId, extra = {}) => ({ id, user_id: userId, cat: "cameras", company: `Fake Rentals ${id}`, status: "Active", verified: true, markup: null, data: { contact: "Sam Fake", username: "fake" + id.slice(2), phone: "+966 50 000 0000", email: `${id.toLowerCase()}@fake.test`, website: "", city: "Riyadh", about: "Fake supplier" }, created_at: T0, updated_at: T0, ...extra });
const itemRow = (id, vendor, extra = {}) => ({ id, vendor_id: vendor, cat: "cameras", status: "live", price: 1000, views: 3, data: { title: `Fake Camera ${id}`, subtype: "Cinema camera", unit: "day", qty: 1, desc: "", photos: [], f: {} }, created_at: T0, updated_at: T0, ...extra });
function liveConfig({ items = true, reqs = true } = {}) {
  const sup = vendorRow("V-9001", "u-sup");
  const other = vendorRow("V-9002", null);
  const its = items ? [itemRow("ITM-9001", "V-9001"), itemRow("ITM-9002", "V-9002")] : [];
  const rq = reqs ? [{ ref: "MKT-2612-1111", item_id: "ITM-9001", vendor_id: "V-9001", status: "New", data: { from: "2026-12-20", to: "2026-12-21", qty: 1, name: "Reem K.", company: "Sadu Productions", notes: "" }, created_at: T0 }] : [];
  return {
    users: {
      "sup@fake.test": { password: PW, id: "u-sup" },
      "admin@fake.test": { password: PW, id: "u-admin", admin: true },
      "staff@fake.test": { password: PW, id: "u-staff", staff: true },
      "plain@fake.test": { password: PW, id: "u-plain" }
    },
    tables: {
      public_vendors: [sup, other].map((v) => ({ ...v })),
      market_items: its.map((i) => ({ ...i })),
      vendors: [sup, other],
      items: its,
      requests: rq,
      settings: [{ id: 1, data: { markupOn: true, markup: { cameras: 10, production: 10, casting: 15, crew: 10, vehicles: 10 }, round: 10, review: {}, showSupplierClientPrice: false } }],
      staff: [{ id: "ST-fake", user_id: "u-staff", name: "Staff Person" }],
      projects: [{ id: "PRJ-9001", title: "Fake project", client_name: "Reem K.", client_company: "Sadu Productions", client_contact: "+966 55 000 0000", request_ref: null, status: "confirmed", owner: "ST-fake", notes: null, created_at: T0, updated_at: T0 }]
    }
  };
}

/* ------------------------------------------------------------------ browser helpers */
const problems = [];
/* One browser per scenario: with --single-process a second context can't be closed safely. */
async function scenario(name, { live = null, session = null, viewport = { width: 1366, height: 900 } } = {}, fn) {
  const browser = await chromium.launch(launchOpts);
  try {
    const ctx = await browser.newContext({ viewport });
    await ctx.route("**/*", (r) => {
      const url = r.request().url();
      if (SUPA_CDN.test(url)) return live ? r.fulfill({ status: 200, contentType: "application/javascript", body: FAKE_SUPABASE }) : r.abort();
      if (!url.startsWith(BASE)) return r.abort();
      if (new URL(url).pathname.endsWith("/js/config.js")) return r.fulfill({ status: 200, contentType: "application/javascript", body: live ? FAKE_CONFIG : DEMO_CONFIG });
      return r.continue();
    });
    await ctx.addInitScript(({ cfg, session }) => {
      if (cfg) window.__FAKE = cfg;
      if (session && !sessionStorage.getItem("fake_session_set")) { sessionStorage.setItem("fake_session", JSON.stringify(session)); sessionStorage.setItem("fake_session_set", "1"); }
      window.__toasts = [];
      document.addEventListener("DOMContentLoaded", () => {
        const t = document.getElementById("toast");
        if (t) new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true });
      });
    }, { cfg: live, session });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => problems.push(`${name}: crash: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((x) => x.test(m.text()))) page.__errors = [...(page.__errors || []), m.text()]; });
    await fn(page);
  } catch (e) {
    check("RUN", `${name}: scenario ran to the end`, false, e.message.split("\n")[0]);
  } finally {
    await browser.close().catch(() => {});
  }
}
async function settle(page, ms = 300) {
  await page.waitForFunction(() => { const v = document.querySelector("#view"); return v && v.children.length && !/^\s*Loading…\s*$/.test(v.innerText); }, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(ms);
}
async function go(page, hash, ms) { await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" }); await settle(page, ms); }
async function hashTo(page, hash, ms) { await page.evaluate((h) => { location.hash = h; }, hash); await settle(page, ms); }
const viewText = (page) => page.evaluate(() => document.querySelector("#view").innerText);
const notFound = async (page) => /That page doesn't exist/.test(await viewText(page));
const toasts = (page) => page.evaluate(() => window.__toasts.slice());
const fakeLog = (page) => page.evaluate(() => (window.__FAKE_LOG || []).slice());
const SUP = { user: { id: "u-sup", email: "sup@fake.test" }, access_token: "fake" };
const ADMIN = { user: { id: "u-admin", email: "admin@fake.test" }, access_token: "fake" };
const STAFF = { user: { id: "u-staff", email: "staff@fake.test" }, access_token: "fake" };
const PLAIN = { user: { id: "u-plain", email: "plain@fake.test" }, access_token: "fake" };
const RAW = /relation|violates|constraint|row-level|PGRST|42P01|42501|23505|JWT|duplicate key|Invalid login credentials|Auth session missing/i;

/* ===================================================================== OC-101 */
if (want("101")) {
  const ID = "OC-101";
  step("OC-101 · demo mode");
  await scenario("101 demo", {}, async (page) => {
    await go(page, "#/portal/login");
    await page.evaluate(() => localStorage.clear()); await page.reload({ waitUntil: "domcontentloaded" }); await settle(page);
    await page.fill("#lu", "najdcamera"); await page.fill("#lp", "not-the-password"); await page.click("#loginForm [type=submit]"); await page.waitForTimeout(250);
    let err = await page.evaluate(() => { const e = document.querySelector("#loginErr"); return e && !e.hidden ? e.innerText : null; });
    check(ID, "demo: wrong password is refused with a generic message", err && /don't match/.test(err) && /login/.test(await page.evaluate(() => location.hash)), `banner ${err}`);
    await page.fill("#lu", "nobody-here"); await page.fill("#lp", "whatever1"); await page.click("#loginForm [type=submit]"); await page.waitForTimeout(250);
    const err2 = await page.evaluate(() => document.querySelector("#loginErr").innerText);
    check(ID, "demo: unknown username gets the same message (no account enumeration)", err2 === err, `"${err2}" vs "${err}"`);
    const demo = await page.evaluate(() => { const v = SEED_VENDORS[0]; return { u: v.username, p: v.password, company: v.company }; });
    await page.fill("#lu", demo.u); await page.fill("#lp", demo.p); await page.click("#loginForm [type=submit]"); await settle(page);
    check(ID, "demo: correct demo login opens the supplier studio", (await viewText(page)).includes(demo.company) && !!(await page.$(".pt-side")), await page.evaluate(() => location.hash));
    await hashTo(page, "#/portal/logout");
    const out = await page.evaluate(() => ({ hash: location.hash, form: !!document.querySelector("#loginForm"), session: localStorage.getItem("loc_mk_session") }));
    check(ID, "demo: logout clears the session and shows the sign-in form", out.form && !out.session, JSON.stringify(out));
    await hashTo(page, "#/portal/items");
    check(ID, "demo: after logout a private portal page shows the sign-in form", !!(await page.$("#loginForm")) && !(await page.$(".pt-side")), "studio still visible");
    await page.click("#forgotLink"); await page.waitForTimeout(150);
    check(ID, "demo: 'Forgot password?' shows that reset works on the live site", /live site/.test(await page.evaluate(() => document.querySelector("#forgotForm").innerText)), "no note");
    await go(page, "#/account/reset");
    check(ID, "demo: #/account/reset is a page (not not-found) explaining reset is live-only", !(await notFound(page)) && /live site/.test(await viewText(page)), (await viewText(page)).slice(0, 120));
  });

  step("OC-101 · live mode (fake supabase)");
  await scenario("101 live sign-in", { live: liveConfig() }, async (page) => {
    await go(page, "#/portal/login");
    check(ID, "live: the app talks to the fake project only", (await fakeLog(page)).some((x) => x[0] === "createClient" && /supabase\.invalid/.test(x[1])), JSON.stringify((await fakeLog(page)).slice(0, 2)));
    for (const [email, label] of [["sup@fake.test", "wrong password"], ["nobody@fake.test", "unknown email"]]) {
      await page.fill("#lu", email); await page.fill("#lp", "wrong-password"); await page.click("#loginForm [type=submit]"); await page.waitForTimeout(400);
      const s = await page.evaluate(() => ({ err: document.querySelector("#loginErr").hidden ? null : document.querySelector("#loginErr").innerText, text: document.body.innerText, user: LIVE.user() }));
      check(ID, `live: ${label} is refused with the generic message`, s.err === "That email and password don't match." && !s.user && !RAW.test(s.text), JSON.stringify({ err: s.err, user: s.user }));
    }
    await page.fill("#lu", "sup@fake.test"); await page.fill("#lp", PW); await page.click("#loginForm [type=submit]"); await settle(page, 500);
    check(ID, "live: correct login opens the supplier studio", (await viewText(page)).includes("Fake Rentals V-9001") && !!(await page.$(".pt-side")), await page.evaluate(() => location.hash));
    await hashTo(page, "#/portal/logout", 500);
    const st = await page.evaluate(() => ({ form: !!document.querySelector("#loginForm"), user: LIVE.user(), admin: LIVE.isAdmin(), me: LIVE.me(), reqs: LIVE.get("reqs").length, settings: LIVE.settings(), db: DB.me() }));
    check(ID, "live: logout clears user, admin flag, requests, settings and staff state", st.form && !st.user && !st.admin && !st.me && st.reqs === 0 && !st.settings && !st.db, JSON.stringify(st));
    check(ID, "live: logout called supabase signOut", (await fakeLog(page)).some((x) => x[0] === "auth.signOut"), "no signOut call");
  });

  await scenario("101 live reset request", { live: liveConfig() }, async (page) => {
    await go(page, "#/portal/login");
    check(ID, "live: sign-in page has a 'Forgot password?' link", !!(await page.$("#forgotLink")), "missing");
    await page.fill("#lu", "sup@fake.test");
    await page.click("#forgotLink"); await page.waitForTimeout(150);
    check(ID, "live: the reset form opens with the email already filled in", (await page.inputValue("#fe")) === "sup@fake.test", await page.inputValue("#fe"));
    await page.fill("#fe", "not-an-email"); await page.click("#forgotForm [type=submit]"); await page.waitForTimeout(150);
    check(ID, "live: an invalid email is caught before anything is sent", (await page.evaluate(() => document.querySelector("#fe").closest(".field").classList.contains("invalid"))) && !(await fakeLog(page)).some((x) => x[0] === "auth.reset"), "sent or not flagged");
    const msgs = [];
    for (const email of ["sup@fake.test", "nobody@fake.test"]) {
      await page.fill("#fe", email); await page.click("#forgotForm [type=submit]"); await page.waitForTimeout(300);
      msgs.push(await page.evaluate(() => document.querySelector("#forgotMsg").innerText));
    }
    await page.evaluate(() => { window.__FAKE.resetError = true; });
    await page.fill("#fe", "sup@fake.test"); await page.click("#forgotForm [type=submit]"); await page.waitForTimeout(300);
    msgs.push(await page.evaluate(() => document.querySelector("#forgotMsg").innerText));
    check(ID, "live: reset shows the same neutral message for a known email, an unknown email and an error", msgs.every((m) => m === "If that email has an account, a reset link is on its way."), JSON.stringify(msgs));
    const call = (await fakeLog(page)).find((x) => x[0] === "auth.reset");
    const expect = await page.evaluate(() => location.origin + location.pathname + "#/account/reset");
    check(ID, "live: resetPasswordForEmail is called with redirectTo …#/account/reset", call && call[2] === expect, JSON.stringify(call));
  });

  await scenario("101 live reset page", { live: { ...liveConfig(), recoveryEmail: "sup@fake.test" } }, async (page) => {
    await go(page, "#/account/reset");
    check(ID, "live: #/account/reset without a reset session asks for a new link", /Open the reset link|Ask for a new link/.test(await viewText(page)) && !(await page.$("#rsForm")), (await viewText(page)).slice(0, 120));
    await go(page, "#access_token=good-token&expires_in=3600&refresh_token=r1&token_type=bearer&type=recovery", 600);
    const a = await page.evaluate(() => ({ hash: location.hash, form: !!document.querySelector("#rsForm"), nf: /doesn't exist/.test(document.body.innerText) }));
    check(ID, "live: a recovery redirect (#access_token=…&type=recovery) opens the new-password form, not not-found", a.form && !a.nf, JSON.stringify(a));
    check(ID, "live: the tokens are taken out of the address bar", !/access_token/.test(a.hash), a.hash);
    await page.fill("#rp1", "short"); await page.fill("#rp2", "short"); await page.click("#rsForm [type=submit]"); await page.waitForTimeout(150);
    check(ID, "live: a new password under 8 characters is refused", await page.evaluate(() => document.querySelector("#rp1").closest(".field").classList.contains("invalid")), "not flagged");
    await page.fill("#rp1", "longenough1"); await page.fill("#rp2", "different99"); await page.click("#rsForm [type=submit]"); await page.waitForTimeout(150);
    check(ID, "live: a confirm field that doesn't match is refused", await page.evaluate(() => document.querySelector("#rp2").closest(".field").classList.contains("invalid")) && !(await fakeLog(page)).some((x) => x[0] === "auth.updateUser"), "not flagged or sent");
    await page.fill("#rp2", "longenough1"); await page.click("#rsForm [type=submit]"); await page.waitForTimeout(400);
    const done = await page.evaluate(() => document.querySelector("#rsMsg").innerText);
    check(ID, "live: a valid new password calls updateUser({ password }) and confirms", /password has been changed/.test(done) && (await fakeLog(page)).some((x) => x[0] === "auth.updateUser" && x[1] === "password"), done);
  });

  await scenario("101 live reset variants", { live: { ...liveConfig(), recoveryEmail: "sup@fake.test" } }, async (page) => {
    await go(page, "#/account/reset#access_token=good-token&refresh_token=r1&type=recovery", 600);
    check(ID, "live: a redirect with two # (#/account/reset#access_token=…) still opens the form", !!(await page.$("#rsForm")) && !(await notFound(page)), await page.evaluate(() => location.hash));
    await go(page, "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired", 400);
    const e = await page.evaluate(() => ({ hash: location.hash, text: document.querySelector("#view").innerText }));
    check(ID, "live: an error redirect (#error=…&error_description=…) shows 'invalid or has expired', not not-found", /invalid or has expired/.test(e.text) && !/doesn't exist/.test(e.text) && !/error_description/.test(e.hash), JSON.stringify({ hash: e.hash }));
    await go(page, "#access_token=bad-token&refresh_token=r1&type=recovery", 600);
    check(ID, "live: a recovery link with a rejected token shows the expired-link message", /invalid or has expired/.test(await viewText(page)) && !(await page.$("#rsForm")), (await viewText(page)).slice(0, 100));
    await go(page, "#/explore", 300);
    await page.evaluate(() => window.__fakeAuth.recovery("sup@fake.test")); await page.waitForTimeout(600);
    check(ID, "live: the PASSWORD_RECOVERY event opens #/account/reset with the form", (await page.evaluate(() => location.hash)).startsWith("#/account/reset") && !!(await page.$("#rsForm")), await page.evaluate(() => location.hash));
  });

  await scenario("101 live session ends (portal)", { live: liveConfig(), session: SUP }, async (page) => {
    await go(page, "#/portal/items", 500);
    check(ID, "live: signed-in supplier sees their listings", !!(await page.$(".pt-side")), "no studio");
    await page.evaluate(() => window.__fakeAuth.expire()); await page.waitForTimeout(700);
    const s = await page.evaluate(() => ({ hash: location.hash, form: !!document.querySelector("#loginForm"), banner: document.querySelector("#loginErr") && !document.querySelector("#loginErr").hidden ? document.querySelector("#loginErr").innerText : null, user: LIVE.user(), me: LIVE.me(), reqs: LIVE.get("reqs").length, studio: !!document.querySelector(".pt-side") }));
    check(ID, "live: SIGNED_OUT from another tab / expiry sends a private page to the login with a message", s.form && !s.studio && /signed out/i.test(s.banner || "") && s.hash.startsWith("#/portal/login"), JSON.stringify(s));
    check(ID, "live: … and clears the cached user and private data", !s.user && !s.me && s.reqs === 0, JSON.stringify(s));
    check(ID, "live: … and remembers where to go back after signing in", /next=%23%2Fportal%2Fitems/.test(s.hash), s.hash);
  });
  await scenario("101 live session ends (ops)", { live: liveConfig(), session: ADMIN }, async (page) => {
    await go(page, "#/ops/market", 500);
    check(ID, "live: admin sees Ops → Marketplace", !!(await page.$(".ops-side")) && /Suppliers/.test(await viewText(page)), "not shown");
    await page.evaluate(() => window.__fakeAuth.expire()); await page.waitForTimeout(700);
    const s = await page.evaluate(() => ({ gate: !!document.querySelector("#admForm"), side: !!document.querySelector(".ops-side"), text: document.querySelector("#view").innerText, admin: LIVE.isAdmin() }));
    check(ID, "live: session ending on an Ops page shows the Ops sign-in with 'signed out'", s.gate && !s.side && /signed out/i.test(s.text) && !s.admin, JSON.stringify({ gate: s.gate, side: s.side, admin: s.admin }));
  });
  await scenario("101 live session ends (public)", { live: liveConfig(), session: SUP }, async (page) => {
    await go(page, "#/market", 500);
    await page.evaluate(() => window.__fakeAuth.expire()); await page.waitForTimeout(600);
    check(ID, "live: session ending on a public page stays on that page", (await page.evaluate(() => location.hash)) === "#/market" && !(await page.evaluate(() => LIVE.user())), await page.evaluate(() => location.hash));
  });
}

/* ===================================================================== OC-102 */
if (want("102")) {
  const ID = "OC-102";
  step("OC-102 · demo dashboards and navigation");
  await scenario("102 demo", {}, async (page) => {
    await go(page, "#/");
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem("loc_mk_session", JSON.stringify("V-101")); });
    await go(page, "#/portal", 1200);
    const d = await page.evaluate(() => {
      const items = JSON.parse(localStorage.getItem("loc_mk_items_v1") || "null") || SEED_ITEMS;
      const mine = items.filter((i) => i.vendor === "V-101");
      const stats = [...document.querySelectorAll(".pt-stat")].map((a) => ({ label: a.querySelector("span:last-of-type, span")?.innerText, n: +a.querySelector("b").dataset.count }));
      const navReq = [...document.querySelectorAll(".pt-nav a")].find((a) => /Requests/.test(a.innerText))?.querySelector("em")?.innerText || "0";
      const reqCards = document.querySelectorAll(".pt-reqs .pt-req.new").length;
      return { live: mine.filter((i) => i.status === "live").length, views: mine.reduce((a, i) => a + (i.views || 0), 0), stats: [...document.querySelectorAll(".pt-stat b")].map((b) => +b.dataset.count), labels: [...document.querySelectorAll(".pt-stat")].map((a) => a.innerText.replace(/\s+/g, " ")), navReq: +navReq, reqCards, waiting: document.querySelector(".pt-reqs")?.closest(".pt-card")?.querySelector(".pt-card-h span")?.innerText };
    });
    check(ID, "portal overview: 'Live listings' counter equals the supplier's live listings", d.stats[0] === d.live, JSON.stringify(d));
    check(ID, "portal overview: views counter is the total of the listings' views and is labelled as a total", d.stats[1] === d.views && /Total views/.test(d.labels[1]) && !/30 days|\+12%/.test(d.labels.join(" ")), JSON.stringify(d.labels));
    check(ID, "portal overview: 'New requests' counter equals the nav badge and the 'waiting on you' line", d.stats[2] === d.navReq && new RegExp("^" + d.stats[2] + " waiting").test(d.waiting || ""), JSON.stringify({ stat: d.stats[2], nav: d.navReq, waiting: d.waiting }));
    info(ID, "portal overview: the Activity chart and stat sparklines are generated (seeded random), not real history");
    const navs = await page.$$eval(".pt-nav a, .pt-side-foot a", (as) => as.map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("#/") && !/logout/.test(h)));
    const broken = [];
    for (const h of navs) { await hashTo(page, h, 200); if (await notFound(page)) broken.push(h); }
    check(ID, `portal navigation: all ${navs.length} links open a page`, !broken.length, broken.join(", "));
    await go(page, "#/ops", 500);
    const t = await page.evaluate(() => {
      const stat = (re) => { const a = [...document.querySelectorAll(".stat")].find((x) => re.test(x.innerText)); return a ? +a.querySelector("b").innerText : null; };
      const rows = (sel) => [...document.querySelectorAll(sel + " .qrow")].filter((r) => r.querySelector(".t")).length;
      const side = (re) => { const a = [...document.querySelectorAll(".ops-side a")].find((x) => re.test(x.innerText)); return a ? +(a.querySelector(".n")?.innerText || 0) : null; };
      return { due: stat(/Follow-ups due/), dueRows: rows("#today-q"), appr: stat(/Waiting for approval/), apprRows: rows("#approvals"), unassigned: stat(/Unassigned/), sideLeads: side(/^Leads/), sideToday: side(/^Today/), date: document.querySelector(".ops-top .muted")?.innerText, me: document.querySelector(".ops-side .me")?.innerText };
    });
    check(ID, "Ops Today: 'Follow-ups due' counter equals the follow-up list and the Today badge", t.due === t.dueRows && t.due === t.sideToday, JSON.stringify(t));
    check(ID, "Ops Today: 'Waiting for approval' counter equals the approval list", t.appr === t.apprRows, JSON.stringify(t));
    check(ID, "Ops Today: 'Unassigned inquiries' counter equals the Leads badge", t.unassigned === t.sideLeads, JSON.stringify(t));
    info(ID, `Ops Today: date line "${t.date}" is fixed text tied to the demo TODAY constant; 'Next 7 days', 'Holds & money' and one approval row (quote LCN-2610-4817) are hard-coded demo content; 'Scouts this week' counts the hard-coded schedule`);
    const opsNav = await page.$$eval(".ops-side a", (as) => as.map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("#/ops")));
    const bad = [];
    for (const h of opsNav) { await hashTo(page, h, 250); if (await notFound(page) || !(await page.$(".ops-side"))) bad.push(h); }
    check(ID, `Ops navigation: all ${opsNav.length} Ops tabs open a page`, !bad.length, bad.join(", "));
  });

  step("OC-102 · live empty / loading / error states");
  await scenario("102 live load fails", { live: { ...liveConfig(), fail: { market_items: true } } }, async (page) => {
    await page.goto(`${BASE}/#/market`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const s = await page.evaluate(() => ({ text: document.querySelector("#view").innerText, retry: !!document.querySelector("#liveRetry"), alert: !!document.querySelector("#view [role=alert]") }));
    check(ID, "live: when the database read fails there is a visible error with a retry (not blank, not a spinner)", s.retry && s.alert && /couldn't load/i.test(s.text) && !/Loading…/.test(s.text), s.text.slice(0, 120));
    check(ID, "live: the error doesn't show raw database text", !RAW.test(s.text), s.text.slice(0, 200));
    check(ID, "live: the app doesn't silently switch to demo data", await page.evaluate(() => LIVE.enabled === true && !/demo data/i.test(document.body.innerText)), "fell back to demo");
    await page.evaluate(() => { window.__FAKE.fail = {}; });
    await page.click("#liveRetry"); await settle(page, 600);
    check(ID, "live: 'Try again' loads the page once the database answers", !(await page.$("#liveRetry")) && /Fake Camera|Fake Rentals/.test(await viewText(page)), (await viewText(page)).slice(0, 120));
  });
  await scenario("102 live empty", { live: liveConfig({ items: false, reqs: false }), session: SUP }, async (page) => {
    await go(page, "#/portal", 700);
    const t = await viewText(page);
    check(ID, "live empty: portal overview shows 'No requests yet' and 'Nothing listed yet'", /No requests yet/.test(t) && /Nothing listed yet/.test(t), t.slice(0, 200));
    check(ID, "live empty: overview counters are 0", await page.evaluate(() => [...document.querySelectorAll(".pt-stat b")].every((b) => +b.dataset.count === 0)), "non-zero");
    await hashTo(page, "#/portal/items", 400);
    check(ID, "live empty: listings page shows an empty message with next steps", /Nothing here yet/.test(await viewText(page)), (await viewText(page)).slice(0, 160));
    await hashTo(page, "#/portal/requests", 400);
    check(ID, "live empty: requests page shows 'No requests yet'", /No requests yet/.test(await viewText(page)), (await viewText(page)).slice(0, 160));
  });
  await scenario("102 live empty admin", { live: liveConfig({ items: false, reqs: false }), session: ADMIN }, async (page) => {
    await go(page, "#/ops/market", 700);
    check(ID, "live empty: Ops → Marketplace review queue shows 'Nothing waiting'", /Nothing waiting/.test(await viewText(page)), (await viewText(page)).slice(0, 160));
    check(ID, "live: Ops sidebar shows the real login, not the demo name", /admin@fake\.test/.test(await page.evaluate(() => document.querySelector(".ops-side .me").innerText)), await page.evaluate(() => document.querySelector(".ops-side .me").innerText));
  });
  await scenario("102 live ops table fails", { live: { ...liveConfig(), fail: { projects: true } }, session: STAFF }, async (page) => {
    await go(page, "#/ops/leads", 700);
    const s = await page.evaluate(() => ({ banner: [...document.querySelectorAll("[role=alert]")].map((x) => x.innerText).join(" "), retry: !!document.querySelector("#dbRetry") }));
    check(ID, "live: an Ops table that fails to load shows a banner with a retry", s.retry && /couldn't be loaded/.test(s.banner), JSON.stringify(s));
    await page.evaluate(() => { window.__FAKE.fail = {}; });
    await page.click("#dbRetry"); await settle(page, 600);
    check(ID, "live: retry clears the banner when the table loads", !(await page.$("#dbRetry")), "banner still there");
  });
}

/* ===================================================================== OC-103 */
if (want("103")) {
  const ID = "OC-103";
  step("OC-103 · Ops access in live mode");
  const OPS = ["#/ops", "#/ops/today", "#/ops/leads", "#/ops/inventory", "#/ops/calendar", "#/ops/market", "#/ops/sourcing", "#/ops/projects", "#/ops/finance", "#/ops/listing/LOC-0190"];
  await scenario("103 anon", { live: liveConfig() }, async (page) => {
    const leaks = [];
    for (const h of OPS) {
      await go(page, h, 250);
      const s = await page.evaluate(() => ({ gate: !!document.querySelector("#admForm"), side: !!document.querySelector(".ops-side"), stats: document.querySelectorAll(".stat").length }));
      if (!s.gate || s.side || s.stats) leaks.push(`${h} ${JSON.stringify(s)}`);
    }
    check(ID, `live anonymous: all ${OPS.length} Ops routes show the sign-in gate and no Ops data`, !leaks.length, leaks.join("; "));
  });
  await scenario("103 supplier", { live: liveConfig(), session: SUP }, async (page) => {
    const leaks = [];
    for (const h of OPS) {
      await go(page, h, 250);
      const s = await page.evaluate(() => ({ gate: !!document.querySelector("#admRe"), side: !!document.querySelector(".ops-side") }));
      if (!s.gate || s.side) leaks.push(`${h} ${JSON.stringify(s)}`);
    }
    check(ID, "live supplier (not staff/admin): every Ops route shows the 'not an admin' gate", !leaks.length, leaks.join("; "));
  });
  // Client price for suppliers: the fee comes from supplier_fee(), never from the settings table.
  const splitOn = { review: {}, showSupplierClientPrice: true };
  await scenario("client price on", { live: { ...liveConfig(), rpc: { review_flags: splitOn, supplier_fee: { vendor: "V-9001", pct: 10, round: 10 } } }, session: SUP }, async (page) => {
    await go(page, "#/portal/item/ITM-9001");
    const t = (await page.innerText("#rateSplit")).replace(/\s+/g, " "), card = await page.innerText("#pvCard .mk-price");
    check(ID, "live supplier sees rate, fee and client price", /You get SAR 1,000/.test(t) && /Service fee \(10%\) SAR 100/.test(t) && /Client price SAR 1,100/.test(t) && /1,100/.test(card), t + " | " + card);
    check(ID, "another supplier's price, which already has the fee, is not raised again", await page.evaluate(() => MARKET.api.clientPrice(MARKET.api.itemOf("ITM-9002"))) === 1000);
  });
  await scenario("client price, function missing", { live: { ...liveConfig(), rpc: { review_flags: splitOn, supplier_fee: { error: { message: "no function", code: "PGRST202" } } } }, session: SUP }, async (page) => {
    await go(page, "#/portal/item/ITM-9001");
    check(ID, "without supplier_fee() no wrong client price is shown", (await page.innerText("#rateSplit")) === "" && !/fee included/.test(await page.innerText(".mk-preview")));
  });
  await scenario("103 staff", { live: liveConfig(), session: STAFF }, async (page) => {
    const bad = [];
    for (const h of ["#/ops/leads", "#/ops/sourcing", "#/ops/projects"]) { await go(page, h, 300); if (!(await page.$(".ops-side")) || (await page.$("#admForm, #admRe"))) bad.push(h); }
    check(ID, "live staff: Ops pages open", !bad.length, bad.join(", "));
  });
  await scenario("103 admin", { live: liveConfig(), session: ADMIN }, async (page) => {
    await go(page, "#/ops/leads", 300);
    check(ID, "live admin: Ops pages open", !!(await page.$(".ops-side")) && !(await page.$("#admForm, #admRe")), "gated");
  });
  await scenario("103 gate sign-in", { live: liveConfig() }, async (page) => {
    await go(page, "#/ops/sourcing", 300);
    await page.fill("#ae", "staff@fake.test"); await page.fill("#ap", "wrong-password"); await page.click("#admForm [type=submit]"); await page.waitForTimeout(400);
    const e = await page.evaluate(() => document.querySelector("#admErr").innerText);
    check(ID, "live: Ops gate refuses a wrong password with the generic message", e === "That email and password don't match.", e);
    await page.fill("#ap", PW); await page.click("#admForm [type=submit]"); await settle(page, 800);
    check(ID, "live: signing in as staff at the gate opens the Ops page that was asked for", !!(await page.$(".ops-side")) && (await page.evaluate(() => location.hash)) === "#/ops/sourcing", await page.evaluate(() => location.hash));
  });
  await scenario("103 demo open", {}, async (page) => {
    await go(page, "#/ops/leads", 300);
    check(ID, "demo: Ops stays open without a login", !!(await page.$(".ops-side")) && !(await page.$("#admForm")), "gated in demo");
    await go(page, "#/access", 300);
    const a = await page.evaluate(() => ({ pw: [...document.querySelectorAll(".acc-cred")].filter((c) => /password/i.test(c.innerText)).length, text: document.querySelector("#view").innerText }));
    check(ID, "demo #/access: demo supplier logins are listed", a.pw >= 4, JSON.stringify({ pw: a.pw }));
    check(ID, "demo #/access: the admin row shows no login (not needed in demo)", /Not needed in demo mode/.test(a.text), a.text.slice(0, 80));
  });
  await scenario("103 access live anon", { live: liveConfig() }, async (page) => {
    await go(page, "#/access", 300);
    const a = await page.evaluate(() => ({ pw: [...document.querySelectorAll(".acc-cred")].filter((c) => /password/i.test(c.innerText)).length, copies: [...document.querySelectorAll("[data-copy]")].map((b) => b.dataset.copy) }));
    check(ID, "live #/access signed out: no logins or passwords are shown", a.pw === 0 && !a.copies.length, JSON.stringify({ pw: a.pw, copies: a.copies.length }));
  });
  await scenario("103 access live supplier", { live: liveConfig(), session: SUP }, async (page) => {
    await go(page, "#/access", 300);
    check(ID, "live #/access as a supplier: no logins or passwords are shown", !(await page.$("[data-copy]")), "copy buttons present");
  });
  await scenario("103 access live admin", { live: liveConfig(), session: ADMIN }, async (page) => {
    await go(page, "#/access", 300);
    const a = await page.evaluate(() => ({ pw: [...document.querySelectorAll(".acc-cred")].filter((c) => /password/i.test(c.innerText)).length, emails: [...document.querySelectorAll("[data-copy]")].map((b) => b.dataset.copy).filter((x) => x.includes("@")) }));
    check(ID, "live #/access as admin: demo supplier logins are shown", a.pw >= 4 && a.emails.every((e) => /@demo\.locationaty\.com$/.test(e)), JSON.stringify({ pw: a.pw, emails: a.emails.length }));
  });
  const accessSrc = readFileSync(fileURLToPath(new URL("../locationati/js/access.js", import.meta.url)), "utf8");
  check(ID, "access.js holds no admin login object and no hard-coded password field", !/\bADMIN\s*=/.test(accessSrc) && !/password\s*:\s*["'`]/.test(accessSrc), "found");
}

/* ===================================================================== OC-104 */
if (want("104")) {
  const ID = "OC-104";
  step("OC-104 · supplier sign-up");
  const fillSignup = async (page, o) => {
    for (const [sel, v] of [["#sc", o.company], ["#sn", o.contact], ["#sp", o.phone], ["#se", o.email], ["#su", o.username], ["#sx", o.password]]) if (v != null && await page.$(sel)) await page.fill(sel, v);
    if (o.terms) await page.check("#suForm [name=terms]");
  };
  await scenario("104 demo", {}, async (page) => {
    await go(page, "#/");
    await page.evaluate(() => localStorage.clear());
    await go(page, "#/portal/signup");
    const before = await page.evaluate(() => (JSON.parse(localStorage.getItem("loc_mk_vendors_v1") || "null") || SEED_VENDORS).length);
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(200);
    const inv = await page.$$eval("#suForm .field.invalid input", (els) => els.map((e) => e.name));
    check(ID, "demo: empty sign-up marks every required field", ["company", "contact", "phone", "email", "username", "password"].every((n) => inv.includes(n)), inv.join(","));
    await fillSignup(page, { company: "New Co", contact: "Lina T", phone: "+966 55 111 2222", email: "bad-email", username: "najdcamera", password: "12345" });
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(200);
    const s = await page.evaluate(() => ({ inv: [...document.querySelectorAll("#suForm .field.invalid input")].map((e) => e.name), userErr: document.querySelector("#su").closest(".field").querySelector(".err").innerText }));
    check(ID, "demo: bad email, short password and a taken username are caught", ["email", "password", "username"].every((n) => s.inv.includes(n)) && /taken/.test(s.userErr), JSON.stringify(s));
    await fillSignup(page, { email: "lina@newco.test", username: "linanew", password: "123456" });
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(200);
    check(ID, "demo: the supplier terms must be accepted", /signup/.test(await page.evaluate(() => location.hash)) && /terms/i.test((await toasts(page)).join(" ")), JSON.stringify(await toasts(page)));
    await page.check("#suForm [name=terms]"); await page.click("#suForm [type=submit]"); await settle(page, 400);
    const after = await page.evaluate(() => { const v = JSON.parse(localStorage.getItem("loc_mk_vendors_v1")); return { n: v.length, last: v[v.length - 1].id, hash: location.hash }; });
    check(ID, "demo: a valid sign-up creates one supplier with the next demo id", after.n === before + 1 && /^V-\d+$/.test(after.last) && /setup/.test(after.hash), JSON.stringify(after));
    info(ID, "demo: duplicate email is not checked in demo mode (only usernames); live mode relies on Supabase Auth for duplicate emails");
  });
  await scenario("104 live ids", { live: liveConfig() }, async (page) => {
    await go(page, "#/portal/signup", 300);
    const ids = await page.evaluate(() => [MARKET.api.nextId("V", LIVE.get("vendors"), 100), MARKET.api.nextId("V", LIVE.get("vendors"), 100)]);
    check(ID, "live: supplier ids are time + random digits, unique, and still match the V-<digits> route", ids[0] !== ids[1] && ids.every((x) => /^V-\d{19,}$/.test(x)), ids.join(" "));
    await fillSignup(page, { company: "Live New Co", contact: "Lina T", phone: "+966 55 111 2222", email: "new@fake.test", username: "livenew", password: "abcdef1", terms: true });
    await page.click("#suForm [type=submit]"); await settle(page, 800);
    const ins = (await fakeLog(page)).filter((x) => x[0] === "vendors" && x[1] === "insert");
    check(ID, "live: sign-up inserts a vendor with a collision-proof id and no password", ins.length === 1 && /^V-\d{19,}$/.test(ins[0][3].id) && !JSON.stringify(ins[0][3]).includes("abcdef1"), JSON.stringify(ins.map((x) => x[3].id)));
    check(ID, "live: sign-up then opens the setup guide", /#\/portal\/setup/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
  });
  await scenario("104 live duplicate email", { live: liveConfig() }, async (page) => {
    await go(page, "#/portal/signup", 300);
    await fillSignup(page, { company: "Dup Co", contact: "Lina T", phone: "+966 55 111 2222", email: "sup@fake.test", username: "dupco", password: "abcdef1", terms: true });
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(600);
    const m = await page.evaluate(() => document.querySelector("#suMsg").innerText);
    check(ID, "live: an email that already has an account gets 'sign in instead'", /already has an account/.test(m), m);
  });
  await scenario("104 live confirm email", { live: { ...liveConfig(), confirmEmail: true } }, async (page) => {
    const back = await (async () => { await go(page, "#/portal/signup", 300); return page.evaluate(() => location.origin + location.pathname + "?confirmed=portal"); })();
    await fillSignup(page, { company: "Mail Co", contact: "Lina T", phone: "+966 55 111 2222", email: "mail@fake.test", username: "mailco", password: "abcdef1", terms: true });
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(500);
    const m = await page.evaluate(() => document.querySelector("#suMsg").innerText);
    const call = (await fakeLog(page)).find((x) => x[0] === "auth.signUp");
    check(ID, "live: with email confirmation on, sign-up says a link was sent and offers to send it again", /we sent a link to mail@fake\.test/.test(m) && /Send the link again/.test(m), m);
    check(ID, "live: the confirmation link comes back to this site", call && call[2] === back, JSON.stringify(call));
    await page.click("#suMsg button"); await page.waitForTimeout(300);
    const re = (await fakeLog(page)).find((x) => x[0] === "auth.resend");
    check(ID, "live: 'Send the link again' asks for a new sign-up link and waits a minute", re && re[1] === "signup" && re[2] === "mail@fake.test" && re[3] === back && await page.evaluate(() => document.querySelector("#suMsg button").disabled), JSON.stringify(re));
    await go(page, "#/portal/login", 300);
    await page.fill("#lu", "mail@fake.test"); await page.fill("#lp", "abcdef1"); await page.click("#loginForm [type=submit]"); await page.waitForTimeout(400);
    const l = await page.evaluate(() => document.querySelector("#loginErr").innerText);
    check(ID, "live: an unconfirmed email can't sign in and is offered a new link", /confirm your email/.test(l) && /Send the link again/.test(l) && !(await page.$(".pt-side")), l);
    await page.evaluate(() => { window.__FAKE.resendError = { message: "For security purposes, you can only request this after 42 seconds.", status: 429, code: "over_email_send_rate_limit" }; });
    await page.click("#loginErr button"); await page.waitForTimeout(300);
    check(ID, "live: asking again too soon says to wait", /wait a minute/i.test(await page.evaluate(() => document.querySelector("#loginErr").innerText)), "no wait message");
    await go(page, "#/portal/signup", 300);
    await fillSignup(page, { company: "Dup Co", contact: "Lina T", phone: "+966 55 111 2222", email: "sup@fake.test", username: "dupco", password: "abcdef1", terms: true });
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(500);
    const d = await page.evaluate(() => document.querySelector("#suMsg").innerText);
    check(ID, "live: with confirmation on, an email that already has an account is told to sign in, not to wait for a link", /already has an account/.test(d), d);
  });
  for (const [what, err] of [["address not allowed", { message: 'Email address "x@y.test" cannot be used as it is not authorized', status: 400, code: "email_address_not_authorized" }], ["SMTP failure", { message: "Error sending confirmation email", status: 500, code: "unexpected_failure" }]])
    await scenario(`104 live mail ${what}`, { live: { ...liveConfig(), signUpError: err } }, async (page) => {
      await go(page, "#/portal/signup", 300);
      await fillSignup(page, { company: "Mail Co", contact: "Lina T", phone: "+966 55 111 2222", email: "x@y.test", username: "mailco", password: "abcdef1", terms: true });
      await page.click("#suForm [type=submit]"); await page.waitForTimeout(500);
      const m = await page.evaluate(() => document.querySelector("#suMsg").innerText);
      check(ID, `live: ${what} shows that the email couldn't be sent`, /couldn't send the confirmation email/.test(m), m);
    });
  await scenario("104 live back from the link", { live: liveConfig(), session: SUP }, async (page) => {
    await page.goto(BASE + "/?confirmed=portal"); await page.waitForTimeout(900);
    const u = await page.evaluate(() => ({ url: location.search + location.hash, t: [document.getElementById("toast").textContent], studio: !!document.querySelector(".pt-side") }));
    check(ID, "live: a confirmed link opens the portal signed in", u.url === "#/portal" && u.studio && u.t.some((x) => /Email confirmed/.test(x)), JSON.stringify(u));
  });
  await scenario("104 live expired link", { live: liveConfig() }, async (page) => {
    await page.goto(BASE + "/?confirmed=portal&error=access_denied&error_code=otp_expired#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"); await page.waitForTimeout(900);
    const e = await page.evaluate(() => ({ url: location.search + location.hash, m: (document.querySelector("#loginErr") || {}).innerText || "" }));
    check(ID, "live: an expired confirmation link opens sign-in with an explanation, not the password page", e.url === "#/portal/login?link=used" && /expired or was already used/.test(e.m), JSON.stringify(e));
  });
  await scenario("104 live duplicate key", { live: { ...liveConfig(), insertDup: { vendors: 1 } } }, async (page) => {
    await go(page, "#/portal/signup", 300);
    await fillSignup(page, { company: "Retry Co", contact: "Lina T", phone: "+966 55 111 2222", email: "retry@fake.test", username: "retryco", password: "abcdef1", terms: true });
    await page.click("#suForm [type=submit]"); await settle(page, 800);
    const ins = (await fakeLog(page)).filter((x) => x[0] === "vendors" && x[1] === "insert").map((x) => x[3].id);
    check(ID, "live: an id collision is retried once with a new id and succeeds", ins.length === 2 && ins[0] !== ins[1] && /#\/portal\/setup/.test(await page.evaluate(() => location.hash)), JSON.stringify(ins));
  });
  await scenario("104 live duplicate key twice", { live: { ...liveConfig(), insertDup: { vendors: 5 } } }, async (page) => {
    await go(page, "#/portal/signup", 300);
    await fillSignup(page, { company: "Retry Co", contact: "Lina T", phone: "+966 55 111 2222", email: "retry2@fake.test", username: "retryco2", password: "abcdef1", terms: true });
    await page.click("#suForm [type=submit]"); await page.waitForTimeout(900);
    const m = await page.evaluate(() => document.querySelector("#suMsg").innerText);
    check(ID, "live: a repeated duplicate key shows a clear retry message without database text", /press Create account again/.test(m) && !RAW.test(m), m);
  });
  info(ID, "live: the username check only sees suppliers this browser can read (active + own); usernames live in vendors.data with no unique index, so two suppliers can still pick the same username — needs a database rule (SQL is owned by another session)");
}

/* ===================================================================== OC-107 */
if (want("107")) {
  const ID = "OC-107";
  step("OC-107 · optimistic concurrency");
  await scenario("107 db", { live: liveConfig(), session: STAFF }, async (page) => {
    await go(page, "#/ops/projects", 600);
    const loaded = await page.evaluate(() => DB.get("projects", "PRJ-9001")?.updated_at);
    check(ID, "DB: projects loaded with their updated_at", !!loaded, String(loaded));
    await page.evaluate(() => { DB.update("projects", "PRJ-9001", { notes: "first" }); DB.update("projects", "PRJ-9001", { notes: "second" }); });
    await page.waitForTimeout(600);
    const ups = (await fakeLog(page)).filter((x) => x[0] === "projects" && x[1] === "update");
    check(ID, "DB update: filters on the loaded updated_at and doesn't send updated_at", ups.length === 2 && ups[0][2].some((f) => f[1] === "updated_at" && f[2] === loaded) && ups.every((u) => !("updated_at" in u[3])), JSON.stringify(ups.map((u) => [u[2], Object.keys(u[3])])));
    const row = await page.evaluate(() => window.__fakeDB.rows("projects")[0]);
    check(ID, "DB update: two quick edits of one record both save (the second uses the version the first returned)", row.notes === "second" && ups[1][2].some((f) => f[1] === "updated_at" && f[2] !== loaded) && !(await toasts(page)).some((t) => /Someone else/.test(t)), JSON.stringify({ notes: row.notes, t: await toasts(page) }));
    await page.evaluate(() => window.__fakeDB.touch("projects", "PRJ-9001"));
    await page.evaluate(() => { window.__FAKE.tables.projects[0].notes = "changed elsewhere"; DB.update("projects", "PRJ-9001", { notes: "mine" }); });
    await page.waitForTimeout(700);
    const c = await page.evaluate(() => ({ t: window.__toasts.slice(), notes: DB.get("projects", "PRJ-9001").notes }));
    check(ID, "DB update: a record changed by someone else is not overwritten; a conflict toast shows and the latest copy is loaded", c.t.some((x) => x === "Someone else changed this record. We reloaded the latest version.") && c.notes === "changed elsewhere" && (await page.evaluate(() => window.__fakeDB.rows("projects")[0].notes)) === "changed elsewhere", JSON.stringify(c));
  });
  await scenario("107 market", { live: liveConfig(), session: SUP }, async (page) => {
    await go(page, "#/portal/items", 600);
    await page.evaluate(() => { const all = LIVE.get("items"); all.find((i) => i.id === "ITM-9001").price = 1200; LIVE.save("items", all); const again = LIVE.get("items"); again.find((i) => i.id === "ITM-9001").price = 1300; LIVE.save("items", again); });
    await page.waitForTimeout(600);
    const ups = (await fakeLog(page)).filter((x) => x[0] === "items" && x[1] === "update");
    check(ID, "LIVE save: item updates filter on updated_at and don't send it", ups.length === 2 && ups[0][2].some((f) => f[1] === "updated_at" && f[2] === T0) && ups.every((u) => !("updated_at" in u[3]) && !("_v" in u[3]) && !("_v" in (u[3].data || {}))), JSON.stringify(ups.map((u) => u[2])));
    check(ID, "LIVE save: two quick saves of one listing both apply", (await page.evaluate(() => window.__fakeDB.rows("items").find((i) => i.id === "ITM-9001").price)) === 1300 && !(await toasts(page)).some((t) => /Someone else/.test(t)), JSON.stringify(await toasts(page)));
    await page.evaluate(() => { window.__fakeDB.touch("items", "ITM-9001"); window.__FAKE.tables.items.find((i) => i.id === "ITM-9001").price = 999; });
    await page.evaluate(() => { const all = LIVE.get("items"); all.find((i) => i.id === "ITM-9001").price = 1500; LIVE.save("items", all); });
    await page.waitForTimeout(800);
    const c = await page.evaluate(() => ({ t: window.__toasts.slice(), price: LIVE.get("items").find((i) => i.id === "ITM-9001").price, db: window.__fakeDB.rows("items").find((i) => i.id === "ITM-9001").price }));
    check(ID, "LIVE save: a listing changed elsewhere is not overwritten; conflict toast and reload", c.t.includes("Someone else changed this record. We reloaded the latest version.") && c.price === 999 && c.db === 999, JSON.stringify(c));
  });
  await scenario("107 ops ui", { live: { ...liveConfig(), updateZero: { vendors: true } }, session: ADMIN }, async (page) => {
    await go(page, "#/ops/market", 600);
    await page.fill('[data-vfee="V-9002"]', "12"); await page.dispatchEvent('[data-vfee="V-9002"]', "change"); await page.waitForTimeout(800);
    check(ID, "UI: changing a supplier fee that was changed elsewhere shows the conflict message", (await toasts(page)).includes("Someone else changed this record. We reloaded the latest version."), JSON.stringify(await toasts(page)));
  });
  await scenario("107 demo", {}, async (page) => {
    await go(page, "#/ops/projects", 400);
    const r = await page.evaluate(() => { const p = DB.all("projects")[0]; const before = p.updated_at; const after = DB.update("projects", p.id, { notes: "demo edit" }); return { before, after: after.updated_at, saved: JSON.parse(localStorage.getItem("oc_db_v1_projects")).find((x) => x.id === p.id).notes }; });
    check(ID, "demo: DB updates still save to this browser and stamp updated_at", r.saved === "demo edit" && r.after !== r.before, JSON.stringify(r));
  });
}

/* ===================================================================== OC-108 */
if (want("108")) {
  const ID = "OC-108";
  step("OC-108 · safe error messages");
  await scenario("108 unit", { live: liveConfig() }, async (page) => {
    await go(page, "#/", 200);
    const r = await page.evaluate(() => {
      const f = LIVE.safeError;
      return {
        rls: f({ message: 'new row violates row-level security policy for table "items"', code: "42501" }),
        rel: f({ message: 'relation "public.secret" does not exist', code: "42P01" }),
        dup: f({ message: 'duplicate key value violates unique constraint "vendors_pkey"', code: "23505" }),
        jwt: f({ message: "JWT expired", code: "PGRST301" }),
        perm: f({ message: "permission denied for table vendors", code: "42501" }),
        fn: f({ message: "function public.nope(text) does not exist", code: "42883" }),
        net: f(new TypeError("Failed to fetch")),
        empty: f(null),
        limit: f({ message: "Too many requests for this listing. Please try again in a few minutes.", code: "P0001" }),
        biz: f({ message: "Only an admin can change finance settings.", code: "P0001" }),
        demo: typeof window.LIVE.safeError
      };
    });
    const G = "Something went wrong. Please try again.";
    check(ID, "safeError: raw SQL / RLS / constraint / JWT / permission / function errors become the generic message", [r.rls, r.rel, r.dup, r.jwt, r.perm, r.fn, r.empty].every((x) => x === G), JSON.stringify(r));
    check(ID, "safeError: plain sentences raised by the database are kept", r.limit === "Too many requests for this listing. Please try again in a few minutes." && r.biz === "Only an admin can change finance settings.", JSON.stringify(r));
    check(ID, "safeError: a network failure says to check the connection", /connection/.test(r.net), r.net);
  });
  await scenario("108 demo has safeError", {}, async (page) => {
    await go(page, "#/", 200);
    check(ID, "safeError is available in demo mode too", await page.evaluate(() => typeof LIVE.safeError === "function" && LIVE.safeError({ message: 'relation "x" does not exist' }) === "Something went wrong. Please try again."), "missing");
  });
  await scenario("108 save error", { live: { ...liveConfig(), errors: { "items.update": { message: 'new row violates row-level security policy for table "items"', code: "42501" } } }, session: SUP }, async (page) => {
    await go(page, "#/portal/items", 500);
    await page.evaluate(() => { const all = LIVE.get("items"); all.find((i) => i.id === "ITM-9001").price = 1111; LIVE.save("items", all); });
    await page.waitForTimeout(600);
    const t = (await toasts(page)).join(" | ");
    check(ID, "LIVE save refused by the database: toast is friendly, no SQL", /Couldn't save: Something went wrong/.test(t) && !RAW.test(t), t);
  });
  await scenario("108 db errors", { live: { ...liveConfig(), errors: { "projects.update": { message: 'update or delete on table "projects" violates foreign key constraint "x_fkey" on table "y"', code: "23503" } }, rpc: { queue_all_due: { error: { message: 'column "secret" does not exist', code: "42703" } }, submit_request: { error: { message: "Too many requests for this listing. Please try again in a few minutes.", code: "P0001" } } } }, session: STAFF }, async (page) => {
    await go(page, "#/ops/projects", 600);
    await page.evaluate(() => DB.update("projects", "PRJ-9001", { notes: "x" })); await page.waitForTimeout(500);
    const r = await page.evaluate(async () => ({ call: await DB.call("queue_all_due", {}, () => null, []), req: await LIVE.submitRequest("ITM-9001", {}, "k1") }));
    await page.waitForTimeout(200);
    const t = (await toasts(page)).join(" | ");
    check(ID, "DB save refused: toast is friendly, no SQL", /Couldn't save: Something went wrong/.test(t) && !/foreign key|projects_|x_fkey/.test(t), t);
    check(ID, "DB.call error: toast and returned error are friendly", r.call.error === "Something went wrong. Please try again." && !/column/.test(t), JSON.stringify(r.call));
    check(ID, "booking request limit: the database's own sentence is shown", r.req.error === "Too many requests for this listing. Please try again in a few minutes.", JSON.stringify(r.req));
  });
  await scenario("108 signup raw", { live: { ...liveConfig(), errors: { "vendors.insert": { message: 'null value in column "cat" of relation "vendors" violates not-null constraint', code: "23502" } } } }, async (page) => {
    await go(page, "#/portal/signup", 300);
    for (const [sel, v] of [["#sc", "Raw Co"], ["#sn", "Lina T"], ["#sp", "+966 55 111 2222"], ["#se", "raw@fake.test"], ["#su", "rawco"], ["#sx", "abcdef1"]]) await page.fill(sel, v);
    await page.check("#suForm [name=terms]"); await page.click("#suForm [type=submit]"); await page.waitForTimeout(700);
    const m = await page.evaluate(() => document.querySelector("#suMsg").innerText);
    check(ID, "sign-up refused by the database: message is friendly, no SQL", m === "Something went wrong. Please try again.", m);
  });
}

if (problems.length) for (const p of [...new Set(problems)].slice(0, 15)) check("RUN", "no uncaught page errors", false, p);
console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
