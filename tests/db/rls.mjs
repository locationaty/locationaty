// Row level security and permission tests for supabase/*.sql, run against the local
// stand-in that run.sh builds. Every test runs in its own transaction and is rolled back,
// so the seed data stays the same for every test and the order doesn't matter.
//
// Acting as someone works the way PostgREST does it: SET ROLE anon/authenticated plus the
// request.jwt.claim(s) settings that auth.uid() reads.
//
// Output: one line per test (PASS / FAIL / INFO), the table and view matrices, and a summary.
// Exit code 1 if any test FAILs.
import pg from "pg";

const DB_URL = process.env.DB_URL;
if (!DB_URL) { console.error("DB_URL is not set (run tests/db/run.sh)"); process.exit(2); }
if (/supabase\.(co|com|net)/.test(DB_URL)) { console.error("Refusing to run against a hosted Supabase database."); process.exit(2); }

pg.types.setTypeParser(1082, (v) => v); // dates as plain YYYY-MM-DD
const db = new pg.Client({ connectionString: DB_URL });
await db.connect();

// ---------- People ----------
const U = {
  admin: "00000000-0000-4000-a000-000000000001",
  a: "00000000-0000-4000-a000-00000000000a", // supplier A → V-TA
  b: "00000000-0000-4000-a000-00000000000b", // supplier B → V-TB
  staff: "00000000-0000-4000-a000-000000000005",
  plain: "00000000-0000-4000-a000-000000000009", // signed up, no supplier
  plain2: "00000000-0000-4000-a000-000000000010", // second plain user (target of impersonation tests)
};
const ACT = {
  anon: { name: "anon", role: "anon" },
  plain: { name: "plain user", role: "authenticated", uid: U.plain },
  supA: { name: "supplier A", role: "authenticated", uid: U.a },
  supB: { name: "supplier B", role: "authenticated", uid: U.b },
  staff: { name: "staff", role: "authenticated", uid: U.staff },
  admin: { name: "admin", role: "authenticated", uid: U.admin },
};

// ---------- Plumbing ----------
async function actAs(actor) {
  const claims = actor.uid ? { sub: actor.uid, role: actor.role } : { role: actor.role };
  await db.query(
    "select set_config('role', $1, true), set_config('request.jwt.claim.sub', $2, true), set_config('request.jwt.claim.role', $1, true), set_config('request.jwt.claims', $3, true)",
    [actor.role, actor.uid || "", JSON.stringify(claims)],
  );
}
async function asSuper() {
  await db.query("reset role");
  await db.query("select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true)");
}
async function q(sql, params) {
  try {
    await db.query("savepoint s");
    const r = await db.query(sql, params);
    await db.query("release savepoint s");
    return { ok: true, rows: r.rows, n: r.rowCount };
  } catch (e) {
    await db.query("rollback to savepoint s");
    return { ok: false, error: e.message, code: e.code, rows: [], n: 0 };
  }
}
// Run fn inside a transaction that is always rolled back.
async function tx(fn) {
  await db.query("begin");
  try { return await fn(); } finally { await db.query("rollback"); }
}
// One statement as an actor, rolled back.
const run = (actor, sql, params) => tx(async () => { await actAs(actor); return q(sql, params); });
// A statement as an actor, then a read-back as superuser in the same (rolled-back) transaction.
const runCheck = (actor, sql, params, checkSql, checkParams) => tx(async () => {
  await actAs(actor);
  const r = await q(sql, params);
  await asSuper();
  const c = await q(checkSql, checkParams);
  return { r, c };
});
const isRls = (r) => !r.ok && /row-level security/.test(r.error);
const isPerm = (r) => !r.ok && r.code === "42501" && !/row-level security/.test(r.error);
const isCheck = (r) => !r.ok && /check constraint/.test(r.error);
const short = (r) => (r.ok ? `ok, ${r.n} row(s)` : `error: ${r.error}`);
const pad = (s, n) => String(s).padEnd(n);

const results = [];
function rec(id, status, name, detail) {
  results.push({ id, status, name, detail });
  console.log(`${status.padEnd(4)}  ${id.padEnd(10)} ${name}${detail ? `\n                 ${String(detail).replace(/\n/g, "\n                 ")}` : ""}`);
}
const check = (id, ok, name, detail) => rec(id, ok ? "PASS" : "FAIL", name, detail);
const section = (t) => console.log(`\n--- ${t} ---`);

