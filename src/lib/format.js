export const CURRENCIES = [
  { code: "usd", label: "USD", symbol: "$" },
  { code: "eur", label: "EUR", symbol: "€" },
  { code: "gbp", label: "GBP", symbol: "£" },
  { code: "inr", label: "INR", symbol: "₹" },
  { code: "pkr", label: "PKR", symbol: "₨" },
  { code: "jpy", label: "JPY", symbol: "¥" },
  { code: "btc", label: "BTC", symbol: "₿" },
];

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/** Full price with precision that adapts to magnitude (sub-cent coins keep their digits). */
export function formatPrice(value, currency = "usd") {
  if (!isNum(value)) return "—";
  const abs = Math.abs(value);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 2 : abs >= 0.01 ? 4 : abs >= 0.0001 ? 6 : 8;
  if (currency === "btc") {
    return "₿" + value.toLocaleString("en-US", { maximumFractionDigits: Math.max(digits, 6) });
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Compact amounts for large figures: $1.23T, $45.6B. */
export function formatCompact(value, currency = "usd") {
  if (!isNum(value)) return "—";
  if (currency === "btc") {
    return "₿" + new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value, opts = {}) {
  if (!isNum(value)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, ...opts }).format(value);
}

export function formatPercent(value) {
  if (!isNum(value)) return "—";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
