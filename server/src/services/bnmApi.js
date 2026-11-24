/**
 * FinSight AI - Bank Negara Malaysia open data API (https://apikijangportal.bnm.gov.my/).
 * Public, free, no key. Used for daily exchange rates (Travel goals) and the Kijang Emas gold
 * price (gold goals, zakat nisab). Each answer is cached; when BNM cannot be reached the last good
 * answer is kept, so a short outage does not change anyone's plan.
 */

const BASE = process.env.BNM_API_URL || 'https://api.bnm.gov.my/public';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // BNM updates these once a working day
const RETRY_AFTER_FAIL_MS = 10 * 60 * 1000;
const cache = new Map(); // path -> { at, data, failedAt }

async function bnmGet(path) {
  const hit = cache.get(path);
  const now = Date.now();
  if (hit?.data && now - hit.at < CACHE_TTL_MS) return hit.data;
  if (hit?.failedAt && now - hit.failedAt < RETRY_AFTER_FAIL_MS) return hit.data || null;
  if (process.env.BNM_API === 'off') return hit?.data || null; // tests and offline evaluation

  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Accept: 'application/vnd.BNM.API.v1+json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json || !json.data) throw new Error('no data in the answer');
    cache.set(path, { at: now, data: json.data });
    return json.data;
  } catch (err) {
    console.warn(`[BNM] ${path} unavailable: ${err.message}`);
    cache.set(path, { ...(hit || {}), failedAt: now });
    return hit?.data || null;
  }
}

module.exports = { bnmGet };
