// Test F — stress (REQUIRES EXPLICIT AUTHORIZATION, STAGING ONLY): ramp arrival rate 1 → 20 rps until p95 > 5 s or errors > 5 %; k6 aborts on threshold with abortOnFail.
import { rpc, BOOT_RPCS } from './lib.js';
export const options = {
  scenarios: { stress: { executor: 'ramping-arrival-rate', startRate: 60, timeUnit: '1m', preAllocatedVUs: 30, maxVUs: 150, stages: [{ target: 300, duration: '3m' }, { target: 600, duration: '3m' }, { target: 1200, duration: '3m' }] } },
  thresholds: { http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' }], http_req_duration: [{ threshold: 'p(95)<5000', abortOnFail: true, delayAbortEval: '30s' }] },
};
export default function () { for (const fn of BOOT_RPCS) rpc(fn); }
