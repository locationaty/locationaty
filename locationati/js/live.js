/* Live backend (Supabase). When js/config.js has a URL and anon key, the
   marketplace reads and writes Supabase instead of browser storage.
   The app keeps working synchronously: data is loaded into memory once,
   reads come from memory, and saves update memory straight away and are
   written to Supabase in the background. Row level security in
   supabase/schema.sql decides what each visitor can read and change. */

window.LIVE = (() => {
"use strict";
const cfg = window.LOC_SUPABASE || {};
const enabled = !!(cfg.url && cfg.anonKey && window.supabase && window.supabase.createClient);
if (!enabled) return { enabled: false };

const sb = window.supabase.createClient(cfg.url, cfg.anonKey);
const clone = (o) => JSON.parse(JSON.stringify(o));
const PENDING = "loc_pending_vendor";
const AS = "loc_mk_as";
let toast = () => {};
const st = { user: null, admin: false, vendors: [], items: [], reqs: [], settings: null, flags: null, snap: { vendors: {}, items: {}, reqs: {} }, ro: { vendors: new Set(), items: new Set() } };

/* ---------- Row <-> app object ---------- */
const day = (s) => String(s || "").slice(0, 10);
const vFrom = (r) => ({ ...(r.data || {}), id: r.id, user_id: r.user_id ?? null, cat: r.cat, company: r.company, status: r.status || "Active", verified: !!r.verified, markup: r.markup ?? null, created: day(r.created_at) });
const vTo = (v) => { const { id, user_id, cat, company, status, verified, markup, created, password, ...data } = v; return { id, user_id: user_id ?? null, cat, company, status: status || "Active", verified: !!verified, markup: markup === "" || markup == null ? null : +markup, data }; };
const iFrom = (r) => ({ ...(r.data || {}), id: r.id, vendor: r.vendor_id, cat: r.cat, status: r.status, price: r.price == null ? "" : +r.price, views: r.views || 0, created: day(r.created_at) });
const iTo = (i) => { const { id, vendor, cat, status, price, views, created, ...data } = i; return { id, vendor_id: vendor, cat, status, price: price === "" || price == null ? null : +price, data }; };
const rFrom = (r) => ({ ...(r.data || {}), ref: r.ref, item: r.item_id, vendor: r.vendor_id, status: r.status, created: String(r.created_at || "").slice(0, 16) });
const rTo = (q) => { const { ref, item, vendor, status, created, fresh, ...data } = q; return { ref, item_id: item, vendor_id: vendor, status, data }; };
const MAP = { vendors: { table: "vendors", key: "id", to: vTo }, items: { table: "items", key: "id", to: iTo }, reqs: { table: "requests", key: "ref", to: rTo } };

function fail(what, err) {
  console.error(what, err);
  toast(`${what}: ${err?.message || "check your connection"}`, 5000);
}

/* ---------- Load everything this visitor is allowed to see ---------- */
/* The saved sign-in is read from this browser (no network), so the operations data (js/db.js)
   can start loading at the same time as the marketplace. */
let firstSession = sb.auth.getSession();
async function sessionUser() { const { data: { session } } = await firstSession; return session?.user || null; }
async function load() {
  const { data: { session } } = await firstSession;
  firstSession = sb.auth.getSession();   // later reloads (after sign-in or sign-out) read it fresh
  st.user = session?.user || null;
  // Everything this visitor may read, in one round of parallel requests.
  const none = Promise.resolve({ data: null });
  const [mi, pv, fl, ad, v2, i2, r2, s2] = await Promise.all([
    sb.from("market_items").select("*"),
    sb.from("public_vendors").select("*"),
    sb.rpc("review_flags"),
    st.user ? sb.rpc("is_admin") : Promise.resolve({ data: false }),
    st.user ? sb.from("vendors").select("*") : none,
    st.user ? sb.from("items").select("*").order("created_at", { ascending: false }) : none,
    st.user ? sb.from("requests").select("*").order("created_at", { ascending: false }) : none,
    st.user ? sb.from("settings").select("*").eq("id", 1).maybeSingle() : none   // only admins get a row
  ]);
  for (const r of [mi, pv]) if (r.error) throw r.error;
  st.admin = !!ad.data;
  st.flags = fl.data || null;
  const vendors = new Map(pv.data.map((r) => [r.id, vFrom(r)]));
  const items = new Map(mi.data.map((r) => [r.id, iFrom(r)]));
  st.ro = { vendors: new Set(vendors.keys()), items: new Set(items.keys()) };
  st.snap = { vendors: {}, items: {}, reqs: {} };
  let reqs = [];
  st.settings = null;
  if (st.user) {
    for (const r of [v2, i2, r2]) if (r.error) throw r.error;
    for (const r of v2.data) { const v = vFrom(r); vendors.set(v.id, v); st.ro.vendors.delete(v.id); st.snap.vendors[v.id] = JSON.stringify(v); }
    for (const r of i2.data) { const i = iFrom(r); items.set(i.id, i); st.ro.items.delete(i.id); st.snap.items[i.id] = JSON.stringify(i); }
    reqs = r2.data.map(rFrom);
    reqs.forEach((q) => { st.snap.reqs[q.ref] = JSON.stringify(q); });
    st.settings = st.admin && s2.data ? s2.data.data : null;
  }
  // Newest first, like the demo data.
  st.vendors = [...vendors.values()];
  st.items = [...items.values()].sort((a, b) => String(b.created).localeCompare(String(a.created)));
  st.reqs = reqs;
  // A supplier who confirmed their email: create the profile they filled in at sign-up.
  if (st.user && !st.vendors.some((v) => v.user_id === st.user.id)) {
    let pending = null; try { pending = JSON.parse(localStorage.getItem(PENDING) || "null"); } catch {}
    if (pending && pending.email?.toLowerCase() === st.user.email?.toLowerCase()) {
      const { error } = await sb.from("vendors").insert(vTo({ ...pending, user_id: st.user.id }));
      if (!error) { localStorage.removeItem(PENDING); return load(); }
      fail("Couldn't create your supplier profile", error);
    }
  }
}

/* ---------- Save: diff against what was loaded, write the changes ---------- */
const dataUrlToBlob = async (u) => (await fetch(u)).blob();
async function uploadPhotos(item) {
  const photos = item.photos || [];
  if (!photos.some((p) => /^data:/.test(p))) return item;
  const out = [];
  for (const p of photos) {
    if (!/^data:/.test(p)) { out.push(p); continue; }
    const path = `${st.user.id}/${item.id}-${Date.now()}-${Math.floor(Math.random() * 1e6)}.jpg`;
    const { error } = await sb.storage.from("listing-photos").upload(path, await dataUrlToBlob(p), { contentType: "image/jpeg", upsert: false });
    if (error) { fail("Photo upload failed", error); out.push(p); continue; }
    out.push(sb.storage.from("listing-photos").getPublicUrl(path).data.publicUrl);
  }
  return { ...item, photos: out };
}

let queue = Promise.resolve();
function save(kind, list) {
  const { table, key, to } = MAP[kind];
  const snap = st.snap[kind];
  const ro = st.ro[kind] || new Set();
  const inserts = [], updates = [], deletes = [];
  for (const x of list) {
    const id = x[key], json = JSON.stringify(x);
    if (snap[id] === json) continue;
    if (snap[id] === undefined) { if (!ro.has(id)) inserts.push(x); }
    else updates.push(x);
  }
  const ids = new Set(list.map((x) => x[key]));
  for (const id of Object.keys(snap)) if (!ids.has(id)) deletes.push(id);
  st[kind] = clone(list);
  if (!inserts.length && !updates.length && !deletes.length) return true;
  queue = queue.then(async () => {
    for (let x of [...inserts, ...updates]) {
      const isNew = inserts.includes(x);
      if (kind === "items" && st.user) {
        const up = await uploadPhotos(x);
        if (up !== x) { x = up; const i = st.items.findIndex((y) => y.id === x.id); if (i >= 0) st.items[i] = clone(x); }
      }
      const row = to(x);
      const res = isNew ? await sb.from(table).insert(row) : await sb.from(table).update(row).eq(key, x[key]);
      if (res.error) { fail("Couldn't save", res.error); continue; }
      if (kind !== "reqs" || st.user) st.snap[kind][x[key]] = JSON.stringify(x);
    }
    for (const id of deletes) {
      const { error } = await sb.from(table).delete().eq(key, id);
      if (error) fail("Couldn't delete", error); else delete st.snap[kind][id];
    }
  }).catch((e) => fail("Couldn't save", e));
  return true;
}

function saveSettings(s) {
  st.settings = clone(s);
  queue = queue.then(async () => {
    const { error } = await sb.from("settings").upsert({ id: 1, data: s });
    if (error) fail("Couldn't save settings", error);
  });
  return true;
}

/* ---------- Accounts ---------- */
const me = () => {
  if (!st.user) return null;
  let as = null; try { as = localStorage.getItem(AS); } catch {}
  if (st.admin && as) { const v = st.vendors.find((x) => x.id === as); if (v) return clone(v); }
  const v = st.vendors.find((x) => x.user_id === st.user.id);
  return v ? clone(v) : null;
};
async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  try { localStorage.removeItem(AS); } catch {}
  await load();
  return { ok: true };
}
/* vendor: the profile filled in at sign-up (no id/user_id yet). */
async function signUp(email, password, vendor) {
  if (!st.user) {
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) return { error: error.message };
    if (!data.session) { localStorage.setItem(PENDING, JSON.stringify({ ...vendor, email })); return { confirm: true }; }
    st.user = data.session.user;
  }
  const { error } = await sb.from("vendors").insert(vTo({ ...vendor, user_id: st.user.id }));
  if (error) return { error: error.message };
  await load();
  return { ok: true };
}
async function adminSignUp(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) return { error: error.message };
  if (!data.session) return { confirm: true };
  await load();
  return { ok: true };
}
async function signOut() {
  await sb.auth.signOut();
  try { localStorage.removeItem(AS); } catch {}
  await load();
}
function actAs(id) { try { localStorage.setItem(AS, id); } catch {} }
function bumpViews(id) { sb.rpc("bump_views", { item: id }).then(({ error }) => { if (error) console.warn(error); }); }

