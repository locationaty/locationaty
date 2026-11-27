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

/* opt.own: signed-in suppliers also read this table (row level security returns only their own rows);
   a string names the view they read instead (one that leaves out internal columns). */
function define(name, opt = {}) {
  defs.set(name, { key: opt.key || "id", seed: opt.seed || [], view: opt.view || null, order: opt.order || null, own: opt.own || null });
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

async function loadLive(name, staff, user) {
  const d = defs.get(name);
  // Staff read the table itself (RLS lets them). Suppliers read their own rows. Visitors read the public view, if the table has one.
  const src = staff ? name : user && d.own ? (d.own === true ? name : d.own) : d.view;
  if (!src) { mem.set(name, []); return; }
  let q = sb().from(src).select("*");
  if (d.order) q = q.order(d.order, { ascending: true });
  const { data, error } = await q;
  if (error) { console.warn(`${src}:`, error.message); mem.set(name, []); return; }
  mem.set(name, data);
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
  let staff = false;
  const user = LIVE.user();
  signedIn = !!user;
  if (user) {
    const { data } = await sb().rpc("is_staff");
    staff = !!data;
  }
  isStaffNow = staff;
  await Promise.all([...defs.keys()].map((n) => loadLive(n, staff, !!user)));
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
    if (op === "insert") res = await sb().from(name).insert(row).select().maybeSingle();
    else if (op === "update") res = await sb().from(name).update(row).eq(k, row[k]).select().maybeSingle();
    else res = await sb().from(name).delete().eq(k, row[k]);
    if (res.error) {
      undo();
      toast(`Couldn't save: ${res.error.message}`, 5000);
      changed();
      return;
    }
    // The database may fill in or correct fields (timestamps, guarded columns): keep its copy.
    if (res.data && op !== "remove") {
      const list = mem.get(name); const i = list.findIndex((x) => x[k] === row[k]);
      if (i >= 0) list[i] = res.data;
    }
  }).catch((e) => { undo(); toast(`Couldn't save: ${e.message || "check your connection"}`, 5000); changed(); });
}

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
  if ("updated_at" in before) after.updated_at = new Date().toISOString();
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
  if (error) { toast(error.message, 5000); return { error: error.message }; }
  await Promise.all(tables.map((n) => loadLive(n, isStaffNow, signedIn)));
  changed();
  return data ?? true;
}

/* Demo only: put every table back to its demo rows. */
function reset(names) {
  for (const n of names || defs.keys()) { try { localStorage.removeItem(PREFIX + n); } catch {} loadDemo(n); }
}

function changed() { listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); }

/* One Click team members. Every module that assigns work to a person points here. */
define("staff", { order: "name", seed: () => (typeof STAFF !== "undefined" ? STAFF : []).map((name) => ({ id: "ST-" + name.toLowerCase(), user_id: null, name })) });

return {
  define, ready, all, get, insert, update, remove, reset, uid, call,
  onChange: (f) => listeners.add(f),
  get mode() { return mode; },
  me: () => staffMe && clone(staffMe),
  isStaff: () => mode === "demo" || !!staffMe
};
})();