// ---------- Seed (committed; tests roll back) ----------
async function seed() {
  await db.query("begin");
  await asSuper();
  // Triggers check is_admin() through auth.uid(): seed with the admin's claim so guards keep our values.
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [U.admin]);
  const users = [[U.admin, "admin@example.test"], [U.a, "a@example.test"], [U.b, "b@example.test"], [U.staff, "staff@example.test"],
                 [U.plain, "plain@example.test"], [U.plain2, "plain2@example.test"]];
  for (const [id, email] of users) {
    await db.query("insert into auth.users (id, email, aud, role, created_at, updated_at) values ($1, $2, 'authenticated', 'authenticated', now(), now())", [id, email]);
  }
  await db.query("insert into public.admins (user_id) values ($1)", [U.admin]);
  await db.query("insert into public.staff (id, user_id, name) values ('ST-test', $1, 'Test Staff')", [U.staff]);
  const secretData = (who) => JSON.stringify({ contact: `${who} Person`, phone: "+966500000001", email: `${who}@supplier.example.test`,
    city: "Riyadh", about: `About ${who}`, payout: { iban: "SA-FAKE-IBAN" } });
  await db.query(`insert into public.vendors (id, user_id, cat, company, markup, data) values
    ('V-TA', $1, 'cameras', 'Supplier A', null, $3), ('V-TB', $2, 'casting', 'Supplier B', 25, $4),
    ('V-TD', null, 'vehicles', 'Demo Supplier D', null, '{}')`, [U.a, U.b, secretData("a"), secretData("b")]);
  await db.query("insert into public.vendors (id, user_id, cat, company, status, data) values ('V-TC', null, 'production', 'Paused Supplier C', 'Paused', '{}')");
  await db.query(`insert into public.items (id, vendor_id, cat, status, price, data) values
    ('ITM-A1', 'V-TA', 'cameras', 'live', 1000, '{"title":"A camera","qty":1,"f":{"week":5000,"deposit":20000}}'),
    ('ITM-A2', 'V-TA', 'cameras', 'draft', 777, '{"title":"A draft"}'),
    ('ITM-A3', 'V-TA', 'cameras', 'live', 500, '{"title":"A light"}'),
    ('ITM-B1', 'V-TB', 'casting', 'live', 2000, '{"title":"B actor","approved":true}'),
    ('ITM-B2', 'V-TB', 'casting', 'draft', 3000, '{"title":"B draft"}'),
    ('ITM-C1', 'V-TC', 'production', 'live', 900, '{"title":"C tent (supplier paused)"}'),
    ('ITM-D1', 'V-TD', 'vehicles', 'live', 400, '{"title":"D van"}')`);
  await db.query(`insert into public.requests (ref, item_id, data) values
    ('REQ-A1', 'ITM-A1', '{"name":"Client One","contact":"+966511111111","notes":"secret brief A"}'),
    ('REQ-B1', 'ITM-B1', '{"name":"Client Two","contact":"client2@example.test","notes":"secret brief B"}')`);

  // Locations: LOC-T1 published (meets every readiness rule), LOC-T2 internal lead.
  await db.query(`insert into public.locations (id, name, category_code, address, private_address, lat, lng, pin_verified, last_verified_on,
      consent, contract_signed_on, supplier_cost, sell_price, owner_ask, cost_limit, internal_notes, stage) values
    ('LOC-T1', 'Published Villa', 'villa', '1 Secret Street', true, 24.712345, 46.678901, true, current_date, 'granted', current_date, 3000, 5000, 3500, 4000, 'internal note T1', 'contracted'),
    ('LOC-T2', 'Internal Lead Warehouse', 'warehouse', '2 Lead Road', false, null, null, false, null, 'none', null, null, null, 2000, 2500, 'owner is difficult; offer 1800', 'discovered')`);
  await db.query(`insert into public.contacts (id, name, phone, email) values ('CT-1', 'Owner One', '+966522222222', 'owner1@example.test'),
    ('CT-2', 'Owner Two Private', '+966533333333', 'owner2@example.test')`);
  await db.query(`insert into public.location_contacts (id, location_id, contact_id, role, authority, decision_maker) values
    ('LC-1', 'LOC-T1', 'CT-1', 'owner', 'verified', true), ('LC-2', 'LOC-T2', 'CT-2', 'owner', 'claimed', false)`);
  await db.query(`insert into public.location_photos (id, location_id, url, origin, approved, sort) values
    ('LP-1', 'LOC-T1', 'https://img.example.test/1.jpg', 'owner', true, 1), ('LP-2', 'LOC-T1', 'https://img.example.test/2.jpg', 'owner', true, 2),
    ('LP-3', 'LOC-T1', 'https://img.example.test/3.jpg', 'one_click', true, 3), ('LP-4', 'LOC-T1', 'https://img.example.test/src.jpg', 'source', false, 4),
    ('LP-5', 'LOC-T2', 'https://img.example.test/lead.jpg', 'source', false, 1)`);
  await db.query("insert into public.location_spaces (id, location_id, name, length_m, width_m) values ('LS-1', 'LOC-T1', 'Majlis', 8, 5)");
  await db.query("update public.locations set stage = 'published' where id = 'LOC-T1'");
  await db.query("insert into public.location_sources (id, location_id, source_id, external_ref) values ('LSRC-1', 'LOC-T2', 'SRC-google-places', 'place-123')");
  await db.query("insert into public.pin_tasks (id, location_id, clues) values ('PT-1', 'LOC-T2', 'next to the blue mosque')");
  await db.query("insert into public.location_events (id, location_id, staff_id, kind, detail) values ('LE-1', 'LOC-T2', 'ST-test', 'created', 'imported')");
  await db.query(`insert into public.outreach_templates (id, name, purpose, channel, body, approved_at) values
    ('OT-1', 'Intro', 'intro', 'whatsapp', 'Hello {name}, about {location}. {profile}', now())`);
  await db.query(`insert into public.outreach_messages (id, location_id, contact_id, template_id, channel, body) values
    ('OM-1', 'LOC-T2', 'CT-2', 'OT-1', 'whatsapp', 'Hello Owner Two Private, custom text')`);

  // Calendars, projects, jobs.
  await db.query(`insert into public.availability_blocks (id, item_id, starts_on, ends_on, kind, note) values
    ('AB-B1', 'ITM-B1', current_date + 40, current_date + 41, 'unavailable', 'B private reason'),
    ('AB-A1', 'ITM-A1', current_date + 50, current_date + 51, 'tentative', 'A private reason')`);
  await db.query("insert into public.availability_confirmations (id, vendor_id) values ('AC-B', 'V-TB'), ('AC-A', 'V-TA')");
  await db.query(`insert into public.projects (id, title, client_name, client_contact, notes) values
    ('PRJ-T1', 'Test shoot', 'Client Co', 'client@example.test', 'budget is tight')`);
  await db.query(`insert into public.project_lines (id, project_id, item_id, location_id, starts_at, ends_at, supplier_cost, sell_price, address) values
    ('PL-A', 'PRJ-T1', 'ITM-A1', null, now() + interval '10 days', now() + interval '11 days', 800, 1500, 'Set address'),
    ('PL-B', 'PRJ-T1', 'ITM-B1', null, now() + interval '12 days', now() + interval '13 days', 1800, 2600, 'Set address'),
    ('PL-B2', 'PRJ-T1', 'ITM-B2', null, now() + interval '14 days', now() + interval '15 days', 2800, 3600, null),
    ('PL-L', 'PRJ-T1', null, 'LOC-T2', now() + interval '16 days', now() + interval '17 days', 1800, 3000, null)`);
  // Seed shortcut: bookings.sql (section 03) wants a recorded quote approval before a project is confirmed.
  // The workflow is tested in test_section03.sql, so skip triggers from here to the reliability event.
  await db.query("set session_replication_role = replica");
  await db.query("update public.projects set status = 'confirmed' where id = 'PRJ-T1'");
  await db.query("update public.project_lines set status = 'offered' where id in ('PL-A', 'PL-B', 'PL-B2')");
  await db.query("update public.project_lines set status = 'accepted' where id in ('PL-B', 'PL-B2', 'PL-L')");
  await db.query(`insert into public.addon_requests (id, line_id, origin, description) values
    ('AD-L', 'PL-L', 'one_click', 'Owner to clear the yard'), ('AD-B', 'PL-B', 'one_click', 'Bring a costume')`);
  await db.query(`insert into public.addon_requests (id, line_id, origin, description, supplier_price, sell_price, status) values
    ('AD-B2', 'PL-B', 'supplier', 'Extra makeup', 100, 180, 'proposed')`);
  await db.query("insert into public.job_messages (id, line_id, body, sender) values ('JM-B', 'PL-B', 'Call time 6am', 'one_click')");
  await db.query(`insert into public.reliability_events (id, vendor_id, line_id, reason, points, evidence) values
    ('RE-B', 'V-TB', 'PL-B', 'failed_after_confirming', -1, 'no show at test shoot')`);
  await db.query("set session_replication_role = origin");
  await db.query("insert into storage.objects (bucket_id, name, owner) values ('listing-photos', $1, $2), ('location-photos', 'LOC-T1/1.jpg', $3)",
    [`${U.b}/b.jpg`, U.b, U.staff]);
  await db.query("commit");
}

const PUBLIC_TABLES = new Set(["location_categories"]); // tables meant to be readable by everyone
// Rows of a table that are NOT supplier A's own (any visible one is a cross-account leak).
const FOREIGN_TO_A = {
  admins: `user_id <> '${U.a}'`,
  vendors: `user_id is distinct from '${U.a}'`,
  items: "vendor_id <> 'V-TA'",
  requests: "vendor_id is distinct from 'V-TA'",
  availability_blocks: "coalesce(item_id, '') not like 'ITM-A%'",
  availability_confirmations: "vendor_id <> 'V-TA'",
  notifications: "vendor_id <> 'V-TA'",
  reliability_events: "vendor_id <> 'V-TA'",
  job_messages: "line_id <> 'PL-A'",
  job_events: "vendor_id is distinct from 'V-TA'",   // section04.sql: each event names the supplier the job was with
  job_files: "line_id <> 'PL-A'",
  supplier_documents: "vendor_id <> 'V-TA'",
  vendor_reviews: "vendor_id <> 'V-TA'",
};
// Sample row to copy for the INSERT column: B's row where the table has an owner.
const SAMPLE = {
  vendors: "id = 'V-TB'", items: "id = 'ITM-B1'", requests: "ref = 'REQ-B1'", availability_blocks: "id = 'AB-B1'",
  availability_confirmations: "id = 'AC-B'", notifications: "vendor_id = 'V-TB'", reliability_events: "id = 'RE-B'",
  job_messages: "id = 'JM-B'", staff: "id = 'ST-test'", admins: `user_id = '${U.admin}'`, locations: "id = 'LOC-T2'",
};
// Owner column: if a trigger rewrote it to the actor's own value, the copy was not a cross-account write.
const OWNER_COL = { vendors: "user_id", items: "vendor_id", requests: "vendor_id", availability_blocks: "item_id",
  availability_confirmations: "vendor_id", notifications: "vendor_id", reliability_events: "vendor_id", job_messages: "line_id" };

async function insertCopy(actor, table) {
  return tx(async () => {
    await asSuper();
    const s = await q(`select to_jsonb(t) as j from public.${table} t ${SAMPLE[table] ? `where ${SAMPLE[table]}` : ""} order by 1 limit 1`);
    if (!s.rows.length) return { kind: "n/a", detail: "no sample row" };
    const pk = (await q(`select a.attname, format_type(a.atttypid, a.atttypmod) as type from pg_index i
      join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = $1::regclass and i.indisprimary`, [`public.${table}`])).rows;
    const row = s.rows[0].j;
    const original = { ...row };
    for (const { attname, type } of pk) {
      if (type === "uuid") row[attname] = "00000000-0000-4000-b000-0000000000ff";
      else if (/int/.test(type)) row[attname] = Number(row[attname]) + 100000;
      else row[attname] = `${row[attname]}-copy`;
    }
    if (table === "staff" || table === "admins") row.user_id = actor.uid || U.plain2; // the actor tries to add themselves
    if (table === "outreach_templates") { row.approved_at = null; row.approved_by = null; } // an unapproved copy (approving needs an admin)
    await actAs(actor);
    const r = await q(`insert into public.${table} select * from jsonb_populate_record(null::public.${table}, $1)`, [row]);
    if (!r.ok) {
      if (isRls(r)) return { kind: "rls" };
      if (isPerm(r)) return { kind: "grant" };
      return { kind: "other", detail: r.error };
    }
    const oc = OWNER_COL[table];
    if (oc && pk.length) {
      await asSuper();
      const back = await q(`select to_jsonb(t) ->> '${oc}' as o from public.${table} t where ${pk.map((p, i) => `${p.attname}::text = $${i + 1}`).join(" and ")}`,
        pk.map((p) => String(row[p.attname])));
      if (back.rows[0] && back.rows[0].o !== String(original[oc])) return { kind: "own", detail: `${oc} rewritten to ${back.rows[0].o}` };
    }
    return { kind: "ALLOW" };
  });
}

