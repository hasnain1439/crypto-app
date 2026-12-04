import { useEffect, useMemo, useState } from "react";
import { formatCompact } from "../lib/format";
import { Link, useSearchParams } from "react-router-dom";
import { FiTrendingUp, FiTrendingDown, FiZap } from "react-icons/fi";
import { api } from "../api/coingecko";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { usePreferences } from "../context/PreferencesContext";
import CoinTable from "../components/CoinTable";
import Pagination from "../components/Pagination";
import { ErrorState, PercentChange, Skeleton } from "../components/ui";

const PER_PAGE = 50;
const MAX_PAGES = 20; // top 1,000 assets by market cap

function HighlightCard({ title, icon, items, loading, render }) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
        {icon}
        {title}
      </h2>
      <ul className="space-y-1">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 py-1.5">
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="ml-auto h-4 w-14" />
              </li>
            ))
          : items.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/coins/${item.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-surface-2"
                >
                  <img src={item.image} alt="" className="h-6 w-6 rounded-full" loading="lazy" />
                  <span className="truncate font-medium text-ink">{item.name}</span>
                  <span className="text-xs uppercase text-ink-faint">{item.symbol}</span>
                  <span className="ml-auto shrink-0">{render(item)}</span>
                </Link>
              </li>
            ))}
        {!loading && items.length === 0 && <li className="py-2 text-sm text-ink-faint">No data right now.</li>}
      </ul>
    </section>
  );
}

/** Headline written from live numbers, so the page says something real about today's market. */
function MarketSummary({ updatedAt }) {
  const { currency } = usePreferences();
  const { data } = useApi(() => api.global(), []);
  const g = data?.data;
  const cap = g?.total_market_cap?.[currency];
  const change = g?.market_cap_change_percentage_24h_usd;
  const now = useNow(5000);
  const ago = updatedAt ? Math.max(0, Math.round((now - updatedAt) / 1000)) : null;

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">Today&apos;s crypto market</h1>
        {g ? (
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-muted">
            The total crypto market is worth <span className="num font-medium text-ink">{formatCompact(cap, currency)}</span>,{" "}
            {change >= 0 ? "up" : "down"}{" "}
            <span className={`num font-medium ${change >= 0 ? "text-up" : "text-down"}`}>
              {Math.abs(change ?? 0).toFixed(2)}%
            </span>{" "}
            in the last 24 hours. Bitcoin makes up{" "}
            <span className="num font-medium text-ink">{g.market_cap_percentage?.btc?.toFixed(1)}%</span> of it.
          </p>
        ) : (
          <Skeleton className="mt-3 h-5 w-full max-w-xl" />
        )}
      </div>
      {ago !== null && (
        <p className="flex shrink-0 items-center gap-2 text-xs text-ink-faint">
          <span className="h-1.5 w-1.5 rounded-full bg-up" aria-hidden />
          Live · updated {ago < 5 ? "just now" : `${ago}s ago`}
        </p>
      )}
    </header>
  );
}

function useNow(interval) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

export default function Markets() {
  useDocumentTitle("Cryptocurrency Prices by Market Cap");
  const { currency } = usePreferences();
  const [params, setParams] = useSearchParams();
  const page = Math.min(MAX_PAGES, Math.max(1, Number(params.get("page")) || 1));

  const markets = useApi(() => api.markets({ currency, page, perPage: PER_PAGE }), [currency, page], {
    refreshMs: 60_000,
  });
  const trending = useApi(() => api.trending(), []);

  const { gainers, losers } = useMemo(() => {
    const list = (markets.data || []).filter((c) => typeof c.price_change_percentage_24h_in_currency === "number");
    const byChange = [...list].sort(
      (a, b) => b.price_change_percentage_24h_in_currency - a.price_change_percentage_24h_in_currency,
    );
    return { gainers: byChange.slice(0, 3), losers: byChange.slice(-3).reverse() };
  }, [markets.data]);

  const trendingItems = (trending.data?.coins || []).slice(0, 3).map(({ item }) => ({
    id: item.id,
    name: item.name,
    symbol: item.symbol,
    image: item.small || item.thumb,
    rank: item.market_cap_rank,
    change: item.data?.price_change_percentage_24h?.[currency] ?? item.data?.price_change_percentage_24h?.usd,
  }));

  const changePage = (p) => {
    setParams(p === 1 ? {} : { page: String(p) });
    document.getElementById("market-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderChange = (c) => <PercentChange value={c.price_change_percentage_24h_in_currency} />;

  return (
    <div className="space-y-8">
      <MarketSummary updatedAt={markets.updatedAt} />

      <div className="grid gap-4 md:grid-cols-3">
        <HighlightCard
          title="Trending searches"
          icon={<FiZap className="text-brand" />}
          items={trendingItems}
          loading={trending.loading}
          render={(c) =>
            typeof c.change === "number" ? (
              <PercentChange value={c.change} />
            ) : (
              <span className="text-xs text-ink-faint">#{c.rank ?? "—"}</span>
            )
          }
        />
        <HighlightCard
          title="Biggest gainers · 24h"
          icon={<FiTrendingUp className="text-up" />}
          items={gainers}
          loading={markets.loading}
          render={renderChange}
        />
        <HighlightCard
          title="Biggest losers · 24h"
          icon={<FiTrendingDown className="text-down" />}
          items={losers}
          loading={markets.loading}
          render={renderChange}
        />
      </div>

      <section id="market-table" className="scroll-mt-24 space-y-4">
        <h2 className="text-base font-semibold text-ink">Top {(page - 1) * PER_PAGE + 1}–{page * PER_PAGE} by market cap</h2>
        {markets.error ? (
          <div className="card">
            <ErrorState error={markets.error} onRetry={markets.retry} />
          </div>
        ) : (
          <CoinTable coins={markets.data} loading={markets.loading} rows={12} />
        )}
        <Pagination page={page} total={MAX_PAGES} onChange={changePage} />
      </section>
    </div>
  );
}
