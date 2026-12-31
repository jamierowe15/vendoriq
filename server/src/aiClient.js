// SPDX-License-Identifier: MIT
// Calls the internal Python AI service. Express stays the security boundary: the user's token and
// role are checked here first; the AI service only trusts requests carrying the shared internal key.
const DEV_KEY = 'local-dev-only-key';

// The AI service sleeps when idle and can take most of a minute to start, so the default wait is long.
export async function callAi(path, body, user, { timeoutMs = 60000 } = {}) {
  const base = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001';
  let res;
  try {
    res = await fetch(`${base}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Key': process.env.AI_SERVICE_KEY || DEV_KEY,
        'X-User-Email': user?.email || 'anonymous'
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch {
    const err = new Error('AI service unavailable. Core VendorIQ features still work.');
    err.status = 503;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(typeof data.detail === 'string' ? data.detail : 'AI service error');
    err.status = res.status === 400 || res.status === 422 ? 400 : 502;
    throw err;
  }
  return data;
}