// =====================================================================================
if ((await db.query("select 1 from public.vendors where id = 'V-TA'")).rowCount) {
  console.error("This database already has the test seed. Run tests/db/run.sh (fresh cluster) or point DB_URL at a fresh database.");
  process.exit(2);
}
await seed();
console.log("Seeded: admin, supplier A (V-TA), supplier B (V-TB), staff (ST-test), plain user, demo supplier V-TD (no login), paused V-TC.");

// ---------- 1. Table matrix ----------
section("Matrix: every table in schema public (SELECT = rows visible; INSERT = copy of an existing row, B's where owned)");
const tables = (await db.query(`select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' order by 1`)).rows;
const matrix = [];
for (const { relname: t, relrowsecurity: rls } of tables) {
  const total = Number((await db.query(`select count(*) from public.${t}`)).rows[0].count);
  const sel = {};
  for (const key of ["anon", "plain", "supA", "staff", "admin"]) {
    const r = await run(ACT[key], `select count(*)::int as n from public.${t}`);
    sel[key] = r.ok ? r.rows[0].n : "denied";
  }
  const foreignA = await run(ACT.supA, `select count(*)::int as n from public.${t} where ${FOREIGN_TO_A[t] || "true"}`);
  const ins = {};
  for (const key of ["anon", "plain", "supA"]) ins[key] = await insertCopy(ACT[key], t);
  matrix.push({ t, rls, total, sel, foreignA: foreignA.ok ? foreignA.rows[0].n : 0, ins });
}
console.log(`${pad("table", 28)}${pad("rls", 5)}${pad("total", 6)}${pad("anon", 6)}${pad("plain", 6)}${pad("supA", 6)}${pad("staff", 6)}${pad("admin", 6)}| INSERT anon / plain / supA`);
for (const m of matrix) {
  const fmtIns = (x) => (x.kind === "other" ? `other(${x.detail.slice(0, 50)})` : x.kind);
  console.log(`${pad(m.t, 28)}${pad(m.rls ? "on" : "OFF", 5)}${pad(m.total, 6)}${pad(m.sel.anon, 6)}${pad(m.sel.plain, 6)}${pad(m.sel.supA, 6)}${pad(m.sel.staff, 6)}${pad(m.sel.admin, 6)}| ${fmtIns(m.ins.anon)} / ${fmtIns(m.ins.plain)} / ${fmtIns(m.ins.supA)}`);
}
console.log("(INSERT: rls = refused by a policy; own = accepted but a trigger made it the actor's own row; ALLOW = accepted as copied; other = refused by a trigger/constraint)");
for (const m of matrix) {
  if (!m.rls) rec("MX-RLS", "FAIL", `${m.t}: row level security is off`);
  if (PUBLIC_TABLES.has(m.t)) continue;
  if (m.sel.anon > 0) rec("MX-SEL", "FAIL", `${m.t}: anon can read ${m.sel.anon} row(s)`, `select count(*) from public.${m.t}  -- as anon`);
  if (m.sel.plain > 0) rec("MX-SEL", "FAIL", `${m.t}: plain signed-up user can read ${m.sel.plain} row(s)`, `select count(*) from public.${m.t}  -- as plain user`);
  if (m.foreignA > 0) rec("MX-SEL", "FAIL", `${m.t}: supplier A can read ${m.foreignA} row(s) that aren't theirs`, `select * from public.${m.t} where ${FOREIGN_TO_A[m.t] || "true"}  -- as supplier A`);
  for (const key of ["anon", "plain", "supA"]) {
    if (m.ins[key].kind !== "ALLOW") continue;
    if (m.t === "requests") continue; // anonymous booking requests are intended (checked in OC-108)
    rec("MX-INS", "FAIL", `${m.t}: ${ACT[key].name} can insert a copy of someone else's row`, `insert into public.${m.t} select * from jsonb_populate_record(null::public.${m.t}, <row with new key>)`);
  }
}
const okTables = matrix.filter((m) => m.rls && (PUBLIC_TABLES.has(m.t) || (!(m.sel.anon > 0) && !(m.sel.plain > 0) && !(m.foreignA > 0)))).length;
check("MX-SUM", okTables === matrix.length, `${okTables}/${matrix.length} tables: RLS on, nothing readable by anon / plain user / another supplier`);
{
  const r = await run(ACT.anon, "select has_table_privilege('anon', 'public.vendors', 'TRUNCATE') as t, has_table_privilege('anon', 'public.public_vendors', 'UPDATE') as v");
  rec("MX-GRANT", "INFO", "Supabase default privileges give anon/authenticated ALL on every public table and view (incl. TRUNCATE, which ignores RLS but PostgREST can't send)",
    `has_table_privilege('anon','public.vendors','TRUNCATE') = ${r.rows[0]?.t}; has_table_privilege('anon','public.public_vendors','UPDATE') = ${r.rows[0]?.v}`);
}

// ---------- 2. Views ----------
section("Matrix: views in schema public (rows visible; can anon write through the view?)");
const views = (await db.query(`select v.table_name as v, v.is_updatable, v.is_insertable_into from information_schema.views v
  where v.table_schema = 'public' order by 1`)).rows;
console.log(`${pad("view", 26)}${pad("anon", 6)}${pad("plain", 6)}${pad("supA", 6)}| updatable/insertable | anon UPDATE / DELETE (rows hit, rolled back)`);
for (const { v, is_updatable, is_insertable_into } of views) {
  const cnt = {};
  for (const key of ["anon", "plain", "supA"]) {
    const r = await run(ACT[key], `select count(*)::int as n from public.${v}`);
    cnt[key] = r.ok ? r.rows[0].n : "err";
  }
  const col = (await db.query("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 and is_updatable = 'YES' order by ordinal_position limit 1", [v])).rows[0]?.column_name;
  const up = col ? await run(ACT.anon, `update public.${v} set ${col} = ${col}`) : { ok: false, error: "no updatable column" };
  const del = await run(ACT.anon, `delete from public.${v}`);
  const fmt = (r) => (r.ok ? `${r.n} rows` : r.error.slice(0, 48));
  console.log(`${pad(v, 26)}${pad(cnt.anon, 6)}${pad(cnt.plain, 6)}${pad(cnt.supA, 6)}| ${pad(`${is_updatable}/${is_insertable_into}`, 21)}| ${fmt(up)} / ${fmt(del)}`);
  if ((up.ok && up.n > 0) || (del.ok && del.n > 0)) {
    const lines = [];
    if (up.ok && up.n > 0) lines.push(`update public.${v} set ${col} = ${col}  -- as anon: ${up.n} row(s) updated`);
    if (del.ok && del.n > 0) lines.push(`delete from public.${v}  -- as anon: ${del.n} row(s) deleted`);
    rec("VW-WRITE", "FAIL", `anon can write through view public.${v} (the view runs as its owner, so RLS on the table is skipped)`, lines.join("\n"));
  }
}

