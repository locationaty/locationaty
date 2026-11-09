// Test A — functional baseline: valid / invalid / unauthorized variants, 1 iteration. Safe on staging; on production run only with explicit approval.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, APIKEY, headers, rpc, table } from './lib.js';
export const options = { vus: 1, iterations: 1 };
export default function () {
  check(http.get(`${BASE}/auth/v1/health`, { headers: { apikey: APIKEY } }), { 'auth health 200': (r) => r.status === 200 });
  check(http.get(`${BASE}/auth/v1/settings`, { headers: { apikey: APIKEY } }), { 'auth settings 200': (r) => r.status === 200 });
  check(table('products?select=id&limit=1'), { 'anon products rejected (401) or empty': (r) => r.status === 401 || (r.status === 200 && r.body === '[]') });
  check(table('__nope__?select=id'), { 'unknown table 404': (r) => r.status === 404 });
  check(http.get(`${BASE}/rest/v1/products?select=id&limit=1`), { 'no apikey 401': (r) => r.status === 401 });
  check(rpc('app_live_modules'), { 'app_live_modules 200': (r) => r.status === 200 });
  check(rpc('cp_whoami'), { 'cp_whoami needs auth (401) or 200': (r) => r.status === 401 || r.status === 200 });
  check(rpc('portal_display_event', { p_token: 'invalid', p_video: '00000000-0000-0000-0000-000000000000', p_kind: 'play' }), { 'invalid token rejected': (r) => r.status >= 400 && r.status < 500 });
  check(http.post(`${BASE}/rest/v1/rpc/cp_whoami`, '{bad', { headers: headers() }), { 'malformed body 400': (r) => r.status === 400 });
}
