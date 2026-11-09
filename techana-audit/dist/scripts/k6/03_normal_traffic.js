// Test C — normal traffic derived from telemetry (edge_logs 2026-11-08 12:00 → 2026-11-09 12:00 UTC):
// ~21 000 gateway requests/24 h, typical hour 200–900 req (≈0.1–0.25 rps), 10–26 unique client IPs/hour, 13 active staff users.
// Open model: constant arrival rate 0.3 rps for 10 min (≈ busy-hour average), each iteration = one page load (14 boot RPCs + 1 list).
import { rpc, table, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = {
  scenarios: { normal: { executor: 'constant-arrival-rate', rate: 18, timeUnit: '1m', duration: '10m', preAllocatedVUs: 5, maxVUs: 20 } },
  thresholds: THRESHOLDS,
};
export default function () { for (const fn of BOOT_RPCS) rpc(fn); table('customers?select=id,name&limit=50'); }