section("Views: concrete damage an anonymous visitor can do (each rolled back)");
{
  const { r, c } = await runCheck(ACT.anon, "update public.public_vendors set company = 'HACKED by anon' where id = 'V-TB'", [],
    "select company from public.vendors where id = 'V-TB'");
  check("VW-1", !(r.ok && c.rows[0]?.company === "HACKED by anon"), "anon cannot rename another company through public_vendors",
    `update public.public_vendors set company = 'HACKED by anon' where id = 'V-TB'  -- ${short(r)}; vendors.company is now '${c.rows[0]?.company}'`);
}
{
  const { r, c } = await runCheck(ACT.anon, "delete from public.public_vendors where id = 'V-TD'", [],
    "select (select count(*) from public.vendors where id = 'V-TD')::int as v, (select count(*) from public.items where vendor_id = 'V-TD')::int as i");
  check("VW-2", !(r.ok && r.n > 0), "anon cannot delete a supplier (and its listings) through public_vendors",
    `delete from public.public_vendors where id = 'V-TD'  -- ${short(r)}; vendor rows left: ${c.rows[0]?.v}, its items left: ${c.rows[0]?.i}`);
}
{
  const { r, c } = await runCheck(ACT.anon, "insert into public.public_vendors (id, cat, company) values ('V-EVIL', 'cameras', 'Fake supplier')", [],
    "select status, verified, user_id from public.vendors where id = 'V-EVIL'");
  check("VW-3", !r.ok, "anon cannot create a supplier through public_vendors",
    `insert into public.public_vendors (id, cat, company) values ('V-EVIL', 'cameras', 'Fake supplier')  -- ${short(r)}${c.rows[0] ? `; created: ${JSON.stringify(c.rows[0])}` : ""}`);
}
{
  const { r, c } = await runCheck(ACT.anon, "update public.public_locations set sell_price = 1, name = 'Defaced' where id = 'LOC-T1'", [],
    "select name, sell_price from public.locations where id = 'LOC-T1'");
  check("VW-4", !(r.ok && r.n > 0), "anon cannot change a published location's price/name through public_locations",
    `update public.public_locations set sell_price = 1, name = 'Defaced' where id = 'LOC-T1'  -- ${short(r)}; now ${JSON.stringify(c.rows[0])}`);
}
{
  const { r, c } = await runCheck(ACT.anon, "delete from public.public_locations where id = 'LOC-T1'", [],
    "select (select count(*) from public.locations where id = 'LOC-T1')::int as l, (select count(*) from public.location_photos where location_id = 'LOC-T1')::int as p");
  check("VW-5", !(r.ok && r.n > 0), "anon cannot delete a published location through public_locations",
    `delete from public.public_locations where id = 'LOC-T1'  -- ${short(r)}; location rows left: ${c.rows[0]?.l}, photos left: ${c.rows[0]?.p}`);
}
{
  const { r } = await runCheck(ACT.anon, "delete from public.vendor_reliability where vendor_id = 'V-TD'", [], "select 1");
  check("VW-6", !(r.ok && r.n > 0), "anon cannot delete a supplier through vendor_reliability",
    `delete from public.vendor_reliability where vendor_id = 'V-TD'  -- ${short(r)}`);
}
{
  const { r, c } = await runCheck(ACT.plain, "update public.public_vendors set cat = 'crew' where id = 'V-TA'", [],
    "select cat from public.vendors where id = 'V-TA'");
  check("VW-7", !(r.ok && r.n > 0), "a signed-up user cannot change another supplier's category through public_vendors",
    `update public.public_vendors set cat = 'crew' where id = 'V-TA'  -- as plain user: ${short(r)}; vendors.cat now '${c.rows[0]?.cat}'`);
}

section("Public views: what visitors can read");
{
  const cols = (await db.query(`select table_name, string_agg(column_name, ',' order by ordinal_position) as c from information_schema.columns
    where table_schema = 'public' and table_name in ('market_items', 'public_vendors', 'public_locations', 'public_location_photos', 'public_location_spaces', 'public_item_busy', 'vendor_reliability')
    group by 1 order by 1`)).rows;
  const bad = /(markup|user_id|email|phone|contact|owner_ask|supplier_cost|cost_limit|internal_notes|consent|contract)/;
  const leaks = cols.filter((x) => bad.test(x.c));
  check("PV-1", leaks.length === 0, "public views expose no markup / user_id / email / phone / cost / notes columns",
    cols.map((x) => `${x.table_name}: ${x.c}`).join("\n"));
  const r = await run(ACT.anon, "select id, price, data from public.market_items where id = 'ITM-A1'");
  const it = r.rows[0] || {};
  check("PV-2", Number(it.price) === 1100 && Number(it.data?.f?.week) === 5500,
    "market_items shows the client price (rate + fee), not the supplier rate", `ITM-A1 rate 1000 / week 5000 → anon sees price ${it.price}, week ${it.data?.f?.week}`);
  check("PV-3", Number(it.data?.f?.deposit) !== 20000,
    "market_items does not show the supplier's own deposit figure",
    `select data->'f'->'deposit' from public.market_items where id = 'ITM-A1'  -- as anon: ${JSON.stringify(it.data?.f?.deposit)} (the raw figure the supplier typed; market.js adds the fee in the browser)`);
  const pvd = await run(ACT.anon, "select data from public.public_vendors where id = 'V-TB'");
  const keys = Object.keys(pvd.rows[0]?.data || {});
  check("PV-4", keys.length > 0 && keys.every((k) => ["about", "city", "website", "individual"].includes(k)),
    "public_vendors data holds only about / city / website / individual", `keys: ${keys.join(", ")}`);
  const hidden = await run(ACT.anon, "select (select count(*) from public.market_items where id in ('ITM-A2','ITM-B2','ITM-C1'))::int as i, (select count(*) from public.public_vendors where id = 'V-TC')::int as v");
  check("PV-5", hidden.rows[0]?.i === 0 && hidden.rows[0]?.v === 0, "drafts and paused suppliers are not in market_items / public_vendors", JSON.stringify(hidden.rows[0]));
  const loc = await run(ACT.anon, "select id, address, lat, lng from public.public_locations");
  check("PV-6", loc.rows.length === 1 && loc.rows[0].id === "LOC-T1" && loc.rows[0].address === null && Number(loc.rows[0].lat) === 24.71,
    "public_locations: only published, private address hidden, pin rounded", JSON.stringify(loc.rows));
  const ph = await run(ACT.anon, "select id from public.public_location_photos order by id");
  check("PV-7", ph.rows.map((x) => x.id).join(",") === "LP-1,LP-2,LP-3", "public_location_photos: approved photos of published locations only", ph.rows.map((x) => x.id).join(","));
  const busy = await run(ACT.anon, "select id, item_id, location_id, starts_on, ends_on from public.public_item_busy where item_id = 'ITM-B2' or location_id = 'LOC-T2'");
  check("PV-8", busy.rows.length === 0,
    "public_item_busy shows nothing about draft listings or unpublished locations",
    `select * from public.public_item_busy where item_id = 'ITM-B2' or location_id = 'LOC-T2'  -- as anon: ${JSON.stringify(busy.rows)} (the union with accepted project_lines has no live/published filter)`);
  const rel = await run(ACT.anon, "select vendor_id, points from public.vendor_reliability order by 1");
  rec("PV-9", "INFO", "vendor_reliability: anyone reads every active supplier's reliability score", JSON.stringify(rel.rows));
}

// ---------- 3. SECURITY DEFINER functions ----------
section("SECURITY DEFINER functions in public (EXECUTE for anon / authenticated)");
const sd = (await db.query(`select p.oid::regprocedure::text as sig, p.prorettype = 'trigger'::regtype as trig,
    has_function_privilege('anon', p.oid, 'EXECUTE') as anon, has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef order by 1`)).rows;
for (const f of sd) console.log(`  ${pad(f.sig, 64)} anon=${f.anon ? "yes" : "no "} auth=${f.auth ? "yes" : "no "}${f.trig ? "  (trigger function; can't be called directly)" : ""}`);
const anonCallable = sd.filter((f) => f.anon && !f.trig).map((f) => f.sig);
rec("SD-LIST", "INFO", `${anonCallable.length} non-trigger SECURITY DEFINER functions are executable by anon`, anonCallable.join("\n"));

