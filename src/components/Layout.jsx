import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { FiMenu, FiMonitor, FiMoon, FiSun, FiX } from "react-icons/fi";
import { api } from "../api/coingecko";
import { useApi } from "../hooks/useApi";
import { usePreferences } from "../context/PreferencesContext";
import { THEMES } from "../lib/theme";
import { CURRENCIES, formatCompact, formatPrice } from "../lib/format";
import { PercentChange } from "./ui";
import SearchBox from "./SearchBox";

function LogoMark({ className = "h-7 w-7" }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#2f7cf6" />
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="#fff" strokeWidth="2.2" />
      <path d="M16 5v5M16 22v5M5 16h5M22 16h5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5 text-ink" aria-label="CryptoHunter home">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-[-0.02em]">
        crypto<span className="text-ink-muted">hunter</span>
      </span>
    </Link>
  );
}

/** Scrolling strip of live prices for the top coins. Shares its request with the markets table. */
function Ticker() {
  const { currency } = usePreferences();
  const { data } = useApi(() => api.markets({ currency, page: 1, perPage: 50 }), [currency], { refreshMs: 60_000 });
  const coins = (data || []).slice(0, 20);
  if (!coins.length) return <div className="h-10 border-b border-line" />;
  const row = coins.map((c) => (
    <Link
      key={c.id}
      to={`/coins/${c.id}`}
      className="inline-flex items-center gap-2 px-5 text-xs text-ink-muted transition-colors hover:text-ink"
    >
      <img src={c.image} alt="" className="h-4 w-4 rounded-full" loading="lazy" />
      <span className="font-semibold uppercase text-ink">{c.symbol}</span>
      <span className="num">{formatPrice(c.current_price, currency)}</span>
      <PercentChange value={c.price_change_percentage_24h_in_currency} />
    </Link>
  ));
  return (
    <div className="ticker relative h-10 overflow-hidden border-b border-line bg-surface/40">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-canvas to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-canvas to-transparent" />
      <div className="flex h-full w-max animate-marquee items-center" aria-label="Live prices">
        {row}
        <div className="flex items-center" aria-hidden inert>{row}</div>
      </div>
    </div>
  );
}

const NAV = [
  { to: "/", label: "Markets", end: true },
  { to: "/watchlist", label: "Watchlist" },
];

function NavItem({ to, label, end, onClick }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          isActive ? "bg-surface-3 text-ink" : "text-ink-muted hover:text-ink"
        }`
      }
    >
      {label}
    </NavLink>
  );
}

function CurrencySelect() {
  const { currency, setCurrency } = usePreferences();
  return (
    <label className="relative">
      <span className="sr-only">Display currency</span>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value)}
        className="h-10 cursor-pointer appearance-none rounded-lg border border-line bg-surface-2 pl-3 pr-8 text-sm font-medium text-ink focus:border-brand/60 focus:outline-none"
      >
        {CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-ink-faint">▼</span>
    </label>
  );
}

const THEME_OPTIONS = {
  system: { icon: FiMonitor, label: "System theme" },
  light: { icon: FiSun, label: "Light theme" },
  dark: { icon: FiMoon, label: "Dark theme" },
};

/** Cycles System → Light → Dark. */
function ThemeToggle() {
  const { theme, setTheme } = usePreferences();
  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  const { icon: Icon, label } = THEME_OPTIONS[theme];
  return (
    <button
      type="button"
      className="btn-ghost h-10 w-10 border border-line bg-surface-2 p-0"
      onClick={() => setTheme(next)}
      aria-label={`${label}. Switch to ${THEME_OPTIONS[next].label.toLowerCase()}`}
      title={`${label} (click for ${next})`}
    >
      <Icon size={17} />
    </button>
  );
}

function GlobalBar() {
  const { currency } = usePreferences();
  const { data } = useApi(() => api.global(), [], { refreshMs: 120_000 });
  const g = data?.data;
  const items = g
    ? [
        ["Coins", g.active_cryptocurrencies?.toLocaleString()],
        ["Exchanges", g.markets?.toLocaleString()],
        [
          "Market Cap",
          <span key="mc" className="inline-flex items-center gap-1.5">
            {formatCompact(g.total_market_cap?.[currency], currency)}
            <PercentChange value={g.market_cap_change_percentage_24h_usd} />
          </span>,
        ],
        ["24h Vol", formatCompact(g.total_volume?.[currency], currency)],
        ["Dominance", `BTC ${g.market_cap_percentage?.btc?.toFixed(1)}% · ETH ${g.market_cap_percentage?.eth?.toFixed(1)}%`],
      ]
    : [];

  return (
    <div className="border-b border-line bg-surface/60 text-xs">
      <div className="mx-auto flex h-9 max-w-7xl items-center gap-6 overflow-x-auto whitespace-nowrap px-4 text-ink-muted [scrollbar-width:none] sm:px-6">
        {items.length === 0 && <span className="text-ink-faint">Loading market overview…</span>}
        {items.map(([label, value]) => (
          <span key={label}>
            {label} <span className="num font-medium text-ink">{value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <GlobalBar />
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavItem key={n.to} {...n} />
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SearchBox className="hidden w-72 sm:block" />
            <CurrencySelect />
            <ThemeToggle />
            <button
              className="btn-ghost md:hidden"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <FiX size={18} /> : <FiMenu size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="animate-fade-in border-t border-line px-4 py-3 md:hidden">
            <SearchBox className="mb-3 sm:hidden" />
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => (
                <NavItem key={n.to} {...n} />
              ))}
            </nav>
          </div>
        )}
      </header>
      <Ticker />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-line bg-surface/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Prices, charts and market data for the top thousand crypto assets. No sign-up and no ads.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/" className="text-ink-muted hover:text-ink">Markets</Link></li>
              <li><Link to="/watchlist" className="text-ink-muted hover:text-ink">Watchlist</Link></li>
              <li><Link to="/coins/bitcoin" className="text-ink-muted hover:text-ink">Bitcoin price</Link></li>
              <li><Link to="/coins/ethereum" className="text-ink-muted hover:text-ink">Ethereum price</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Data</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="https://www.coingecko.com" target="_blank" rel="noreferrer" className="text-ink-muted hover:text-ink">
                  Prices by CoinGecko
                </a>
              </li>
              <li className="text-ink-muted">Updated every 60 seconds</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto max-w-7xl px-4 py-5 text-xs leading-relaxed text-ink-faint sm:px-6">
            © {new Date().getFullYear()} CryptoHunter. Crypto prices are highly volatile. Everything on this site is for
            information only and is not investment advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
