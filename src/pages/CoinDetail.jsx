import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiExternalLink, FiGithub, FiGlobe } from "react-icons/fi";
import { api } from "../api/coingecko";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { usePreferences } from "../context/PreferencesContext";
import { CURRENCIES, formatCompact, formatDate, formatNumber, formatPrice } from "../lib/format";
import PriceChart from "../components/PriceChart";
import { ErrorState, PercentChange, Skeleton, StatCard, WatchButton } from "../components/ui";

/** CoinGecko descriptions contain HTML; render them as plain text paragraphs. */
function toParagraphs(html) {
  if (!html) return [];
  const doc = new DOMParser().parseFromString(html.replace(/\r?\n/g, "<br>"), "text/html");
  doc.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  return (doc.body.textContent || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function RangeBar({ low, high, current, currency }) {
  const pct = high > low ? Math.min(100, Math.max(0, ((current - low) / (high - low)) * 100)) : 50;
  return (
    <div className="mt-4">
      <div className="relative h-1.5 rounded-full bg-surface-3">
        <div className="absolute inset-y-0 left-0 rounded-full bg-ink-muted" style={{ width: `${pct}%` }} />
      </div>
      <div className="num mt-1.5 flex justify-between text-xs text-ink-muted">
        <span>Low {formatPrice(low, currency)}</span>
        <span className="text-ink-faint">24h range</span>
        <span>High {formatPrice(high, currency)}</span>
      </div>
    </div>
  );
}

function StatRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="num text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

function Converter({ symbol, price, currency }) {
  const [amount, setAmount] = useState("1");
  const fiat = CURRENCIES.find((c) => c.code === currency);
  const n = parseFloat(amount);
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="mb-3 text-sm font-semibold text-ink">Converter</h2>
      <label className="flex items-center rounded-lg border border-line bg-surface-2 focus-within:border-brand/60">
        <input
          type="number"
          min="0"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="num w-full bg-transparent px-3 py-2.5 text-sm text-ink focus:outline-none"
          aria-label={`Amount in ${symbol.toUpperCase()}`}
        />
        <span className="px-3 text-xs font-semibold uppercase text-ink-muted">{symbol}</span>
      </label>
      <div className="mt-2 flex items-center justify-between rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm">
        <span className="num font-medium text-ink">
          {Number.isFinite(n) && typeof price === "number" ? formatPrice(n * price, currency) : "—"}
        </span>
        <span className="text-xs font-semibold text-ink-muted">{fiat?.label}</span>
      </div>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-center gap-4">
        <Skeleton className="h-14 w-14 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-8 w-56" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

export default function CoinDetail() {
  const { id } = useParams();
  const { currency } = usePreferences();
  const { data: coin, loading, error, retry } = useApi(() => api.coin(id), [id], { refreshMs: 60_000 });
  const [expanded, setExpanded] = useState(false);

  useDocumentTitle(coin ? `${coin.name} (${coin.symbol?.toUpperCase()}) Price` : "Loading…");

  const about = useMemo(() => toParagraphs(coin?.description?.en), [coin]);

  if (loading) return <DetailSkeleton />;
  if (error) {
    return (
      <div className="card">
        <ErrorState error={error} onRetry={error.status === 404 ? undefined : retry} />
        <p className="pb-10 text-center">
          <Link to="/" className="text-sm text-brand hover:underline">Back to markets</Link>
        </p>
      </div>
    );
  }
  if (!coin) return null;

  const m = coin.market_data || {};
  const pick = (field) => m[field]?.[currency];
  const price = pick("current_price");
  const links = [
    coin.links?.homepage?.[0] && { href: coin.links.homepage[0], label: "Website", icon: <FiGlobe /> },
    coin.links?.blockchain_site?.[0] && { href: coin.links.blockchain_site[0], label: "Explorer", icon: <FiExternalLink /> },
    coin.links?.repos_url?.github?.[0] && { href: coin.links.repos_url.github[0], label: "Source code", icon: <FiGithub /> },
    coin.links?.subreddit_url && { href: coin.links.subreddit_url, label: "Reddit", icon: <FiExternalLink /> },
  ].filter((l) => l && /^https?:\/\//i.test(l.href));

  return (
    <div className="space-y-6 animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <FiArrowLeft /> Markets
      </Link>

      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <img src={coin.image?.large} alt="" className="h-12 w-12 rounded-full" />
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{coin.name}</h1>
          <span className="rounded-md bg-surface-3 px-2 py-0.5 text-xs font-semibold uppercase text-ink-muted">
            {coin.symbol}
          </span>
          {coin.market_cap_rank && (
            <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
              Rank #{coin.market_cap_rank}
            </span>
          )}
          <WatchButton id={coin.id} name={coin.name} size="lg" />
        </div>
        <div className="mt-4 flex flex-wrap items-baseline gap-3">
          <p className="num text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{formatPrice(price, currency)}</p>
          <PercentChange value={m.price_change_percentage_24h_in_currency?.[currency]} className="text-lg" />
          <span className="text-xs text-ink-faint">24h</span>
        </div>
        {typeof pick("low_24h") === "number" && (
          <div className="max-w-xl">
            <RangeBar low={pick("low_24h")} high={pick("high_24h")} current={price} currency={currency} />
          </div>
        )}
        {links.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-ghost border border-line py-1.5 text-xs"
              >
                {l.icon}
                {l.label}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Key stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Market cap"
          value={formatCompact(pick("market_cap"), currency)}
          sub={<PercentChange value={m.market_cap_change_percentage_24h_in_currency?.[currency]} />}
        />
        <StatCard label="Volume (24h)" value={formatCompact(pick("total_volume"), currency)} />
        <StatCard label="Fully diluted valuation" value={formatCompact(pick("fully_diluted_valuation"), currency)} />
        <StatCard
          label="Circulating supply"
          value={formatNumber(m.circulating_supply)}
          sub={
            m.max_supply ? (
              <span className="text-ink-faint">
                {((m.circulating_supply / m.max_supply) * 100).toFixed(1)}% of max supply
              </span>
            ) : null
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <PriceChart
            coinId={coin.id}
            currency={currency}
            fallback7d={
              m.sparkline_7d?.price?.length && m.current_price?.usd
                ? {
                    prices: m.sparkline_7d.price, // always quoted in USD
                    endTime: Date.parse(m.last_updated) || Date.now(),
                    scale: (price ?? m.current_price.usd) / m.current_price.usd,
                  }
                : null
            }
          />

          <section className="card p-4 sm:p-5">
            <h2 className="mb-4 text-sm font-semibold text-ink">Performance</h2>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {[
                ["1h", m.price_change_percentage_1h_in_currency],
                ["24h", m.price_change_percentage_24h_in_currency],
                ["7d", m.price_change_percentage_7d_in_currency],
                ["30d", m.price_change_percentage_30d_in_currency],
                ["200d", m.price_change_percentage_200d_in_currency],
                ["1y", m.price_change_percentage_1y_in_currency],
              ].map(([label, v]) => (
                <div key={label} className="rounded-xl border border-line bg-surface-2 p-3 text-center">
                  <p className="text-xs text-ink-muted">{label}</p>
                  <PercentChange value={v?.[currency]} className="mt-1 text-sm" />
                </div>
              ))}
            </div>
          </section>

          {about.length > 0 && (
            <section className="card p-4 sm:p-5">
              <h2 className="mb-3 text-sm font-semibold text-ink">About {coin.name}</h2>
              <div className={`space-y-3 text-sm leading-relaxed text-ink-muted ${expanded ? "" : "line-clamp-5"}`}>
                {(expanded ? about : about.slice(0, 2)).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              {(about.length > 2 || about[0].length > 500) && (
                <button onClick={() => setExpanded((e) => !e)} className="mt-3 text-sm font-medium text-brand hover:underline">
                  {expanded ? "Show less" : "Read more"}
                </button>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <Converter symbol={coin.symbol} price={price} currency={currency} />

          <section className="card p-4 sm:p-5">
            <h2 className="mb-1 text-sm font-semibold text-ink">Statistics</h2>
            <dl className="divide-y divide-line/70">
              <StatRow label="All-time high">
                {formatPrice(pick("ath"), currency)}
                <span className="block text-xs font-normal text-ink-faint">{formatDate(m.ath_date?.[currency])}</span>
              </StatRow>
              <StatRow label="From ATH">
                <PercentChange value={m.ath_change_percentage?.[currency]} />
              </StatRow>
              <StatRow label="All-time low">
                {formatPrice(pick("atl"), currency)}
                <span className="block text-xs font-normal text-ink-faint">{formatDate(m.atl_date?.[currency])}</span>
              </StatRow>
              <StatRow label="Total supply">{formatNumber(m.total_supply)}</StatRow>
              <StatRow label="Max supply">{m.max_supply ? formatNumber(m.max_supply) : "∞"}</StatRow>
              {coin.genesis_date && <StatRow label="Launched">{formatDate(coin.genesis_date)}</StatRow>}
              {coin.hashing_algorithm && <StatRow label="Algorithm">{coin.hashing_algorithm}</StatRow>}
            </dl>
          </section>

          {coin.categories?.filter(Boolean).length > 0 && (
            <section className="card p-4 sm:p-5">
              <h2 className="mb-3 text-sm font-semibold text-ink">Categories</h2>
              <div className="flex flex-wrap gap-2">
                {coin.categories.filter(Boolean).slice(0, 10).map((c) => (
                  <span key={c} className="chip bg-surface-3 text-ink-muted">{c}</span>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
