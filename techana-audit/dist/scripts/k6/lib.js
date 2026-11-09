// Shared helpers for the Techana k6 suite. Keys come from env vars; never hard-code them.
// Required env: BASE_URL (https://<ref>.supabase.co), APIKEY (anon/publishable key). Optional: USER_JWT (test user access token, staging only), APP_URL.
import http from 'k6/http';
import { check } from 'k6';
export const BASE = __ENV.BASE_URL;
export const APIKEY = __ENV.APIKEY;
export const APP = __ENV.APP_URL || 'https://techana.io';
export function headers(jwt) {
  const token = jwt || __ENV.USER_JWT || APIKEY;
  return { apikey: APIKEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' };
}
export function rpc(name, body, jwt, tags) {
  const res = http.post(`${BASE}/rest/v1/rpc/${name}`, JSON.stringify(body || {}), { headers: headers(jwt), tags: Object.assign({ api: `rpc:${name}` }, tags || {}) });
  check(res, { [`rpc ${name} not 5xx`]: (r) => r.status < 500 });
  return res;
}
export function table(path, jwt, tags) {
  const res = http.get(`${BASE}/rest/v1/${path}`, { headers: headers(jwt), tags: Object.assign({ api: `table:${path.split('?')[0]}` }, tags || {}) });
  check(res, { [`table ${path.split('?')[0]} not 5xx`]: (r) => r.status < 500 });
  return res;
}
// The 14 "boot" RPCs the production app fires on every page load (observed in 24 h edge logs, 2026-11-08/09)
export const BOOT_RPCS = ['app_live_modules', 'cp_whoami', 'mnt_report_whoami', 'sn_whoami', 'od_whoami', 'cert_whoami', 'inv_whoami', 'pn_whoami', 'mkt_publish_whoami', 'wa_ai_whoami', 'pag_summary', 'exp_intel_whoami', 'wl_me', 'nc_unread_count'];
// Proposed objectives (NOT retroactive; to be confirmed by Techana): p95 of a boot RPC < 300 ms, list screens < 800 ms, error rate < 1 %
export const THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  'http_req_duration{api:rpc:app_live_modules}': ['p(95)<300'],
  'http_req_duration{api:rpc:nc_unread_count}': ['p(95)<300'],
  http_req_duration: ['p(95)<800', 'p(99)<2000'],
};
export function signIn(email, password) {
  // Password grant against GoTrue. Use ONLY a dedicated synthetic test account on STAGING.
  const res = http.post(`${BASE}/auth/v1/token?grant_type=password`, JSON.stringify({ email, password }), { headers: { apikey: APIKEY, 'Content-Type': 'application/json' } });
  check(res, { 'sign-in ok': (r) => r.status === 200 });
  return res.status === 200 ? res.json('access_token') : null;
}