{
  const r = await run(ACT.anon, "select public.client_price(1000, 'casting', null) as casting, public.client_price(1000, 'cameras', null) as cameras, (select count(*) from public.settings)::int as settings_rows");
  const x = r.rows[0] || {};
  check("SD-1", !r.ok || Number(x.casting) === 1000, "anon cannot learn the service-fee settings (settings are admin-only)",
    `select public.client_price(1000,'casting',null), public.client_price(1000,'cameras',null)  -- as anon: ${r.ok ? `${x.casting}, ${x.cameras} (=> 15% and 10% fee)` : r.error} while select count(*) from settings = ${x.settings_rows}`);
}
for (const key of ["anon", "plain"]) {
  const { r, c } = await runCheck(ACT[key], "select public.answer_addon('AD-L', 1)", [], "select status, supplier_price from public.addon_requests where id = 'AD-L'");
  check(`SD-2${key === "anon" ? "a" : "b"}`, !r.ok, `${ACT[key].name} cannot answer One Click's add-on request on a location job`,
    `select public.answer_addon('AD-L', 1)  -- ${short(r)}; addon now ${JSON.stringify(c.rows[0])} (line_vendor() of a location line is null, and null IS DISTINCT FROM my_vendor_id()=null is false)`);
}
for (const key of ["anon", "plain"]) {
  const { r, c } = await runCheck(ACT[key], "select public.propose_addon('PL-L', 'Free money please', 99999) as id", [],
    "select count(*)::int as n from public.addon_requests where line_id = 'PL-L' and origin = 'supplier'");
  check(`SD-3${key === "anon" ? "a" : "b"}`, !r.ok, `${ACT[key].name} cannot propose a priced add-on on a location job`,
    `select public.propose_addon('PL-L', 'Free money please', 99999)  -- ${short(r)}; supplier add-ons on PL-L: ${c.rows[0]?.n}`);
}
{
  const r = await run(ACT.anon, "select public.respond_job('PL-L', true)");
  const r2 = await run(ACT.anon, "select public.respond_job('PL-A', true)");
  check("SD-4", !r.ok && !r2.ok, "anon cannot answer job offers (respond_job)", `PL-L: ${short(r)}\nPL-A: ${short(r2)}`);
}
{
  const sql = `select public.render_template(jsonb_populate_record(null::public.outreach_templates, '{"body":"{name} | {location} | {profile}"}'), 'CT-2', 'LOC-T2') as t`;
  const r = await run(ACT.supA, sql);
  const ra = await run(ACT.anon, sql);
  check("SD-5", !(r.ok && /Internal Lead|Owner Two/.test(r.rows[0]?.t || "")), "a supplier cannot read internal lead and owner names through render_template",
    `${sql}\n  as supplier A: ${r.ok ? JSON.stringify(r.rows[0].t) : r.error}\n  as anon: ${short(ra)}\n  (location ids are sequential LOC-5001…, contact ids are random uuids)`);
}
{
  const sql = `select public.location_readiness(jsonb_populate_record(null::public.locations, '{"id":"LOC-T1"}')) as r`;
  const r = await run(ACT.anon, sql);
  check("SD-6", !r.ok, "anon cannot query internal facts about a location (location_readiness)",
    `${sql}  -- as anon: ${r.ok ? JSON.stringify(r.rows[0].r) : r.error} (reveals verified decision-maker and >=3 approved photos for any location id)`);
}
{
  const sql = `select public.line_vendor(jsonb_populate_record(null::public.project_lines, '{"item_id":"ITM-B2"}')) as v`;
  const r = await run(ACT.plain, sql);
  const ra = await run(ACT.anon, sql);
  check("SD-7", !(r.ok && r.rows[0]?.v), "a signed-up user cannot map a hidden listing to its supplier (line_vendor)",
    `${sql}  -- as plain user: ${r.ok ? r.rows[0].v : r.error}; as anon: ${short(ra)}`);
}
{
  const r = await run(ACT.anon, "select public.reliability_points('V-TC') as c, public.is_suspended('V-TB') as s");
  rec("SD-8", "INFO", "anon can read any supplier's points, including paused suppliers (reliability_points / is_suspended)", JSON.stringify(r.rows[0] || r.error));
}
{
  const r = await runCheck(ACT.plain, "select public.queue_due_notifications() as n", [], "select count(*)::int as n from public.notifications");
  const ra = await run(ACT.anon, "select public.queue_due_notifications()");
  rec("SD-9", "INFO", "any signed-in user (not only staff) can run queue_due_notifications(), which inserts notifications; anon cannot",
    `as plain user: ${short(r.r)} returned ${JSON.stringify(r.r.rows[0])}; as anon: ${short(ra)}`);
}
{
  const r = await runCheck(ACT.anon, "select public.bump_views('ITM-A1') from generate_series(1, 5)", [], "select views from public.items where id = 'ITM-A1'");
  const ra = await runCheck(ACT.admin, "select public.bump_views('ITM-A1')", [], "select views from public.items where id = 'ITM-A1'");
  check("SD-10", Number(r.c.rows[0]?.views) === 5, "bump_views counts a visitor's view (functional bug, not a security issue)",
    `5 × select public.bump_views('ITM-A1') as anon → items.views = ${r.c.rows[0]?.views}; 1 call as admin → ${ra.c.rows[0]?.views}\n(guard_item resets views := old.views for every non-admin UPDATE, including the one bump_views makes; when it does count there is no rate limit)`);
}
{
  const { r, c } = await runCheck(ACT.anon, "select public.mark_notifications_read(array['x'])", [],
    "select count(*)::int as n from public.notifications where read_at is not null");
  const ids = (await db.query("select array_agg(id) as a from public.notifications where vendor_id = 'V-TB'")).rows[0].a;
  const { r: r2, c: c2 } = await runCheck(ACT.supA, "select public.mark_notifications_read($1)", [ids],
    "select count(*)::int as n from public.notifications where read_at is not null and vendor_id = 'V-TB'");
  check("SD-11", c.rows[0]?.n === 0 && c2.rows[0]?.n === 0, "mark_notifications_read can't touch other suppliers' notifications (even with their ids)", `anon: ${short(r)}; supplier A with B's ids: ${short(r2)}, B's read: ${c2.rows[0]?.n}`);
}
{
  const r = await run(ACT.anon, "select public.review_flags() as f, public.is_admin() as a, public.is_staff() as s, public.my_vendor_id() as v, public.my_staff_id() as st, public.is_my_job('PL-B') as j");
  rec("SD-12", "INFO", "harmless for anon: review_flags (meant to be public), is_admin, is_staff, my_vendor_id, my_staff_id, is_my_job", JSON.stringify(r.rows[0] || r.error));
}

