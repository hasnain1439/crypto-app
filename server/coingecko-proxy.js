/**
 * Caching proxy for the CoinGecko API.
 *
 * Browsers talk to /api/cg/<path> instead of CoinGecko directly, so that:
 *  - responses are cached and shared between all visitors (the free tier allows only a few calls a minute),
 *  - when CoinGecko rate-limits us, the last good response is served instead of an error,
 *  - an API key, if any, stays on the server (COINGECKO_API_KEY).
 *
 * Used by the Vite dev/preview server (vite.config.js) and the Vercel function (api/cg/[...path].js).
 */

const UPSTREAM = "https://api.coingecko.com/api/v3";

// Only the endpoints the app uses. Anything else is rejected, so this can't be used as an open proxy.
const ROUTES = [
  { re: /^global$/, ttl: 120 },
  { re: /^search\/trending$/, ttl: 300 },
  { re: /^search$/, ttl: 300 },
  { re: /^coins\/markets$/, ttl: 60 },
  { re: /^coins\/[a-z0-9-]+\/market_chart$/, ttl: 300 },
  { re: /^coins\/[a-z0-9-]+$/, ttl: 60 },
];

const cache = new Map(); // key -> { body, status, fetchedAt }
const inflight = new Map();
let cooldownUntil = 0; // after a 429, stop calling upstream for a while
const MAX_ENTRIES = 500;

function remember(key, entry) {
  cache.delete(key);
  cache.set(key, entry);
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
}

async function fetchUpstream(path, search) {
  const headers = { accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY;
  const pro = ["1", "true"].includes(String(process.env.COINGECKO_PRO ?? "").trim().toLowerCase());
  if (key) headers[pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = key;
  const base = pro ? "https://pro-api.coingecko.com/api/v3" : UPSTREAM;
  const res = await fetch(`${base}/${path}${search}`, { headers, signal: AbortSignal.timeout(15000) });
  return { status: res.status, body: await res.text(), retryAfter: res.headers.get("retry-after") };
}

/**
 * @param {string} path   e.g. "coins/bitcoin/market_chart"
 * @param {string} search e.g. "?vs_currency=usd&days=7"
 * @returns {Promise<{status:number, body:string, headers:Record<string,string>}>}
 */
export async function handleCoingecko(path, search = "") {
  const clean = path.replace(/^\/+|\/+$/g, "");
  const route = ROUTES.find((r) => r.re.test(clean));
  if (!route) {
    return { status: 404, body: JSON.stringify({ error: "Unknown endpoint" }), headers: {} };
  }

  const key = clean + search;
  const now = Date.now();
  const hit = cache.get(key);
  const fresh = hit && now - hit.fetchedAt < route.ttl * 1000;
  const cacheHeaders = (age, state) => ({
    "cache-control": `public, max-age=${Math.min(route.ttl, 60)}, s-maxage=${route.ttl}, stale-while-revalidate=600`,
    "x-cache": state,
    age: String(Math.floor(age / 1000)),
  });

  if (fresh) return { status: 200, body: hit.body, headers: cacheHeaders(now - hit.fetchedAt, "HIT") };

  const serveStale = () =>
    hit ? { status: 200, body: hit.body, headers: { ...cacheHeaders(now - hit.fetchedAt, "STALE"), "cache-control": "no-store" } } : null;

  if (now < cooldownUntil) {
    return (
      serveStale() ?? {
        status: 429,
        body: JSON.stringify({ error: "rate_limited" }),
        headers: { "retry-after": String(Math.ceil((cooldownUntil - now) / 1000)), "cache-control": "no-store" },
      }
    );
  }

  if (!inflight.has(key)) {
    inflight.set(
      key,
      fetchUpstream(clean, search).finally(() => inflight.delete(key)),
    );
  }

  try {
    const res = await inflight.get(key);
    if (res.status === 200) {
      remember(key, { body: res.body, fetchedAt: Date.now() });
      return { status: 200, body: res.body, headers: cacheHeaders(0, "MISS") };
    }
    if (res.status === 429) {
      cooldownUntil = Date.now() + (Number(res.retryAfter) || 30) * 1000;
    }
    return (
      serveStale() ?? {
        status: res.status,
        body: res.body,
        headers: { "cache-control": "no-store", ...(res.retryAfter ? { "retry-after": res.retryAfter } : {}) },
      }
    );
  } catch {
    return serveStale() ?? { status: 502, body: JSON.stringify({ error: "upstream_unreachable" }), headers: { "cache-control": "no-store" } };
  }
}

/** Connect/Express-style middleware for the Vite dev and preview servers. */
export function coingeckoMiddleware() {
  return async (req, res, next) => {
    if (!req.url.startsWith("/api/cg/")) return next();
    const url = new URL(req.url, "http://localhost");
    const out = await handleCoingecko(url.pathname.slice("/api/cg/".length), url.search);
    res.statusCode = out.status;
    res.setHeader("content-type", "application/json; charset=utf-8");
    for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
    res.end(out.body);
  };
}
