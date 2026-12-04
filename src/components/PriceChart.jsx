import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/coingecko";
import { useApi } from "../hooks/useApi";
import { formatCompact, formatPrice } from "../lib/format";
import { useChartColors } from "../context/PreferencesContext";
import { ErrorState, PercentChange, Skeleton } from "./ui";

const RANGES = [
  { label: "24H", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
];

function tickFormatter(days) {
  return (ts) => {
    const d = new Date(ts);
    if (days <= 1) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    if (days <= 90) return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  };
}

function ChartTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null;
  const { t, price } = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs shadow-xl">
      <p className="text-ink-muted">
        {new Date(t).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
      </p>
      <p className="num mt-0.5 text-sm font-semibold text-ink">{formatPrice(price, currency)}</p>
    </div>
  );
}

/**
 * `fallback7d` is the hourly 7-day series that comes with the coin itself ({ prices, endTime, scale }).
 * It is drawn when the chart endpoint is busy, so the 7D view never shows an error.
 */
export default function PriceChart({ coinId, currency, fallback7d }) {
  const [days, setDays] = useState(7);
  const colors = useChartColors();
  const { data, loading, error, retry } = useApi(() => api.chart(coinId, currency, days), [coinId, currency, days]);

  const fallbackPoints = useMemo(() => {
    const prices = fallback7d?.prices;
    if (!prices?.length) return null;
    const step = (7 * 24 * 3600 * 1000) / (prices.length - 1);
    return prices.map((p, i) => ({ t: fallback7d.endTime - (prices.length - 1 - i) * step, price: p * fallback7d.scale }));
  }, [fallback7d]);

  const useFallback = days === 7 && !data && fallbackPoints && (loading || error);
  const points = useMemo(
    () => (useFallback ? fallbackPoints : (data?.prices || []).map(([t, price]) => ({ t, price }))),
    [data, useFallback, fallbackPoints],
  );
  const change = points.length > 1 ? ((points.at(-1).price - points[0].price) / points[0].price) * 100 : null;
  const up = (change ?? 0) >= 0;
  const color = up ? colors.up : colors.down;

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-ink">Price chart</h2>
          {(useFallback || !loading) && change !== null && <PercentChange value={change} className="text-sm" />}
        </div>
        <div className="flex rounded-lg border border-line bg-surface-2 p-0.5" role="group" aria-label="Chart range">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              aria-pressed={days === r.days}
              className={`chip ${days === r.days ? "bg-surface-3 text-ink" : "text-ink-muted hover:text-ink"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 sm:h-80">
        {!useFallback && loading ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : !useFallback && error ? (
          <ErrorState error={error} onRetry={retry} compact />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="t"
                type="number"
                domain={["dataMin", "dataMax"]}
                scale="time"
                tickFormatter={tickFormatter(days)}
                tick={{ fill: colors.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={40}
              />
              <YAxis
                dataKey="price"
                orientation="right"
                domain={["auto", "auto"]}
                tickFormatter={(v) => (Math.abs(v) >= 1000 ? formatCompact(v, currency) : formatPrice(v, currency))}
                tick={{ fill: colors.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip
                content={<ChartTooltip currency={currency} />}
                cursor={{ stroke: colors.cursor, strokeDasharray: "3 3" }}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={color}
                strokeWidth={2}
                fill="url(#priceFill)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0, fill: color }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