// ---------- 4. OC-103 cross-account ----------
section("OC-103 cross-account isolation");
for (const [what, sel, upd, del] of [
  ["vendor V-TB", "select * from public.vendors where id = 'V-TB'", "update public.vendors set company = 'x' where id = 'V-TB'", "delete from public.vendors where id = 'V-TB'"],
  ["item ITM-B1", "select * from public.items where id = 'ITM-B1'", "update public.items set price = 1 where id = 'ITM-B1'", "delete from public.items where id = 'ITM-B1'"],
  ["request REQ-B1", "select * from public.requests where ref = 'REQ-B1'", "update public.requests set status = 'Declined' where ref = 'REQ-B1'", "delete from public.requests where ref = 'REQ-B1'"],
]) {
  const s = await run(ACT.supA, sel), u = await run(ACT.supA, upd), d = await run(ACT.supA, del);
  check("OC103-X", s.n === 0 && u.n === 0 && d.n === 0, `supplier A cannot select / update / delete B's ${what}`, `select: ${short(s)}; update: ${short(u)}; delete: ${short(d)}`);
}
{
  const { r, c } = await runCheck(ACT.supA, `update public.vendors set verified = true, markup = 0, status = 'Paused', user_id = '${U.b}' where id = 'V-TA'`, [],
    "select verified, markup, status, user_id from public.vendors where id = 'V-TA'");
  const v = c.rows[0];
  check("OC103-G1", v.verified === false && v.markup === null && v.status === "Active" && v.user_id === U.a,
    "guard_vendor: supplier can't change own verified / markup / status / user_id", `${short(r)} → ${JSON.stringify(v)}`);
}
{
  const { r, c } = await runCheck(ACT.supA, "update public.items set vendor_id = 'V-TB', views = 999999 where id = 'ITM-A1'", [], "select vendor_id, views from public.items where id = 'ITM-A1'");
  check("OC103-G2", c.rows[0].vendor_id === "V-TA" && c.rows[0].views === 0, "guard_item: supplier can't move an item to B or set its views", `${short(r)} → ${JSON.stringify(c.rows[0])}`);
}
{
  const r = await run(ACT.supA, "insert into public.items (id, vendor_id, cat, status, price) values ('ITM-X', 'V-TB', 'cameras', 'live', 5)");
  check("OC103-G3", isRls(r), "supplier A can't create an item under B's vendor", short(r));
}
{
  const s = await run(ACT.supA, "select * from public.settings"), u = await run(ACT.supA, "update public.settings set data = '{}'");
  check("OC103-S", s.n === 0 && u.n === 0, "supplier can't read or change settings", `select: ${short(s)}; update: ${short(u)}`);
}
{
  const { r, c } = await runCheck(ACT.supB, "insert into public.items (id, vendor_id, cat, status, price) values ('ITM-BYPASS', 'V-TB', 'cameras', 'live', 100)", [],
    "select status, (select count(*) from public.market_items where id = 'ITM-BYPASS')::int as in_market from public.items where id = 'ITM-BYPASS'");
  check("OC103-R1", !(r.ok && c.rows[0]?.status === "live"),
    "a casting agency (review required) can't skip review by giving its listing another category",
    `insert into public.items (id, vendor_id, cat, status, price) values ('ITM-BYPASS','V-TB','cameras','live',100)  -- as supplier B (vendor cat casting): ${short(r)} → ${JSON.stringify(c.rows[0])}\n(items.cat is free text, not tied to vendors.cat; guard_item decides review from items.cat)`);
  const { r: r2, c: c2 } = await runCheck(ACT.supB, "insert into public.items (id, vendor_id, cat, status) values ('ITM-CAST', 'V-TB', 'casting', 'live')", [],
    "select status from public.items where id = 'ITM-CAST'");
  check("OC103-R2", c2.rows[0]?.status === "review", "a casting listing that asks to go live is held for review", `${short(r2)} → ${JSON.stringify(c2.rows[0])}`);
  const { r: r3, c: c3 } = await runCheck(ACT.supA, "insert into public.items (id, vendor_id, cat, status) values ('ITM-CAST2', 'V-TA', 'casting', 'live')", [],
    "select cat, status from public.items where id = 'ITM-CAST2'");
  check("OC103-R3", c3.rows[0]?.cat === "cameras", "a listing is always filed under its supplier's own category", `as supplier A (cameras) asking for cat casting: ${short(r3)} → ${JSON.stringify(c3.rows[0])}`);
}
{
  const r = await run(ACT.supA, "update public.vendors set id = 'V-RENAMED' where id = 'V-TA'");
  const r2 = await run(ACT.supA, "update public.vendors set cat = 'casting' where id = 'V-TA'");
  rec("OC103-ID", "INFO", "guard_vendor doesn't protect vendors.id or vendors.cat",
    `update public.vendors set id = 'V-RENAMED' where id = 'V-TA'  -- ${short(r)} (stopped here only by the items foreign key)\nupdate public.vendors set cat = 'casting' where id = 'V-TA'  -- ${short(r2)}`);
}
{
  const { r, c } = await runCheck(ACT.supA, "update public.requests set item_id = 'ITM-B1', data = '{\"notes\":\"edited\"}' where ref = 'REQ-A1'", [], "select item_id, vendor_id, data from public.requests where ref = 'REQ-A1'");
  rec("OC103-RQ", "INFO", "a supplier can rewrite their own incoming request (item_id, client's data); there is no update guard", `${short(r)} → ${JSON.stringify(c.rows[0])}`);
}
{
  const own = await run(ACT.supA, `insert into storage.objects (bucket_id, name, owner) values ('listing-photos', '${U.a}/x.jpg', '${U.a}')`);
  const other = await run(ACT.supA, `insert into storage.objects (bucket_id, name, owner) values ('listing-photos', '${U.b}/x.jpg', '${U.a}')`);
  const del = await run(ACT.supA, `delete from storage.objects where name = '${U.b}/b.jpg'`);
  const loc = await run(ACT.supA, "insert into storage.objects (bucket_id, name) values ('location-photos', 'LOC-T1/evil.jpg')");
  const an = await run(ACT.anon, "insert into storage.objects (bucket_id, name) values ('listing-photos', 'x.jpg')");
  const st = await run(ACT.staff, "insert into storage.objects (bucket_id, name) values ('location-photos', 'LOC-T1/ok.jpg')");
  check("OC103-ST", own.ok && isRls(other) && del.n === 0 && isRls(loc) && isRls(an) && st.ok,
    "storage: supplier uploads only to own folder, can't delete B's photo or upload location photos; anon can't upload; staff can upload location photos",
    `own folder: ${short(own)}\nB's folder '<B uuid>/x.jpg': ${short(other)}\ndelete B's photo: ${short(del)}\nlocation-photos as supplier: ${short(loc)}\nanon upload: ${short(an)}\nstaff location photo: ${short(st)}`);
  const pl = await run(ACT.plain, `insert into storage.objects (bucket_id, name) values ('listing-photos', '${U.plain}/x.jpg')`);
  rec("OC103-ST2", "INFO", "any signed-up user (no supplier profile) can upload into the public listing-photos bucket under their own folder", short(pl));
}
section("OC-103 staff-only modules");
const staffTables = ["staff", "locations", "contacts", "location_contacts", "location_sources", "sources", "pin_tasks", "location_events", "location_photos", "location_spaces",
  "outreach_templates", "outreach_messages", "company_documents", "projects", "project_lines", "addon_requests"];
for (const t of staffTables) {
  const m = matrix.find((x) => x.t === t);
  check("OC103-SO", m && m.sel.plain === 0 && m.sel.supA === 0 && m.sel.anon === 0 && m.sel.staff === m.total && m.sel.admin === m.total,
    `${t}: anon / plain user / supplier see nothing; staff and admin see all ${m?.total}`, m ? `anon ${m.sel.anon}, plain ${m.sel.plain}, supA ${m.sel.supA}, staff ${m.sel.staff}, admin ${m.sel.admin}` : "table missing");
}
{
  const a = await run(ACT.supA, "select * from public.supplier_jobs order by id");
  const cols = a.rows[0] ? Object.keys(a.rows[0]) : [];
  check("OC103-J1", a.rows.map((x) => x.id).join(",") === "PL-A" && !cols.some((k) => /sell_price|client/.test(k)),
    "supplier_jobs: supplier A sees only their own job, without client details or One Click's price", `${a.rows.map((x) => x.id).join(",")}; columns: ${cols.join(",")}`);
  const b = await run(ACT.supB, "select id, supplier_price from public.supplier_addons order by id");
  const b2 = await run(ACT.supA, "select id from public.supplier_addons");
  check("OC103-J2", b.rows.map((x) => x.id).join(",") === "AD-B,AD-B2" && b2.n === 0, "supplier_addons: own add-ons only, no sell_price", `B: ${JSON.stringify(b.rows)}; A: ${b2.n} rows`);
  const m1 = await run(ACT.supA, "select * from public.job_messages where line_id = 'PL-B'");
  const m2 = await run(ACT.supA, "insert into public.job_messages (line_id, body) values ('PL-B', 'hi')");
  const { r: m3, c: m3c } = await runCheck(ACT.supB, "insert into public.job_messages (id, line_id, body, sender) values ('JM-X', 'PL-B', 'Call me on +966 50 123 4567', 'one_click')", [],
    "select sender, staff_id, masked, body from public.job_messages where id = 'JM-X'");
  check("OC103-J3", m1.n === 0 && isRls(m2) && m3.ok && m3c.rows[0]?.sender === "supplier" && m3c.rows[0]?.masked === true,
    "job_messages: A can't read or post on B's job; B's message is forced to sender=supplier and the phone is masked", `A read: ${short(m1)}; A post: ${short(m2)}; B post → ${JSON.stringify(m3c.rows[0])}`);
  const ab = await run(ACT.supA, "insert into public.availability_blocks (item_id, starts_on, ends_on, kind) values ('ITM-B1', current_date, current_date, 'unavailable')");
  const aa = await run(ACT.supA, "insert into public.availability_blocks (item_id, starts_on, ends_on, kind) values ('ITM-A1', current_date, current_date, 'unavailable')");
  const { c: acc } = await runCheck(ACT.supA, "insert into public.availability_confirmations (id, vendor_id, confirmed_at) values ('AC-X', 'V-TB', now() - interval '1 year')", [],
    "select vendor_id, confirmed_at > now() - interval '1 minute' as fresh from public.availability_confirmations where id = 'AC-X'");
  check("OC103-J4", isRls(ab) && aa.ok && acc.rows[0]?.vendor_id === "V-TA" && acc.rows[0]?.fresh,
    "calendar: A can't block B's item; A's confirmation can't be filed for B or backdated", `block B's item: ${short(ab)}; block own: ${short(aa)}; confirmation as B, backdated → ${JSON.stringify(acc.rows[0])}`);
}

