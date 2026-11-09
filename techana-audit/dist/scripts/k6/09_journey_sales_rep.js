// Test I — end-to-end journey (sales representative). Needs a DEDICATED SYNTHETIC USER on STAGING: TEST_EMAIL / TEST_PASSWORD env vars.
// Journey: sign in → app boot (14 RPCs) → customers list → one customer brief → orders list → notifications poll → sign out. Read-only (no order is created).
import http from 'k6/http';
import { sleep, check } from 'k6';
import { BASE, APIKEY, rpc, table, signIn, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = { vus: 3, duration: '5m', thresholds: THRESHOLDS };
export function setup() { const jwt = signIn(__ENV.TEST_EMAIL, __ENV.TEST_PASSWORD); if (!jwt) throw new Error('sign-in failed: create a synthetic staging user first'); return { jwt }; }
export default function (data) {
  const jwt = data.jwt;
  for (const fn of BOOT_RPCS) rpc(fn, {}, jwt);
  const c = table('customers?select=id,name,city&order=name&limit=50', jwt);
  const first = c.status === 200 && c.json().length ? c.json()[0].id : null;
  if (first) rpc('customer_brief', { p_customer: first }, jwt);
  table('orders?select=id,status,created_at&order=created_at.desc&limit=50', jwt);
  rpc('nc_unread_count', {}, jwt);
  sleep(2);
}
export function teardown(data) { http.post(`${BASE}/auth/v1/logout`, null, { headers: { apikey: APIKEY, Authorization: `Bearer ${data.jwt}` } }); }
