/* Shared data layer for the One Click operations modules (sourcing, outreach…).
   Each module defines its tables once; the same calls work in both modes:
   - Demo mode: every table is kept in this browser's storage, seeded with demo rows.
   - Live mode: rows are read from and written to Supabase (one table per record type,
     see supabase/*.sql). Row level security decides what each visitor can read.
   Reads are synchronous from memory; writes update memory straight away and are sent
   to the database in the background. If the database refuses a write, the change is
   rolled back, a message is shown and the screen redraws. */

window.DB = (() => {
"use strict";
const defs = new Map();      // name -> { key, seed, view, order }
const mem = new Map();       // name -> rows[]
const listeners = new Set();
const PREFIX = "oc_db_v1_";
let toast = () => {};
let mode = "demo";
let staffMe = null;          // the signed-in staff row (live), or the demo staff member
let signedIn = false, isStaffNow = false;
const clone = (o) => JSON.parse(JSON.stringify(o));
const live = () => !!(window.LIVE && LIVE.enabled && LIVE.client);
const sb = () => LIVE.client;
const safe = (e) => (window.LIVE && LIVE.safeError ? LIVE.safeError(e) : "Something went wrong. Please try again.");
const CONFLICT = "Someone else changed this record. We reloaded the latest version.";
const failed = new Set();    // tables that could not be read (live): screens show an error with a retry

/* opt.own: signed-in suppliers also read this table (row level security returns only their own rows);
   a string names the view they read instead (one that leaves out internal columns). */
/* opt.lazy: in live mode the table is not loaded up front; a screen asks for the rows it shows
   with DB.need(name) or DB.fetch(name, column, values), so big history tables never slow start-up. */
function define(name, opt = {}) {
  defs.set(name, { key: opt.key || "id", seed: opt.seed || [], view: opt.view || null, order: opt.order || null, own: opt.own || null, lazy: !!opt.lazy });
}

/* ---------- Load ---------- */
function loadDemo(name) {
  const d = defs.get(name);
  let rows = null;
  try { rows = JSON.parse(localStorage.getItem(PREFIX + name) || "null"); } catch {}
  mem.set(name, Array.isArray(rows) ? rows : clone(typeof d.seed === "function" ? d.seed() : d.seed));
}
function persistDemo(name) {
  try { localStorage.setItem(PREFIX + name, JSON.stringify(mem.get(name))); return true; }
  catch { toast("This browser's demo storage is full — remove a photo", 4000); return false; }
}

/* The API returns at most 1000 rows per request, so read in pages until a short page comes back. */
const PAGE = 1000;
async function readAll(build) {
  const out = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) return { error };
    out.push(...data);
    if (data.length < PAGE) return { data: out };
  }
}
// Staff read the table itself (RLS lets them). Suppliers read their own rows. Visitors read the public view, if the table has one.
const sourceOf = (d, name, staff, user) => (staff ? name : user && d.own ? (d.own === true ? name : d.own) : d.view);

const loaded = new Set();    // lazy tables read in full
const fetched = new Map();   // lazy table -> Set of "column=value" already read
async function loadLive(name, staff, user) {
  const d = defs.get(name);
  const src = sourceOf(d, name, staff, user);
  if (!src) { mem.set(name, []); return; }
  const { data, error } = await readAll(() => { let q = sb().from(src).select("*"); if (d.order) q = q.order(d.order, { ascending: true }); return q.order(d.key, { ascending: true }); });
  if (error) { console.warn(`${src}:`, error.message); failed.add(name); mem.set(name, []); return; }
  failed.delete(name);
  vers.delete(name);
  mem.set(name, data);
  loaded.add(name);
}
/* Merge rows read on demand into memory, keeping any newer local copy. */
function merge(name, rows) {
  const k = defs.get(name).key; const list = mem.get(name) || [];
  const have = new Map(list.map((r, i) => [r[k], i]));
  for (const r of rows) { const i = have.get(r[k]); if (i == null) list.push(r); else list[i] = r; vers.get(name)?.delete(r[k]); }
  mem.set(name, list);
}
/* Lazy tables: read the whole table once (small lookups) … */
const needing = new Map();
function need(...names) {
  return Promise.all(names.flat().map((name) => {
    if (mode !== "live" || loaded.has(name)) return null;
    if (!needing.has(name)) needing.set(name, loadLive(name, isStaffNow, signedIn).then(() => needing.delete(name)));
    return needing.get(name);
  }));
}
/* … or only the rows for the records on screen, e.g. fetch("job_checkins", "line_id", ids).
   Values already read are not asked for again, and ids are sent in batches that fit a URL. */