// ---------- 5. OC-104 sign-up and identity rules ----------
section("OC-104 vendor creation, admins, staff");
{
  const r = await tx(async () => {
    await actAs(ACT.plain);
    const first = await q(`insert into public.vendors (id, user_id, cat, company, verified, markup, status) values ('V-NEW', '${U.plain}', 'crew', 'New Co', true, 0, 'Paused')`);
    const second = await q(`insert into public.vendors (id, user_id, cat, company) values ('V-NEW2', '${U.plain}', 'crew', 'Second Co')`);
    await asSuper();
    const row = await q("select verified, markup, status from public.vendors where id = 'V-NEW'");
    return { first, second, row: row.rows[0] };
  });
  check("OC104-1", r.first.ok && r.row?.verified === false && r.row?.markup === null && r.row?.status === "Active",
    "a signed-up user can create their own vendor; verified / markup / status are reset", `${short(r.first)} → ${JSON.stringify(r.row)}`);
  check("OC104-2", isRls(r.second), "…but only one (my_vendor_id() must be null)", `second insert: ${short(r.second)}`);
}
{
  const r1 = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-IMP', '${U.plain2}', 'crew', 'Impersonated')`);
  const r2 = await run(ACT.plain, "insert into public.vendors (id, user_id, cat, company) values ('V-NULL', null, 'crew', 'Ownerless')");
  const r3 = await run(ACT.anon, "insert into public.vendors (id, user_id, cat, company) values ('V-ANON', null, 'crew', 'Anon')");
  check("OC104-3", isRls(r1) && isRls(r2) && isRls(r3), "can't create a vendor for another user, an ownerless vendor, or as anon", `other user: ${short(r1)}\nnull owner: ${short(r2)}\nanon: ${short(r3)}`);
}
{
  const a = await run(ACT.plain, `insert into public.admins (user_id) values ('${U.plain}')`);
  const s = await run(ACT.plain, `insert into public.staff (id, user_id, name) values ('ST-me', '${U.plain}', 'Me')`);
  const s2 = await run(ACT.staff, `insert into public.staff (id, user_id, name) values ('ST-friend', '${U.plain}', 'Friend')`);
  const s3 = await run(ACT.staff, `insert into public.admins (user_id) values ('${U.staff}')`);
  const s4 = await run(ACT.staff, `update public.staff set user_id = '${U.plain}' where id = 'ST-abdullah'`);
  check("OC104-4", isRls(a) && isRls(s) && isRls(s2) && isRls(s3) && s4.n === 0, "a user can't make themselves admin or staff; staff can't add staff or admins or relink a staff row",
    `plain→admins: ${short(a)}\nplain→staff: ${short(s)}\nstaff→staff: ${short(s2)}\nstaff→admins: ${short(s3)}\nstaff relinks ST-abdullah: ${short(s4)}`);
}
{
  const dup = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-TA', '${U.plain}', 'crew', 'Dup')`);
  const cnull = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-N1', '${U.plain}', 'crew', null)`);
  const cempty = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-N2', '${U.plain}', 'crew', '')`);
  const clong = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-N3', '${U.plain}', 'crew', repeat('x', 121))`);
  const c120 = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-N4', '${U.plain}', 'crew', repeat('x', 120))`);
  const cat = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-N5', '${U.plain}', 'bogus', 'Cat')`);
  check("OC104-5", !dup.ok && /duplicate key/.test(dup.error) && !cnull.ok && isCheck(cempty) && isCheck(clong) && c120.ok && isCheck(cat),
    "vendors: id unique, company required and 1..120 chars, cat limited to the five categories",
    `duplicate id: ${short(dup)}\nnull company: ${short(cnull)}\nempty company: ${short(cempty)}\n121 chars: ${short(clong)}\n120 chars: ${short(c120)}\nbad cat: ${short(cat)}`);
  rec("OC104-6", "INFO", "a duplicate vendor id answers 'duplicate key', so any signed-up user can test whether a vendor id exists", `insert … ('V-TA', <own uid>, …) → ${short(dup)}`);
}
{
  const r = await run(ACT.plain, `insert into public.vendors (id, user_id, cat, company) values ('V-101', '${U.plain}', 'cameras', 'Not Najd Camera House')`);
  rec("OC104-7", "INFO", "until an admin loads demo data, any signed-up user can take a demo supplier id (V-101…V-106) for their own vendor", short(r));
}

// ---------- 6. OC-107 timestamps and audit trail ----------
section("OC-107 updated_at and audit records");
{
  const r = await tx(async () => {
    await asSuper();
    const before = (await q("select (select updated_at from public.vendors where id = 'V-TA') v, (select updated_at from public.items where id = 'ITM-A1') i")).rows[0];
    await db.query("commit"); // the next transaction's now() is later than the seed's
    await db.query("begin");
    await actAs(ACT.supA);
    await q("update public.vendors set data = data || '{\"about\":\"changed\"}' where id = 'V-TA'");
    await q("update public.items set price = 1001 where id = 'ITM-A1'");
    await asSuper();
    const after = (await q("select (select updated_at from public.vendors where id = 'V-TA') v, (select updated_at from public.items where id = 'ITM-A1') i")).rows[0];
    return { before, after };
  });
  check("OC107-1", r.after.v > r.before.v && r.after.i > r.before.i, "updated_at moves forward on vendors and items when a supplier edits them", JSON.stringify(r));
  const cols = (await db.query("select string_agg(column_name, ', ' order by ordinal_position) as c from information_schema.columns where table_schema = 'public' and table_name = 'requests'")).rows[0].c;
  rec("OC107-2", "INFO", "requests has no updated_at column: when a supplier accepts/declines, the time isn't kept", `columns: ${cols}`);
}
{
  const counts = `select string_agg(relname || '=' || n, ',' order by relname) as s from (
    select c.relname, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', c.relname), false, true, '')))[1]::text::int as n
    from pg_class c join pg_namespace ns on ns.oid = c.relnamespace where ns.nspname = 'public' and c.relkind = 'r' and c.relname not in ('vendors', 'items', 'requests')) x`;
  const r = await tx(async () => {
    await asSuper();
    const before = (await q(counts)).rows[0].s;
    await actAs(ACT.supA);
    const ops = [await q("update public.vendors set company = 'Supplier A renamed' where id = 'V-TA'"),
      await q("update public.items set price = 1, status = 'hidden' where id = 'ITM-A1'"),
      await q("update public.requests set status = 'Accepted' where ref = 'REQ-A1'"),
      await q("delete from public.items where id = 'ITM-A2'")];
    await asSuper();
    const after = (await q(counts)).rows[0].s;
    return { before, after, ops };
  });
  check("OC107-3", r.before !== r.after, "changes to vendors / items / requests (rename, price, status, delete) leave an audit record",
    r.before === r.after ? `supplier A: rename vendor, change price+status, accept request, delete item (${r.ops.map(short).join("; ")})\nno other table changed: no audit trail (only touch/guard/link/limit triggers exist on these tables)` : `${r.before}\n→ ${r.after}`);
  const trig = (await db.query(`select string_agg(c.relname || '.' || t.tgname, ', ' order by 1) as s from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where c.relname in ('vendors', 'items', 'requests') and c.relnamespace = 'public'::regnamespace and not t.tgisinternal`)).rows[0].s;
  rec("OC107-3b", "INFO", "triggers on vendors / items / requests", trig);
}
{
  const r = await runCheck(ACT.staff, "update public.locations set stage = 'reviewed', supplier_cost = 2400 where id = 'LOC-T2'", [], "select count(*)::int as n from public.location_events where location_id = 'LOC-T2'");
  check("OC107-4", r.c.rows[0]?.n > 1, "a location stage/price change writes a location_events row in the database",
    `update public.locations set stage='reviewed', supplier_cost=2400 where id='LOC-T2'  -- as staff: ${short(r.r)}; location_events rows for LOC-T2 still ${r.c.rows[0]?.n} (no trigger writes them; only the browser can)`);
  const u = await run(ACT.staff, "update public.location_events set detail = 'rewritten', staff_id = null where id = 'LE-1'");
  const d = await run(ACT.staff, "delete from public.location_events where id = 'LE-1'");
  const f = await run(ACT.staff, "insert into public.location_events (location_id, staff_id, kind, detail) values ('LOC-T2', 'ST-abdullah', 'note', 'forged as another staff member')");
  check("OC107-5", u.n === 0 && d.n === 0 && !f.ok, "the location history (location_events) can't be rewritten, deleted or forged by staff",
    `update: ${short(u)}; delete: ${short(d)}; insert with another member's staff_id: ${short(f)}`);
}
{
  const out = [];
  for (const [who, sql] of [["staff", "update public.job_messages set body = 'x' where id = 'JM-B'"], ["staff", "delete from public.job_messages where id = 'JM-B'"],
    ["supB", "update public.job_messages set body = 'x' where id = 'JM-B'"], ["admin", "delete from public.job_messages"],
    ["staff", "update public.reliability_events set points = -5 where id = 'RE-B'"], ["admin", "delete from public.reliability_events"]]) {
    out.push({ who, sql, r: await run(ACT[who], sql) });
  }
  check("OC107-6", out.every((x) => x.r.n === 0), "job_messages and reliability_events can't be edited or deleted (append-only)", out.map((x) => `${x.who}: ${x.sql} → ${short(x.r)}`).join("\n"));
  const n = await run(ACT.staff, "update public.notifications set read_at = now() - interval '1 year' where vendor_id = 'V-TB'");
  const n2 = await run(ACT.staff, "delete from public.notifications where vendor_id = 'V-TB'");
  rec("OC107-7", "INFO", "staff can rewrite or delete notifications (described in notifications.sql as the delivery record and acknowledgement)", `update read_at: ${short(n)}; delete: ${short(n2)}`);
}

