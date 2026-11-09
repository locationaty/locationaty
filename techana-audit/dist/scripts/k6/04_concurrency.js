// Test D — concurrent users: closed model, ramp 1→10→25 VUs (25 ≈ 2× the whole staff head-count of 13 active users).
import { sleep } from 'k6';
import { rpc, table, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = { stages: [{ duration: '1m', target: 10 }, { duration: '3m', target: 10 }, { duration: '1m', target: 25 }, { duration: '3m', target: 25 }, { duration: '1m', target: 0 }], thresholds: THRESHOLDS };
export default function () { for (const fn of BOOT_RPCS) rpc(fn); table('orders?select=id,status&order=created_at.desc&limit=50'); sleep(Math.random() * 3); }