async function fetchRows(name, col, values, opts = {}) {
  if (mode !== "live" || (loaded.has(name) && !opts.fresh)) return;
  const d = defs.get(name); const src = sourceOf(d, name, isStaffNow, signedIn); if (!src) return;
  const seen = fetched.get(name) || new Set(); fetched.set(name, seen);
  // fresh: read again even if read before (a live board refreshing).
  const want = [...new Set(values.filter((v) => v != null))].filter((v) => opts.fresh || !seen.has(col + "=" + v));
  if (!want.length) return;
  want.forEach((v) => seen.add(col + "=" + v));
  for (let i = 0; i < want.length; i += 100) {
    const part = want.slice(i, i + 100);
    const { data, error } = await readAll(() => sb().from(src).select("*").in(col, part).order(d.key, { ascending: true }));
    if (error) { part.forEach((v) => seen.delete(col + "=" + v)); console.warn(`${src}:`, error.message); continue; }
    merge(name, data);
  }
}

// Staff or admin? true / false, or null when the database couldn't answer. An admin always counts as staff.
let staffUnknown = false;
async function askStaff() {
  const ask = (fn) => sb().rpc(fn).then(({ data, error }) => (error ? null : !!data), () => null);
  const staff = await ask("is_staff");
  if (staff) return true;
  const admin = await ask("is_admin");
  return admin ? true : staff === null || admin === null ? null : false;
}
// What a staff-only tab shows instead of its content, saying why and what to do.
function staffGate(what) {
  const [h, p, btn] = !signedIn ? ["Sign in to continue", "Sign in with your LOCATIONATY staff or admin account.", `<a class="btn btn-sm btn-ink" href="#/ops/market">Go to admin sign in</a>`]
    : staffUnknown ? ["Couldn't check your access", "You're signed in, but the database didn't confirm your role. Check your connection and try again.", `<button class="btn btn-sm btn-ink" type="button" onclick="location.reload()">Try again</button>`]
    : ["Your account isn't on the staff list", "You're signed in, but this account isn't an admin or a staff member. Ask an admin to add it.", ""];
  return `<div class="empty"><p class="muted small">${what}</p><h2>${h}</h2><p class="muted">${p}</p>${btn}</div>`;
}

async function ready(opts = {}) {
  toast = opts.toast || toast;
  if (!live()) {
    mode = "demo";
    for (const name of defs.keys()) loadDemo(name);
    staffMe = (mem.get("staff") || [])[0] || null;
    return;
  }
  mode = "live";
  failed.clear();
  const user = LIVE.sessionUser ? await LIVE.sessionUser() : LIVE.user();
  signedIn = !!user;
  // Whether this login is staff decides which tables to read. The answer from last time is used
  // straight away and checked at the same time; only if it changed are the tables read again.
  const memo = user ? "oc_staff_" + user.id : null;
  let guess = false; try { guess = !!memo && localStorage.getItem(memo) === "1"; } catch {}
  const check = user ? askStaff() : Promise.resolve(false);
  const loadAll = (staff) => { isStaffNow = staff; loaded.clear(); fetched.clear(); for (const n of defs.keys()) if (defs.get(n).lazy) mem.set(n, []); return Promise.all([...defs.keys()].filter((n) => !defs.get(n).lazy).map((n) => loadLive(n, staff, !!user))); };
  const [answer] = await Promise.all([check, loadAll(guess)]);
  staffUnknown = answer === null;
  const staff = staffUnknown ? guess : answer;   // no answer isn't a "no": keep what this browser knew
  try { if (memo && !staffUnknown) localStorage.setItem(memo, staff ? "1" : "0"); } catch {}
  if (staff !== guess) await loadAll(staff);
  staffMe = staff ? ((mem.get("staff") || []).find((s) => s.user_id === user.id) || { id: null, name: user.email }) : null;
}

/* ---------- Read ---------- */
const all = (name, fn) => { const rows = mem.get(name) || []; return clone(fn ? rows.filter(fn) : rows); };
const get = (name, id) => { const k = defs.get(name).key; const r = (mem.get(name) || []).find((x) => x[k] === id); return r ? clone(r) : null; };

