import { config } from '../config.js';

export class TmdbError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

const cache = new Map();
const inflight = new Map();
const MAX_CACHE_ENTRIES = 600;

function cacheKey(path, params) {
  const sorted = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('&');
  return `${path}?${sorted}`;
}

/**
 * Server-side TMDB client with a short in-memory cache (5-10 minutes).
 * The API key never leaves this process.
 */
export async function tmdb(path, params = {}) {
  if (!config.tmdbApiKey) {
    throw new TmdbError('TMDB is not configured. Add TMDB_API_KEY to the server environment.', 503);
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const key = cacheKey(cleanPath, params);
  const now = Date.now();

  const hit = cache.get(key);
  if (hit && hit.expires > now) return hit.data;

  if (inflight.has(key)) return inflight.get(key);

  const url = new URL(`${config.tmdbBaseUrl}${cleanPath}`);
  url.searchParams.set('api_key', config.tmdbApiKey);
  if (!url.searchParams.has('language')) url.searchParams.set('language', 'en-US');
  for (const [param, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    url.searchParams.set(param, String(value));
  }

  const request = (async () => {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    } catch {
      throw new TmdbError('Could not reach TMDB. Please try again in a moment.', 504);
    }
    if (!response.ok) {
      if (response.status === 401) {
        throw new TmdbError('TMDB rejected the API key. Check TMDB_API_KEY on the server.', 502);
      }
      if (response.status === 404) throw new TmdbError('That title could not be found on TMDB.', 404);
      throw new TmdbError(`TMDB request failed (${response.status}).`, 502);
    }
    const data = await response.json();
    cache.set(key, { data, expires: Date.now() + config.tmdbCacheTtlMs });
    if (cache.size > MAX_CACHE_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    return data;
  })();

  inflight.set(key, request);
  try {
    return await request;
  } finally {
    inflight.delete(key);
  }
}
