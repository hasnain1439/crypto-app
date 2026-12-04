import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePreferences } from "../context/PreferencesContext";
import { formatCompact, formatPrice } from "../lib/format";
import Sparkline from "./Sparkline";
import { PercentChange, Skeleton, WatchButton } from "./ui";

const COLUMNS = [
  { key: "market_cap_rank", label: "#", align: "left", className: "w-12 hidden sm:table-cell" },
  { key: "name", label: "Asset", align: "left" },
  { key: "current_price", label: "Price", align: "right" },
  { key: "price_change_percentage_1h_in_currency", label: "1h", align: "right", className: "hidden lg:table-cell" },
  { key: "price_change_percentage_24h_in_currency", label: "24h", align: "right" },
  { key: "price_change_percentage_7d_in_currency", label: "7d", align: "right", className: "hidden md:table-cell" },
  { key: "total_volume", label: "Volume (24h)", align: "right", className: "hidden xl:table-cell" },
  { key: "market_cap", label: "Market Cap", align: "right", className: "hidden md:table-cell" },
  { key: "sparkline", label: "Last 7 days", align: "right", className: "hidden lg:table-cell", sortable: false },
];

function sortCoins(coins, { key, dir }) {
  if (!key) return coins;
  const mult = dir === "asc" ? 1 : -1;
  return [...coins].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === "string") return av.localeCompare(bv) * mult;
    return (av - bv) * mult;
  });
}

export default function CoinTable({ coins, loading, rows = 10, emptyMessage }) {
  const { currency } = usePreferences();
  const navigate = useNavigate();
  const [sort, setSort] = useState({ key: null, dir: "desc" });

  const sorted = useMemo(() => sortCoins(coins || [], sort), [coins, sort]);

  // First click uses the natural direction for the column, later clicks flip it.
  const toggleSort = (key) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "name" || key === "market_cap_rank" ? "asc" : "desc" },
    );

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-line text-xs text-ink-muted">
            <tr>
              <th className="w-10 px-2 py-3" aria-label="Watchlist" />
              {COLUMNS.map((col) => {
                const active = sort.key === col.key;
                const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : undefined;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={`px-3 py-3 font-medium ${col.align === "right" ? "text-right" : "text-left"} ${col.className || ""}`}
                  >
                    {col.sortable === false ? (
                      col.label
                    ) : (
                      <button
                        onClick={() => toggleSort(col.key)}
                        className={`inline-flex items-center gap-1 hover:text-ink ${active ? "text-ink" : ""}`}
                      >
                        {col.label}
                        <span className="w-2 text-[9px]" aria-hidden>
                          {active ? (sort.dir === "asc" ? "▲" : "▼") : ""}
                        </span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {loading &&
              Array.from({ length: rows }).map((_, i) => (
                <tr key={i}>
                  <td className="px-2 py-4" />
                  <td className="hidden px-3 py-4 sm:table-cell"><Skeleton className="h-4 w-5" /></td>
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-7 w-7 rounded-full" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                  </td>
                  {COLUMNS.slice(2).map((c) => (
                    <td key={c.key} className={`px-3 py-4 ${c.className || ""}`}>
                      <Skeleton className="ml-auto h-4 w-16" />
                    </td>
                  ))}
                </tr>
              ))}

            {!loading && sorted.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length + 1} className="px-4 py-14 text-center text-sm text-ink-muted">
                  {emptyMessage || "No assets to show."}
                </td>
              </tr>
            )}

            {!loading &&
              sorted.map((coin) => (
                <tr
                  key={coin.id}
                  onClick={() => navigate(`/coins/${coin.id}`)}
                  className="group cursor-pointer transition-colors hover:bg-surface-2"
                >
                  <td className="px-2 py-3 text-center">
                    <WatchButton id={coin.id} name={coin.name} />
                  </td>
                  <td className="num hidden px-3 py-3 text-ink-muted sm:table-cell">{coin.market_cap_rank ?? "—"}</td>
                  <td className="px-3 py-3">
                    <Link
                      to={`/coins/${coin.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-3"
                    >
                      <img src={coin.image} alt="" className="h-7 w-7 rounded-full" loading="lazy" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink group-hover:text-brand">{coin.name}</span>
                        <span className="block text-xs uppercase text-ink-faint">{coin.symbol}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="num px-3 py-3 text-right font-medium text-ink">{formatPrice(coin.current_price, currency)}</td>
                  <td className="hidden px-3 py-3 text-right lg:table-cell">
                    <PercentChange value={coin.price_change_percentage_1h_in_currency} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <PercentChange value={coin.price_change_percentage_24h_in_currency ?? coin.price_change_percentage_24h} />
                  </td>
                  <td className="hidden px-3 py-3 text-right md:table-cell">
                    <PercentChange value={coin.price_change_percentage_7d_in_currency} />
                  </td>
                  <td className="num hidden px-3 py-3 text-right text-ink-muted xl:table-cell">
                    {formatCompact(coin.total_volume, currency)}
                  </td>
                  <td className="num hidden px-3 py-3 text-right text-ink-muted md:table-cell">
                    {formatCompact(coin.market_cap, currency)}
                  </td>
                  <td className="hidden px-3 py-2 lg:table-cell">
                    <div className="flex justify-end">
                      <Sparkline data={coin.sparkline_in_7d?.price} />
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
