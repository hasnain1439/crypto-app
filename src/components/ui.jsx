import { FiAlertTriangle, FiRefreshCw, FiStar } from "react-icons/fi";
import { usePreferences } from "../context/PreferencesContext";

export function PercentChange({ value, className = "" }) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return <span className={`text-ink-faint ${className}`}>—</span>;
  }
  const color = value > 0 ? "text-up" : value < 0 ? "text-down" : "text-ink-muted";
  const arrow = value > 0 ? "▲" : value < 0 ? "▼" : "";
  return (
    <span className={`num inline-flex items-center gap-1 font-medium ${color} ${className}`}>
      {arrow && <span className="text-[0.65em]" aria-hidden>{arrow}</span>}
      {Math.abs(value).toFixed(2)}%
      <span className="sr-only">{value >= 0 ? "up" : "down"}</span>
    </span>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function ErrorState({ error, onRetry, compact = false }) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-3 text-center ${compact ? "py-6" : "py-16"}`}
    >
      <FiAlertTriangle className="text-2xl text-amber-400" aria-hidden />
      <p className="max-w-md text-sm text-ink-muted">{error?.message || "Something went wrong."}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost border border-line">
          <FiRefreshCw aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}

export function WatchButton({ id, name, size = "md" }) {
  const { isWatched, toggleWatch } = usePreferences();
  const on = isWatched(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWatch(id);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`}
      title={on ? "Remove from watchlist" : "Add to watchlist"}
      className={`rounded-md transition-colors hover:bg-surface-3 ${size === "lg" ? "p-2.5" : "p-1.5"} ${
        on ? "text-star" : "text-ink-faint hover:text-ink-muted"
      }`}
    >
      <FiStar className={size === "lg" ? "text-lg" : "text-sm"} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

export function StatCard({ label, value, sub, loading }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-6 w-28" />
      ) : (
        <p className="num mt-1.5 text-lg font-semibold text-ink">{value}</p>
      )}
      {sub && !loading && <div className="mt-1 text-xs">{sub}</div>}
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <h2 className="text-base font-semibold text-ink">{children}</h2>
      {action}
    </div>
  );
}
