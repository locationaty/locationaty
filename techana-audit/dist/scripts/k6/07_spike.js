// Test G — spike: 0.3 rps → 5 rps for 60 s → back. Watches recovery time.
import { rpc, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = { scenarios: { spike: { executor: 'ramping-arrival-rate', startRate: 18, timeUnit: '1m', preAllocatedVUs: 10, maxVUs: 80, stages: [{ target: 18, duration: '2m' }, { target: 300, duration: '10s' }, { target: 300, duration: '1m' }, { target: 18, duration: '10s' }, { target: 18, duration: '3m' }] } }, thresholds: THRESHOLDS };
export default function () { for (const fn of BOOT_RPCS) rpc(fn); }
