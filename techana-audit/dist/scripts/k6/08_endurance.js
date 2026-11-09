// Test H — endurance: 0.3 rps for 2 h on staging while the production cron schedule is replayed (staging has no cron jobs today, see report 02 §limitations).
import { rpc, table, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = { scenarios: { soak: { executor: 'constant-arrival-rate', rate: 18, timeUnit: '1m', duration: '2h', preAllocatedVUs: 5, maxVUs: 20 } }, thresholds: THRESHOLDS };
export default function () { for (const fn of BOOT_RPCS) rpc(fn); table('customers?select=id&limit=20'); }
