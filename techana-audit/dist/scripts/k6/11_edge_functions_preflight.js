// Reachability + gateway latency of all 61 Edge Functions using CORS preflight only (no business logic). Safe in production at 1 VU.
import http from 'k6/http';
import { check } from 'k6';
import { BASE, APP } from './lib.js';
const FNS = ['send-push','ai-order','brains-sync','mnt-import','agent-chat','mkt','market-intel','headhunter','data-import','erp-audit','ai-designer','partner-counts','voice-order','partner-display','fv-photo','secretary','partner-insights','partner-rewards','portal-media','expense-ocr','catalog-files','opp-message','creative-ai','hs-order-read','order-read','site-check','salla','reels-drive','reels-worker','portal-banner-seed','frappe-invoice','season-radar','portal-transfer-read','purchasing-ai','price-watch','ads-studio','finance-ai','brand-kit','product-assistant','smsa','collection-receipt-read','couriers','video-agent','customer-identity','promote-earn','otp-send','product-expert','display-worker','launch-ai','cert-verify','stock-mail','coverage-locate','transfer-reco','stock-catalog','wtb-google-info','wa-ai-webhook','wa-ai-send','wa-ai-connect','tutorial-attach','hf-designs','price-check'];
export const options = { vus: 1, iterations: 1 };
export default function () {
  for (const f of FNS) {
    const r = http.options(`${BASE}/functions/v1/${f}`, null, { headers: { Origin: APP, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type,apikey' }, tags: { api: `fn:${f}` } });
    check(r, { [`${f} preflight ok`]: (x) => x.status === 200 || x.status === 204 });
  }
}
