// One place for every API call: adds the sign-in token (or demo header) and handles errors.
import { InteractionRequiredAuthError } from '@azure/msal-browser';
import { msalInstance, apiRequest } from './authConfig.js';

const BASE = import.meta.env.VITE_API_URL || '';

// Public read-only demo (bonus feature)
export const isDemo = () => {
  try { return sessionStorage.getItem('vendoriq-demo') === '1'; } catch { return false; }
};
export const startDemo = () => { sessionStorage.setItem('vendoriq-demo', '1'); window.location.assign('/'); };
export const endDemo = () => { sessionStorage.removeItem('vendoriq-demo'); window.location.assign('/'); };

// Wakes the API, database and AI service early. If it fails, the real calls still report the problem.
export const wakeUp = () => { fetch(`${BASE}/api/warmup`).catch(() => {}); };

async function getToken() {
  const account = msalInstance.getActiveAccount();
  if (!account) return null;
  try {
    const { accessToken } = await msalInstance.acquireTokenSilent({ ...apiRequest, account });
    return accessToken;
  } catch (err) {
    if (err instanceof InteractionRequiredAuthError) await msalInstance.acquireTokenRedirect(apiRequest);
    throw err;
  }
}

// Reads are safe to repeat, so try again if the API is still starting or the database is still waking.
async function fetchWithRetry(url, options) {
  const tries = (options.method || 'GET') === 'GET' ? 3 : 1;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, options);
      if (![502, 503, 504].includes(res.status) || attempt >= tries) return res;
    } catch (err) {
      if (attempt >= tries) throw err;
    }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
}

export async function api(path, options = {}) {
  const demo = isDemo();
  const token = demo ? null : await getToken();
  const res = await fetchWithRetry(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(demo ? { 'X-Demo-Mode': '1' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const details = data.details ? ': ' + Object.entries(data.details).map(([k, v]) => `${k} ${v.join(', ')}`).join('; ') : '';
    throw new Error((data.error || `Request failed (${res.status})`) + details);
  }
  return data;
}
