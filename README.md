# CryptoHunter

A fast, responsive cryptocurrency market tracker built with React, Vite and Tailwind CSS. Market data comes from the [CoinGecko API](https://www.coingecko.com/en/api).

## Features

- **Markets:** top 1,000 assets by market cap, 50 per page, with price, 1h / 24h / 7d change, volume, market cap and 7-day sparklines. Columns are sortable and prices auto-refresh every minute.
- **Highlights:** trending coins plus the top gainers and losers.
- **Coin pages** (`/coins/:id`): interactive price chart (24H to 1Y), 24h range, market stats, all-time high and low, supply, performance over time, a converter, project links and description.
- **Search:** instant, debounced search by name or symbol with keyboard navigation. Press `/` to focus it.
- **Watchlist:** star any coin; the list is saved in the browser (`localStorage`).
- **Currencies:** USD, EUR, GBP, INR, PKR, JPY or BTC; the choice is remembered.
- **Global overview bar:** total market cap, 24h volume and BTC/ETH dominance.
- **Resilience:** responses are cached, duplicate requests are shared, rate-limited calls retry with backoff, stale data is shown if a refresh fails, and every view has loading, empty and error states.
- **Accessibility:** semantic tables with `aria-sort`, keyboard-operable search (combobox), a skip link, visible focus rings and support for reduced motion.

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build
npm run lint
```

### Data proxy and API key

The browser never calls CoinGecko directly. Requests go to `/api/cg/*`, a small caching proxy ([server/coingecko-proxy.js](server/coingecko-proxy.js)) that:

- caches responses and shares them between visitors (CoinGecko's free tier allows only a few calls a minute),
- serves the last good response when CoinGecko rate-limits, and backs off for a while before trying again,
- only forwards the endpoints the app uses, so it can't be abused as an open proxy,
- keeps the API key on the server.

The proxy runs automatically in `npm run dev` and `npm run preview`, and as a serverless function on Vercel (`api/cg.js`, routed by `vercel.json`). A free **Demo** key raises the limit:

```bash
cp .env.example .env
# then set COINGECKO_API_KEY=<your demo key>   (set COINGECKO_PRO=1 for a paid key)
```

## Project structure

```
server/coingecko-proxy.js     server-side caching proxy for CoinGecko
api/cg.js                     Vercel function that exposes the proxy (vercel.json routes /api/cg/* to it)
src/
  api/coingecko.js            API client (talks to /api/cg): de-duplication, retries, error mapping
  hooks/useApi.js             data-fetching hook (auto-refresh, race-safe)
  hooks/useDocumentTitle.js
  context/PreferencesContext  currency and watchlist (persisted)
  lib/format.js               price, percent and compact-number formatting
  components/                 Layout, CoinTable, PriceChart, SearchBox, Sparkline, Pagination, ui
  pages/                      Markets, CoinDetail, Watchlist, NotFound
```

## Deployment

- **Vercel (recommended):** import the repo and set `COINGECKO_API_KEY` in the project settings. The caching proxy runs as a serverless function, and `vercel.json` routes everything else to the app.
- **Netlify:** `public/_redirects` forwards `/api/cg/*` to CoinGecko. That works, but without the shared cache.
- **Other hosts:** serve `dist/` with an SPA fallback to `index.html`, and route `/api/cg/*` through `server/coingecko-proxy.js` (`handleCoingecko` works from any Node server).

## Disclaimer

Market data is provided by CoinGecko for informational purposes only and is not financial advice.