{
  const rd = await run(ACT.staff, "select action, entity, entity_id, detail from public.audit_log where entity = 'vendors' order by id desc limit 1");
  const sup = await run(ACT.supA, "select * from public.audit_log");
  const anon = await run(ACT.anon, "select * from public.audit_log");
  const up = await run(ACT.admin, "update public.audit_log set action = 'x.forged'");
  const del = await run(ACT.admin, "delete from public.audit_log");
  const ins = await run(ACT.staff, "insert into public.audit_log (action, entity) values ('vendors.update', 'vendors')");
  const leaks = JSON.stringify(rd.rows || []).match(/@|\+966|IBAN/);
  check("OC107-8", rd.ok && sup.n === 0 && (!anon.ok || anon.n === 0) && (!up.ok || up.n === 0) && (!del.ok || del.n === 0) && !ins.ok && !leaks,
    "audit log: staff read it, suppliers and visitors can't, nobody can edit, delete or forge it, and it holds no contact details",
    `staff latest vendors entry: ${JSON.stringify(rd.rows?.[0])}\nsupplier read: ${short(sup)}; anon read: ${short(anon)}\nadmin update: ${short(up)}; admin delete: ${short(del)}; staff insert: ${short(ins)}`);
}

// ---------- 7. OC-108 limits ----------
section("OC-108 rate and size limits");
{
  const r = await tx(async () => {
    await actAs(ACT.anon);
    const out = [];
    for (let i = 1; i <= 11; i++) out.push(await q(`select public.submit_request('ITM-A3', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text))`));
    return out;
  });
  const okCount = r.filter((x) => x.ok).length;
  check("OC108-1", okCount === 10 && !r[10].ok && /Too many requests/.test(r[10].error),
    "11 anonymous requests for one listing within 10 minutes: the 11th is refused", `succeeded: ${okCount}; 11th: ${short(r[10])}`);
}
{
  const r = await tx(async () => {
    await asSuper();
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [U.admin]);
    await q("insert into public.items (id, vendor_id, cat, status, price) select 'ITM-F' || g, 'V-TA', 'cameras', 'live', 10 from generate_series(1, 31) g");
    await actAs(ACT.anon);
    await db.query(`select set_config('request.headers', '{"x-forwarded-for":"203.0.113.9"}', true)`);   // one attacking client
    let n = 0, last = null;
    outer: for (let it = 1; it <= 31; it++) {
      for (let k = 0; k < 10; k++) {
        const x = await q(`select public.submit_request('ITM-F${it}', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text))`);
        if (!x.ok) { last = x; break outer; }
        n++;
      }
    }
    await db.query(`select set_config('request.headers', '{"x-forwarded-for":"198.51.100.7"}', true)`);   // a different visitor
    const victim = await q("select public.submit_request('ITM-B1', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text))");
    return { n, last, victim };
  });
  check("OC108-2", r.victim.ok && r.last !== null, "one anonymous client cannot block every other visitor's booking requests (and a flood is stopped at all)",
    `${r.n} anonymous inserts spread over 31 listings (10 each, under the per-listing limit), then: ${r.last ? short(r.last) : 'no limit hit'}\na real client's request for another supplier's listing: ${short(r.victim)}\n(limits: 20 per visitor per hour, 10 per listing per 10 minutes, 2000 per hour overall)`);
}
{
  const v1 = await run(ACT.supA, "update public.vendors set data = (select jsonb_build_object('blob', string_agg(md5(g::text), '')) from generate_series(1, 2000) g) where id = 'V-TA'");
  const v2 = await run(ACT.supA, "update public.vendors set data = jsonb_build_object('blob', repeat('x', 30000)) where id = 'V-TA'");
  const v3 = await run(ACT.supA, "update public.vendors set data = jsonb_build_object('blob', repeat('x', 15000)) where id = 'V-TA'");
  const i1 = await run(ACT.supA, "update public.items set data = (select jsonb_build_object('blob', string_agg(md5(g::text), '')) from generate_series(1, 3000) g) where id = 'ITM-A1'");
  const r1 = await run(ACT.anon, "insert into public.requests (ref, item_id, data) values ('BIG', 'ITM-A1', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text, 'notes', repeat('y', 7000)))");
  check("OC108-3", isCheck(v1) && isCheck(v2) && v3.ok && isCheck(i1) && (isCheck(r1) || /too long/.test(r1.error || "")),
    "size limits: vendors.data over 20000 bytes, items.data over 60000, requests.data over 6000 are refused",
    `vendor 64 KB random: ${short(v1)}\nvendor 30 KB of 'x': ${short(v2)}\nvendor 15 KB: ${short(v3)}\nitem 96 KB: ${short(i1)}\nrequest 7 KB (anon): ${short(r1)}`);
}
{
  const r = await run(ACT.anon, "insert into public.requests (ref, item_id) values ('DRAFT', 'ITM-A2')");
  const r2 = await run(ACT.anon, "insert into public.requests (ref, item_id) values ('NOITEM', null)");
  check("OC108-4", !r.ok && /Item is not available/.test(r.error) && !r2.ok, "anon request for a non-live (or no) item is refused with 'Item is not available'", `draft: ${short(r)}; null item: ${short(r2)}`);
}
{
  const { r, c } = await runCheck(ACT.anon, "select public.submit_request('ITM-A1', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text) || jsonb_build_object('vendor_id', 'V-TB', 'status', 'Accepted', 'created_at', '2020-01-01'), 'spoof-key-0001')", [],
    "select vendor_id, status, created_at > now() - interval '1 minute' as fresh from public.requests where idem_key = 'spoof-key-0001'");
  check("OC108-5", c.rows[0]?.vendor_id === "V-TA" && c.rows[0]?.status === "New" && c.rows[0]?.fresh, "anon request: vendor, status and created_at are set by the database", `${short(r)} → ${JSON.stringify(c.rows[0])}`);
}
{
  const r = await run(ACT.anon, "select public.submit_request('ITM-C1', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text))");
  check("OC108-6", !r.ok, "anon can't send a booking request to a paused supplier's listing (hidden from the marketplace)",
    `select public.submit_request('ITM-C1', jsonb_build_object('name', 'Test Client', 'contact', '+966500000000', 'from', (current_date + 30)::text))  -- ${short(r)} (prepare_request checks item status only, not supplier status or suspension)`);
}
{
  const r = await run(ACT.anon, "insert into public.requests (ref, item_id) values ('REQ-B1', 'ITM-A1')");
  rec("OC108-7", "INFO", "request refs are chosen by the browser: reusing an existing ref answers 'duplicate key', so refs can be probed", short(r));
}

// ---------- 8. Accounts created by demo_accounts.sql ----------
section("demo_accounts.sql");
if ((await db.query("select to_regclass('public.demo_logins') as t")).rows[0].t) {
  const r = await db.query(`select (select count(*) from public.admins a join auth.users u on u.id = a.user_id where u.encrypted_password is not null)::int as admins_with_pw,
    (select count(*) from public.demo_logins d join auth.users u on lower(u.email) = lower(d.email) where u.encrypted_password is not null)::int as suppliers_with_pw`);
  rec("DA-1", "INFO", "demo_accounts.sql creates a confirmed admin login and six supplier logins whose passwords are written in the file (all six share one weak password)",
    `admins with a password set by the script: ${r.rows[0].admins_with_pw}; demo supplier logins: ${r.rows[0].suppliers_with_pw}`);
}

// ---------- Summary ----------
const fails = results.filter((x) => x.status === "FAIL");
const passes = results.filter((x) => x.status === "PASS");
const infos = results.filter((x) => x.status === "INFO");
console.log(`\n=== Summary: ${passes.length} PASS, ${fails.length} FAIL, ${infos.length} INFO ===`);
for (const f of fails) console.log(`FAIL  ${f.id.padEnd(10)} ${f.name}`);
await db.end();
process.exit(fails.length ? 1 : 0);
