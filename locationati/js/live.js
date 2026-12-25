/* Live backend (Supabase). When js/config.js has a URL and anon key, the
   marketplace reads and writes Supabase instead of browser storage.
   The app keeps working synchronously: data is loaded into memory once,
   reads come from memory, and saves update memory straight away and are
   written to Supabase in the background. Row level security in
   supabase/schema.sql decides what each visitor can read and change. */

window.LIVE = (() => {
"use strict";
/* Database and network errors are not shown as they are (SQL, table names, codes and ids mean
   nothing to a visitor and say too much). Plain sentences the database raises on purpose, like
   "Too many requests for this listing. Please try again in a few minutes.", are shown. */
const GENERIC = "Something went wrong. Please try again.";
const TECH = /relation|violates|constraint|permission denied|jwt|syntax|column|function|pgrst|duplicate key|null value|row-level|row level|schema|invalid input|uuid|operator|does not exist|stack|undefined|\bat \S+:\d+|\b(?:\d{5}|[0-9A-Z]{2}\d{3})\b|[{}<>\[\]]|::|\b(?:select|insert|update|delete) /i;
function safeError(err) {
  const msg = String((err && (err.message || err.error_description || err.msg)) || (typeof err === "string" ? err : "")).trim();
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(msg)) return "Couldn't reach the server. Check your connection and try again.";
  if (!msg || msg.length > 200 || TECH.test(msg)) { if (err) console.error(err); return GENERIC; }
  return msg;
}
const cfg = window.LOC_SUPABASE || {};
const enabled = !!(cfg.url && cfg.anonKey && window.supabase && window.supabase.createClient);
if (!enabled) return { enabled: false, safeError };

const sb = window.supabase.createClient(cfg.url, cfg.anonKey);
const clone = (o) => JSON.parse(JSON.stringify(o));
const PENDING = "loc_pending_vendor";
const AS = "loc_mk_as";
let toast = () => {};
let hooks = {};              // from app.js: onAuth (after sign-in/out), onSignedOut, onRecovery, onReload
const st = { user: null, admin: false, vendors: [], items: [], reqs: [], settings: null, flags: null, snap: { vendors: {}, items: {}, reqs: {} }, ro: { vendors: new Set(), items: new Set() },
  ver: { vendors: {}, items: {} },   // each row's updated_at as last read or written: the version an update must still match
  recovery: false, notice: "", signingOut: false,
  member: null };   // the signed-in person's place on a supplier's team (supplier_portal.sql), if they aren't an owner
const VERSIONED = new Set(["vendors", "items"]);   // tables with updated_at (requests has none)
const CONFLICT = "Someone else changed this record. We reloaded the latest version.";

/* ---------- Row <-> app object ---------- */
const day = (s) => String(s || "").slice(0, 10);
const vFrom = (r) => ({ ...(r.data || {}), id: r.id, user_id: r.user_id ?? null, cat: r.cat, company: r.company, status: r.status || "Active", verified: !!r.verified, markup: r.markup ?? null, created: day(r.created_at), ...(r.team_limit != null ? { team_limit: r.team_limit } : {}) });
// team_limit is its own column (supplier_portal.sql). It's sent only when the row was read with it, so this
// keeps working on a database where that file hasn't been run yet; only an admin's change to it is kept.
const vTo = (v) => { const { id, user_id, cat, company, status, verified, markup, created, password, team_limit, member, role, ...data } = v; return { id, user_id: user_id ?? null, cat, company, status: status || "Active", verified: !!verified, markup: markup === "" || markup == null ? null : +markup, ...(Number.isInteger(team_limit) ? { team_limit } : {}), data }; };
const iFrom = (r) => ({ ...(r.data || {}), id: r.id, vendor: r.vendor_id, cat: r.cat, status: r.status, price: r.price == null ? "" : +r.price, views: r.views || 0, created: day(r.created_at) });
const iTo = (i) => { const { id, vendor, cat, status, price, views, created, ...data } = i; return { id, vendor_id: vendor, cat, status, price: price === "" || price == null ? null : +price, data }; };
// The supplier's answer (available, price, note) has its own columns (supplier_portal.sql); the database
// keeps who answered and when, and only the owner or a manager can set the price.
const rFrom = (r) => ({ ...(r.data || {}), ref: r.ref, item: r.item_id, vendor: r.vendor_id, status: r.status, created: String(r.created_at || "").slice(0, 16),
  ...("available" in r ? { available: r.available, quote: r.supplier_quote == null ? null : +r.supplier_quote, answerNote: r.supplier_note ?? null, answeredAt: r.answered_at ? String(r.answered_at).slice(0, 16) : null } : {}) });
const rTo = (q) => { const { ref, item, vendor, status, created, fresh, available, quote, answerNote, answeredAt, ...data } = q; return { ref, item_id: item, vendor_id: vendor, status, data,
  ...(available !== undefined ? { available } : {}), ...(quote !== undefined ? { supplier_quote: quote === "" ? null : quote } : {}), ...(answerNote !== undefined ? { supplier_note: answerNote } : {}) }; };
const MAP = { vendors: { table: "vendors", key: "id", to: vTo }, items: { table: "items", key: "id", to: iTo }, reqs: { table: "requests", key: "ref", to: rTo } };

function fail(what, err) {
  console.error(what, err);
  toast(`${what}: ${safeError(err)}`, 5000);
}

/* ---------- Load everything this visitor is allowed to see ---------- */
/* The saved sign-in is read from this browser (no network), so the operations data (js/db.js)
   can start loading at the same time as the marketplace. */
let firstSession = sb.auth.getSession(), started = false;
// Only the start-up read is shared: a promise made earlier would still hold the session from before a sign-in.
const readSession = () => (started ? sb.auth.getSession() : firstSession);
async function sessionUser() { const { data: { session } } = await readSession(); return session?.user || null; }
async function load() {
  const { data: { session } } = await readSession();
  started = true;                        // later reloads (after sign-in or sign-out) read it fresh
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
  st.ver = { vendors: {}, items: {} };
  let reqs = [];
  st.settings = null;
  if (st.user) {
    for (const r of [v2, i2, r2]) if (r.error) throw r.error;
    for (const r of v2.data) { const v = vFrom(r); vendors.set(v.id, v); st.ro.vendors.delete(v.id); st.snap.vendors[v.id] = JSON.stringify(v); if (r.updated_at) st.ver.vendors[v.id] = r.updated_at; }
    for (const r of i2.data) { const i = iFrom(r); items.set(i.id, i); st.ro.items.delete(i.id); st.snap.items[i.id] = JSON.stringify(i); if (r.updated_at) st.ver.items[i.id] = r.updated_at; }
    reqs = r2.data.map(rFrom);
    reqs.forEach((q) => { st.snap.reqs[q.ref] = JSON.stringify(q); });
    st.settings = st.admin && s2.data ? s2.data.data : null;
  }
  // Newest first, like the demo data.
  st.vendors = [...vendors.values()];
  st.items = [...items.values()].sort((a, b) => String(b.created).localeCompare(String(a.created)));
  st.reqs = reqs;
  // Someone a supplier invited to their team: their access comes from vendor_members, not from owning a supplier.
  st.member = null; st.fee = null;
  if (st.user && !st.admin && !st.vendors.some((v) => v.user_id === st.user.id)) {
    const { data, error } = await sb.rpc("join_supplier_team");
    if (error) console.warn("team membership", error.code || "");
    else if (data && data.vendor_id) st.member = data;
  }
  // The fee on this supplier's own rates. Empty when Settings keeps the client price private.
  if (st.user && !st.admin && (st.member || st.vendors.some((v) => v.user_id === st.user.id))) {
    const { data, error } = await sb.rpc("supplier_fee");
    if (error) console.warn("supplier fee", error.code || "");
    else st.fee = data || null;
  }
  // A supplier who confirmed their email: create the profile they filled in at sign-up.
  if (st.user && !st.member && !st.vendors.some((v) => v.user_id === st.user.id)) {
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
let reloads = 0;             // bumped when a conflict reloads everything: writes queued before it are dropped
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
  const gen = reloads;
  queue = queue.then(async () => {
    const versioned = VERSIONED.has(kind) && !!st.user;
    for (let x of [...inserts, ...updates]) {
      if (gen !== reloads) return;   // the data was reloaded after a conflict: these edits were made on the old copy
      const isNew = inserts.includes(x);
      if (kind === "items" && st.user) {
        const up = await uploadPhotos(x);
        if (up !== x) { x = up; const i = st.items.findIndex((y) => y.id === x.id); if (i >= 0) st.items[i] = clone(x); }
      }
      const row = to(x);
      let res;
      if (isNew) res = versioned ? await sb.from(table).insert(row).select("updated_at") : await sb.from(table).insert(row);
      else if (versioned) {
        // Optimistic concurrency: only write if the row is still the version this browser last read or wrote.
        // updated_at itself is never sent; the database trigger sets it.
        const v = st.ver[kind][x[key]];
        let q = sb.from(table).update(row).eq(key, x[key]);
        if (v) q = q.eq("updated_at", v);
        res = await q.select("updated_at");
        if (!res.error && Array.isArray(res.data) && !res.data.length) { await conflict(); return; }
      } else res = await sb.from(table).update(row).eq(key, x[key]);
      if (res.error) { fail("Couldn't save", res.error); continue; }
      if (versioned && Array.isArray(res.data) && res.data[0]?.updated_at) st.ver[kind][x[key]] = res.data[0].updated_at;
      if (kind !== "reqs" || st.user) st.snap[kind][x[key]] = JSON.stringify(x);
    }
    for (const id of deletes) {
      if (gen !== reloads) return;
      const { error } = await sb.from(table).delete().eq(key, id);
      if (error) fail("Couldn't delete", error); else { delete st.snap[kind][id]; if (st.ver[kind]) delete st.ver[kind][id]; }
    }
  }).catch((e) => fail("Couldn't save", e));
  return true;
}
/* Someone else saved the record first (or it was removed): show the latest data instead of overwriting it. */
async function conflict() {
  reloads++;
  toast(CONFLICT, 6000);
  try { await load(); } catch (e) { fail("Couldn't reload", e); }
  if (hooks.onReload) hooks.onReload();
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
  if (v) return clone(v);
  if (st.member) {
    // A team member works inside their supplier's portal with what their role allows. The database decides
    // what they can read and change; this only shapes the screens.
    const m = st.member, pub = st.vendors.find((x) => x.id === m.vendor_id) || {};
    return { ...clone(pub), id: m.vendor_id, company: m.company, cat: m.cat, status: m.status, verified: !!m.verified, member: true, role: m.role, name: m.name, email: st.user.email };
  }
  return null;
};
async function afterAuth() { if (hooks.onAuth) await hooks.onAuth(); }
async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) { console.warn("sign-in refused", error.status || "", error.code || ""); return { error: /confirm/i.test(error.message || "") ? "confirm" : "invalid" }; }
  try { localStorage.removeItem(AS); } catch {}
  st.notice = "";
  try { await load(); } catch (e) { console.error(e); return { error: "unavailable" }; }
  await afterAuth();
  return { ok: true };
}
/* ---------- Confirmation emails ----------
   Supabase sends them (through the SMTP service set in its dashboard, see SETUP_LIVE.md). The link comes
   back to this site with ?confirmed=portal or ?confirmed=ops, which app.js reads to open the right page. */
