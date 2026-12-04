import axios from "axios";

// All calls go through our own caching proxy (server/coingecko-proxy.js), never straight to CoinGecko.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || "/api/cg",
  timeout: 20000,
});

/**
 * The public CoinGecko API is rate limited, so every GET goes through a small
 * in-memory cache. Identical requests made while one is in flight share it.
 */
const cache = new Map(); // key -> { data, expires }
const inflight = new Map(); // key -> Promise

export class ApiError extends Error {
  constructor(message, { status, rateLimited = false, retryAfter } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.rateLimited = rateLimited;
    this.retryAfter = retryAfter; // seconds
  }
}

function toApiError(err) {
  const status = err?.response?.status;
  if (status === 429) {
    const retryAfter = Math.min(60, Number(err.response.headers?.["retry-after"]) || 20);
    return new ApiError("Live data is busy right now. Retrying automatically in a few seconds…", {
      status,
      rateLimited: true,
      retryAfter,
    });
  }
  if (status === 404) return new ApiError("We couldn't find that asset.", { status });
  if (!err?.response) return new ApiError("You appear to be offline. Check your connection and try again.");
  return new ApiError("Market data is temporarily unavailable. Please try again shortly.", { status });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Retries network and server errors with backoff (1.5s, then 4s). Rate limits are retried later by useApi. */
async function fetchWithRetry(path, params, attempt = 0) {
  try {
    return await client.get(path, { params });
  } catch (err) {
    const retriable = !err.response || err.response.status >= 500;
    if (!retriable || attempt >= 2) throw err;
    await sleep(attempt === 0 ? 1500 : 4000);
    return fetchWithRetry(path, params, attempt + 1);
  }
}

async function get(path, params = {}, ttl = 60_000) {
  const key = path + "?" + new URLSearchParams(params).toString();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  if (inflight.has(key)) return inflight.get(key);

  const request = fetchWithRetry(path, params)
    .then((res) => {
      cache.set(key, { data: res.data, expires: Date.now() + ttl });
      return res.data;
    })
    .catch((err) => {
      // Serve stale data rather than an error when we have it.
      if (hit) return hit.data;
      throw toApiError(err);
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, request);
  return request;
}

export const api = {
  global: () => get("/global", {}, 120_000),

  markets: ({ currency, page = 1, perPage = 50, ids, order = "market_cap_desc" }) =>
    get("/coins/markets", {
      vs_currency: currency,
      order,
      per_page: perPage,
      page,
      sparkline: true,
      price_change_percentage: "1h,24h,7d",
      ...(ids ? { ids } : {}),
    }),

  trending: () => get("/search/trending", {}, 300_000),

  search: (query) => get("/search", { query }, 300_000),

  coin: (id) =>
    get(
      `/coins/${encodeURIComponent(id)}`,
      {
        localization: false,
        tickers: false,
        community_data: false,
        developer_data: false,
        sparkline: true, // 7-day series doubles as the chart fallback when the chart endpoint is busy
      },
      60_000,
    ),

  chart: (id, currency, days) =>
    get(
      `/coins/${encodeURIComponent(id)}/market_chart`,
      { vs_currency: currency, days },
      days <= 1 ? 60_000 : 300_000,
    ),
};