/* Admin: copy the demo suppliers, listings and requests into the database. */
async function loadDemo(vendors, items, reqs) {
  const v = await sb.from("vendors").upsert(vendors.map((x) => vTo({ ...x, user_id: null })), { onConflict: "id", ignoreDuplicates: true });
  if (v.error) return { error: v.error.message };
  const i = await sb.from("items").upsert(items.map(iTo), { onConflict: "id", ignoreDuplicates: true });
  if (i.error) return { error: i.error.message };
  for (const r of reqs) await sb.from("requests").upsert(rTo(r), { onConflict: "ref", ignoreDuplicates: true });
  await load();
  return { ok: true };
}

/* A visitor's booking request: the database checks it, makes the reference number and returns it.
   The same key again returns the same reference instead of a second request (supabase/bookings.sql). */
async function submitRequest(item, data, key) {
  const { data: ref, error } = await sb.rpc("submit_request", { p_item: item, p_data: data, p_key: key });
  return error ? { error: error.message } : { ref };
}

return {
  enabled: true,
  client: sb,
  async init(opts) { toast = opts.toast || toast; await load(); sb.auth.onAuthStateChange((ev) => { if (ev === "TOKEN_REFRESHED") return; }); },
  reload: load,
  get: (kind) => clone(st[kind]),
  save, saveSettings,
  settings: () => (st.settings ? clone(st.settings) : null),
  flags: () => st.flags,
  user: () => st.user,
  sessionUser,
  isAdmin: () => st.admin,
  me, signIn, signUp, adminSignUp, signOut, actAs, bumpViews, loadDemo, submitRequest
};
})();