/* ---------- Write ---------- */
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.floor(Math.random() * 1e9));
let queue = Promise.resolve();
function send(name, op, row, undo) {
  if (mode !== "live") { persistDemo(name); return; }
  const k = defs.get(name).key;
  queue = queue.then(async () => {
    let res;
    // updated_at is never sent: the database trigger sets it.
    const { updated_at: loadedAt, ...body } = row;
    const versioned = op === "update" && "updated_at" in row;
    if (op === "insert") res = await sb().from(name).insert(body).select().maybeSingle();
    else if (op === "update") {
      // Optimistic concurrency: the update only applies if the row still has the version this browser read.
      const v = versioned ? (vers.get(name)?.get(row[k]) ?? loadedAt) : null;
      let q = sb().from(name).update(body).eq(k, row[k]);
      if (v) q = q.eq("updated_at", v);
      res = await q.select().maybeSingle();
      if (versioned && !res.error && !res.data) {
        undo();
        toast(CONFLICT, 6000);
        await (defs.get(name).lazy && !loaded.has(name) ? reloadPart(name) : loadLive(name, isStaffNow, signedIn));
        changed();
        return;
      }
    }
    else res = await sb().from(name).delete().eq(k, row[k]);
    if (res.error) {
      undo();
      toast(`Couldn't save: ${safe(res.error)}`, 5000);
      changed();
      return;
    }
    // The database may fill in or correct fields (timestamps, guarded columns): keep its copy,
    // unless the record was edited again here meanwhile (that edit is still queued).
    if (res.data && op !== "remove") {
      const list = mem.get(name); const i = list.findIndex((x) => x[k] === row[k]);
      if (res.data.updated_at) { if (!vers.has(name)) vers.set(name, new Map()); vers.get(name).set(row[k], res.data.updated_at); }
      if (i >= 0) { if (list[i] === row) list[i] = res.data; else if (res.data.updated_at && "updated_at" in list[i]) list[i].updated_at = res.data.updated_at; }
    }
  }).catch((e) => { undo(); toast(`Couldn't save: ${safe(e)}`, 5000); changed(); });
}
/* Versions written by this browser (table -> id -> updated_at the database returned), so two quick
   edits of the same record don't trip over each other. Cleared whenever a table is read again. */
const vers = new Map();

function insert(name, row) {
  const k = defs.get(name).key;
  const r = { ...row };
  if (r[k] == null) r[k] = uid();
  const list = mem.get(name);
  list.unshift(r);
  send(name, "insert", r, () => { const i = list.findIndex((x) => x[k] === r[k]); if (i >= 0) list.splice(i, 1); });
  return clone(r);
}
function update(name, id, patch) {
  const k = defs.get(name).key;
  const list = mem.get(name);
  const i = list.findIndex((x) => x[k] === id);
  if (i < 0) return null;
  const before = list[i];
  const after = { ...before, ...patch, [k]: id };
  if (mode !== "live" && "updated_at" in before) after.updated_at = new Date().toISOString();   // live: the database sets it
  list[i] = after;
  send(name, "update", after, () => { const j = list.findIndex((x) => x[k] === id); if (j >= 0) list[j] = before; });
  return clone(after);
}
function remove(name, id) {
  const k = defs.get(name).key;
  const list = mem.get(name);
  const i = list.findIndex((x) => x[k] === id);
  if (i < 0) return false;
  const [gone] = list.splice(i, 1);
  send(name, "remove", gone, () => list.splice(i, 0, gone));
  return true;
}

/* Run a database function (live) or its demo twin, then reload the tables it changes.
   Used where a supplier may only act through a function (accept a job, price an add-on…). */
async function call(fn, args, demo, tables = []) {
  if (mode !== "live") { const r = demo(); changed(); return r; }
  const { data, error } = await sb().rpc(fn, args);
  if (error) { const msg = safe(error); toast(msg, 5000); return { error: msg }; }
  // A lazy table read only in part is reloaded for those rows; the rest are read in full.
  await Promise.all(tables.map((n) => (defs.get(n).lazy && !loaded.has(n) ? reloadPart(n) : loadLive(n, isStaffNow, signedIn))));
  changed();
  return data ?? true;
}

/* Read tables again from the database (live), e.g. after a function created rows. */
async function reload(names) {
  if (mode !== "live") return;
  await Promise.all(names.map((n) => (defs.get(n).lazy && !loaded.has(n) ? reloadPart(n) : loadLive(n, isStaffNow, signedIn))));
  changed();
}
function reloadPart(name) {
  const seen = fetched.get(name); if (!seen || !seen.size) return Promise.resolve();
  const byCol = new Map();
  for (const x of seen) { const [c, ...v] = x.split("="); if (!byCol.has(c)) byCol.set(c, []); byCol.get(c).push(v.join("=")); }
  seen.clear();
  return Promise.all([...byCol].map(([c, vs]) => fetchRows(name, c, vs)));
}

/* Demo only: put every table back to its demo rows. */
function reset(names) {
  for (const n of names || defs.keys()) { try { localStorage.removeItem(PREFIX + n); } catch {} loadDemo(n); }
}

function changed() { listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); }

/* One Click team members. Every module that assigns work to a person points here. */
define("staff", { order: "name", seed: () => (typeof STAFF !== "undefined" ? STAFF : []).map((name) => ({ id: "ST-" + name.toLowerCase(), user_id: null, name })) });

return {
  define, ready, all, get, insert, update, remove, reset, uid, call, need, fetch: fetchRows, reload,
  onChange: (f) => listeners.add(f),
  get mode() { return mode; },
  failed: () => [...failed],
  me: () => staffMe && clone(staffMe),
  isStaff: () => mode === "demo" || !!staffMe,
  staffGate
};
})();
