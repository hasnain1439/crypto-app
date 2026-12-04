import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CURRENCIES } from "../lib/format";
import { chartColors, THEMES, themeColor } from "../lib/theme";
const darkQuery = () => window.matchMedia?.("(prefers-color-scheme: dark)");

/** Follows the operating system's light/dark setting, live. */
function useSystemTheme() {
  const [dark, setDark] = useState(() => darkQuery()?.matches ?? true);
  useEffect(() => {
    const mq = darkQuery();
    if (!mq) return;
    const onChange = (e) => setDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return dark ? "dark" : "light";
}

const PreferencesContext = createContext(null);

function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or unavailable: keep in memory only */
    }
  }, [key, value]);
  return [value, setValue];
}

export function PreferencesProvider({ children }) {
  const [currency, setCurrencyRaw] = usePersistentState("ch.currency", "usd");
  const [watchlist, setWatchlist] = usePersistentState("ch.watchlist", []);
  // "system" follows the OS; the same key is read by the inline script in index.html before React loads.
  const [themeRaw, setThemeRaw] = usePersistentState("ch.theme", "system");
  const theme = THEMES.includes(themeRaw) ? themeRaw : "system";
  const systemTheme = useSystemTheme();
  const resolvedTheme = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor[resolvedTheme]);
  }, [resolvedTheme]);

  const setTheme = useCallback((t) => THEMES.includes(t) && setThemeRaw(t), [setThemeRaw]);

  const setCurrency = useCallback(
    (code) => CURRENCIES.some((c) => c.code === code) && setCurrencyRaw(code),
    [setCurrencyRaw],
  );

  const toggleWatch = useCallback(
    (id) => setWatchlist((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])),
    [setWatchlist],
  );

  const value = useMemo(
    () => ({
      currency: CURRENCIES.some((c) => c.code === currency) ? currency : "usd",
      setCurrency,
      watchlist,
      isWatched: (id) => watchlist.includes(id),
      toggleWatch,
      theme,
      resolvedTheme,
      setTheme,
    }),
    [currency, setCurrency, watchlist, toggleWatch, theme, resolvedTheme, setTheme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside <PreferencesProvider>");
  return ctx;
}

/** Chart colors for the theme currently shown. */
// eslint-disable-next-line react-refresh/only-export-components
export function useChartColors() {
  return chartColors[usePreferences().resolvedTheme];
}