const backTo = (to) => ({ emailRedirectTo: `${location.origin}${location.pathname}?confirmed=${to}` });
const MAIL_FAILED = "We couldn't send the confirmation email just now. Please try again in a few minutes.";
function signUpError(error) {
  const msg = error.message || "", code = error.code || "";
  if (/registered|exists/i.test(msg)) return "exists";
  if (/^over_|email_address_not_authorized/.test(code) || /rate limit|not authorized|sending .*email/i.test(msg)) { console.warn("confirmation email", error.status || "", code); return MAIL_FAILED; }
  return safeError(error);
}
/* Create the login. With "Confirm email" on, Supabase answers a sign-up for an address that already has a
   confirmed login with a stand-in user that has no identities, and sends no email. */
async function createLogin(email, password, to) {
  const { data, error } = await sb.auth.signUp({ email, password, options: backTo(to) });
  if (error) return { error: signUpError(error) };
  if (!data.session && data.user && Array.isArray(data.user.identities) && !data.user.identities.length) return { error: "exists" };
  return data.session ? { session: data.session } : { confirm: true };
}
/* Send the confirmation link again. A success never says whether the email has an account. */
async function resendConfirm(email, to = "portal") {
  const { error } = await sb.auth.resend({ type: "signup", email, options: backTo(to) });
  if (!error) return { ok: true };
  console.warn("resend confirmation", error.status || "", error.code || "");
  return { error: error.status === 429 ? "Please wait a minute before asking for another link." : MAIL_FAILED };
}
/* vendor: the profile filled in at sign-up (no user_id yet). */
async function signUp(email, password, vendor) {
  if (!st.user) {
    const r = await createLogin(email, password, "portal");
    if (r.error) return r;
    if (r.confirm) { localStorage.setItem(PENDING, JSON.stringify({ ...vendor, email })); return r; }
    st.user = r.session.user;
  }
  const { error } = await sb.from("vendors").insert(vTo({ ...vendor, user_id: st.user.id }));
  if (error) {
    console.error(error);
    // 23505 = unique violation: this login already has a profile, or (very unlikely) the new supplier id was taken.
    if (error.code === "23505") return /user_id/i.test(error.message || "") ? { error: "You already have a supplier profile. Sign in to open it." } : { error: "We couldn't save your profile just now. Please press Create account again.", retry: true };
    return { error: safeError(error) };
  }
  await load();
  await afterAuth();
  return { ok: true };
}
async function adminSignUp(email, password) {
  const r = await createLogin(email, password, "ops");
  if (r.error) return { error: r.error === "exists" ? "That email already has an account. Sign in instead." : r.error };
  if (r.confirm) return r;
  await load();
  await afterAuth();
  return { ok: true };
}
/* An invited team member makes their login. They join the team when they sign in with the confirmed email. */
async function signUpMember(email, password) {
  const r = await createLogin(email, password, "portal");
  if (r.error) return { error: r.error === "exists" ? "That email already has a login. Sign in instead." : r.error };
  if (r.confirm) return r;
  st.user = r.session.user;
  try { await load(); } catch (e) { return { error: safeError(e) }; }
  await afterAuth();
  return { ok: true, member: !!st.member };
}
async function signOut() {
  st.signingOut = true;
  try { await sb.auth.signOut(); } catch (e) { console.warn(e); }
  st.signingOut = false;
  clearPrivate();
  st.notice = "";
  await load().catch((e) => console.error(e));
  await afterAuth();
}
/* Forget everything that belonged to the signed-in account (used on sign-out and when the session ends). */
function clearPrivate() {
  st.user = null; st.admin = false; st.recovery = false; st.settings = null; st.reqs = []; st.member = null;
  st.vendors = st.vendors.filter((v) => st.ro.vendors.has(v.id));
  st.items = st.items.filter((i) => st.ro.items.has(i.id));
  st.snap = { vendors: {}, items: {}, reqs: {} }; st.ver = { vendors: {}, items: {} };
  try { localStorage.removeItem(AS); } catch {}
}
/* Password reset. The answer never says whether the email has an account. */
async function resetPassword(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + "#/account/reset" });
  if (error) console.warn("reset request", error.status || "", error.code || "");
  return { ok: true };
}
async function updatePassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) {
    console.warn("password update", error.status || "", error.code || "");
    if (/session|jwt|expired|not authenticated|missing/i.test(error.message || "")) return { error: "This reset link has expired. Ask for a new one." };
    if (/different|same/i.test(error.message || "")) return { error: "Choose a password you haven't used for this account." };
    if (/weak|short|characters/i.test(error.message || "")) return { error: "That password is too weak. Use at least 8 characters." };
    return { error: safeError(error) };
  }
  st.recovery = false;
  return { ok: true };
}
/* A reset link whose tokens supabase-js could not read itself (e.g. two # in the address). */
async function useRecoveryTokens(access_token, refresh_token) {
  const { data, error } = await sb.auth.setSession({ access_token, refresh_token });
  if (error || !data?.session) { console.warn("recovery link", error?.status || ""); return { error: true }; }
  st.recovery = true; st.user = data.session.user;
  return { ok: true };
}
function actAs(id) { try { localStorage.setItem(AS, id); } catch {} }
function bumpViews(id) { sb.rpc("bump_views", { item: id }).then(({ error }) => { if (error) console.warn(error); }); }

