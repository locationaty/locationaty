// Test I (b) — partner portal journey over link tokens (anon role). Needs PORTAL_TOKEN of a synthetic partner account on STAGING.
import { sleep } from 'k6';
import { rpc, THRESHOLDS } from './lib.js';
export const options = { vus: 2, duration: '3m', thresholds: THRESHOLDS };
export default function () {
  const t = __ENV.PORTAL_TOKEN;
  rpc('portal_track', { p_token: t, p_kind: 'open' });
  rpc('portal_wtb_page', { p_token: t });
  rpc('portal_gift_offers', { p_token: t });
  sleep(2);
}
