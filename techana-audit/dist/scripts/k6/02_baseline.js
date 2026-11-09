// Test B — baseline performance: 1 VU, sequential, 2 minutes. Measures latency without contention.
import { sleep } from 'k6';
import { rpc, table, BOOT_RPCS, THRESHOLDS } from './lib.js';
export const options = { vus: 1, duration: '2m', thresholds: THRESHOLDS };
export default function () {
  for (const fn of BOOT_RPCS) rpc(fn);
  table('customers?select=id,name,city&order=name&limit=50');
  table('products?select=id,sku,name&limit=50');
  sleep(1);
}
