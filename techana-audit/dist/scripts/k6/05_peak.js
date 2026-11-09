// Test E — peak: observed peak hour was 3 811 gateway requests (≈1.06 rps, 2026-11-08 14:00 UTC). Approved peak workload to confirm: 3 rps for 15 min (≈3× observed peak).
import { rpc, table, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = { scenarios: { peak: { executor: 'constant-arrival-rate', rate: 180, timeUnit: '1m', duration: '15m', preAllocatedVUs: 20, maxVUs: 60 } }, thresholds: THRESHOLDS };
export default function () { for (const fn of BOOT_RPCS) rpc(fn); table('mnt_cases?select=id,case_no,status&order=received_at.desc&limit=50'); }
