import { Link } from "react-router-dom";
import { FiStar } from "react-icons/fi";
import { api } from "../api/coingecko";
import { useApi } from "../hooks/useApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { usePreferences } from "../context/PreferencesContext";
import CoinTable from "../components/CoinTable";
import { ErrorState } from "../components/ui";

export default function Watchlist() {
  useDocumentTitle("Watchlist");
  const { currency, watchlist } = usePreferences();
  const ids = [...watchlist].sort().join(",");

  const { data, loading, error, retry } = useApi(
    () => api.markets({ currency, ids, perPage: 250 }),
    [currency, ids],
    { enabled: ids.length > 0, refreshMs: 60_000 },
  );

  // Hide coins removed from the watchlist immediately, before the refetch completes.
  const coins = (data || []).filter((c) => watchlist.includes(c.id));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Watchlist</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Coins you star are saved in this browser and appear here.
        </p>
      </header>

      {watchlist.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="rounded-full bg-brand-soft p-3 text-brand">
            <FiStar size={22} />
          </span>
          <h2 className="font-semibold text-ink">Your watchlist is empty</h2>
          <p className="max-w-sm text-sm text-ink-muted">
            Tap the star next to any coin to follow its price here.
          </p>
          <Link to="/" className="btn-primary mt-2">
            Browse markets
          </Link>
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState error={error} onRetry={retry} />
        </div>
      ) : (
        <CoinTable coins={coins} loading={loading && !data} rows={Math.min(watchlist.length, 8)} />
      )}
    </div>
  );
}