/* Admin: copy the demo suppliers, listings and requests into the database. */
async function loadDemo(vendors, items, reqs) {
  const v = await sb.from("vendors").upsert(vendors.map((x) => vTo({ ...x, user_id: null })), { onConflict: "id", ignoreDuplicates: true });
  if (v.error) return { error: safeError(v.error) };
  const i = await sb.from("items").upsert(items.map(iTo), { onConflict: "id", ignoreDuplicates: true });
  if (i.error) return { error: safeError(i.error) };
  for (const r of reqs) await sb.from("requests").upsert(rTo(r), { onConflict: "ref", ignoreDuplicates: true });
  await load();
  return { ok: true };
}

/* A visitor's booking request: the database checks it, makes the reference number and returns it.
   The same key again returns the same reference instead of a second request (supabase/bookings.sql). */
async function submitRequest(item, data, key) {
  const { data: ref, error } = await sb.rpc("submit_request", { p_item: item, p_data: data, p_key: key });
  return error ? { error: safeError(error) } : { ref };
}

/* Session changes, including ones made in another tab (sign-out there, or the session expiring).
   Registered as soon as the client exists so a password-reset link's event is never missed. */
sb.auth.onAuthStateChange((ev) => {
  if (ev === "PASSWORD_RECOVERY") { st.recovery = true; if (hooks.onRecovery) setTimeout(hooks.onRecovery); return; }
  if (ev !== "SIGNED_OUT" || st.signingOut || !st.user) return;
  clearPrivate();
  st.notice = "You've been signed out. Please sign in again.";
  if (hooks.onSignedOut) setTimeout(hooks.onSignedOut);
});

return {
  enabled: true,
  client: sb,
  async init(opts) { toast = opts.toast || toast; hooks = opts; await load(); },
  reload: load,
  get: (kind) => clone(st[kind]),
  save, saveSettings,
  settings: () => (st.settings ? clone(st.settings) : null),
  flags: () => st.flags,
  fee: () => st.fee || null,
  user: () => st.user,
  sessionUser,
  isAdmin: () => st.admin,
  inRecovery: () => st.recovery,
  takeNotice: () => { const n = st.notice; st.notice = ""; return n; },
  safeError,
  me, uploadPhotos, signIn, signUp, signUpMember, adminSignUp, resendConfirm, signOut, resetPassword, updatePassword, useRecoveryTokens, actAs, bumpViews, loadDemo, submitRequest
};
})();
