// SPDX-License-Identifier: MIT
// Wakes the database and the AI service, which both sleep when idle. The website calls this as soon as
// it opens, so they are usually ready by the time a visitor clicks something.
import { getPool } from './db.js';
import { callAi } from './aiClient.js';

const MIN_GAP_MS = 60_000; // the route is public, so do the work at most once a minute
let lastRun = 0;

export function warmUp() {
  if (Date.now() - lastRun < MIN_GAP_MS) return;
  lastRun = Date.now();
  Promise.allSettled([
    (async () => (await getPool()).request().query('SELECT 1'))(),
    callAi('/v1/health', null, null, { timeoutMs: 120_000 })
  ]);
}
