import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDebounce } from "use-debounce";
import { FiSearch, FiX } from "react-icons/fi";
import { api } from "../api/coingecko";
import { useApi } from "../hooks/useApi";

/** Debounced coin search with a keyboard-navigable results list. Press "/" to focus. */
export default function SearchBox({ className = "" }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [debounced] = useDebounce(query.trim(), 350);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const listId = useId();

  const { data, loading, error } = useApi(() => api.search(debounced), [debounced], {
    enabled: debounced.length >= 2,
  });
  const results = (data?.coins || []).slice(0, 8);

  useEffect(() => setActive(0), [debounced]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onClick = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const go = (coin) => {
    if (!coin) return;
    navigate(`/coins/${coin.id}`);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const showPanel = open && query.trim().length >= 2;
  const pending = loading || query.trim() !== debounced;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showPanel && results[active] ? `${listId}-${active}` : undefined}
        aria-label="Search coins"
        placeholder="Search coins…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="h-10 w-full rounded-lg border border-line bg-surface-2 pl-9 pr-9 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-brand/60 focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-faint hover:text-ink"
        >
          <FiX />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[10px] text-ink-faint sm:block">
          /
        </kbd>
      )}

      {showPanel && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 animate-fade-in overflow-hidden rounded-xl border border-line bg-surface-2 shadow-2xl">
          {pending && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-ink-muted">Searching…</p>
          ) : error ? (
            <p className="px-4 py-3 text-sm text-ink-muted">{error.message}</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-ink-muted">No coins match “{query.trim()}”.</p>
          ) : (
            <ul id={listId} role="listbox" className="max-h-80 overflow-y-auto py-1">
              {results.map((c, i) => (
                <li
                  key={c.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    go(c);
                  }}
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2 text-sm ${
                    i === active ? "bg-surface-3" : ""
                  }`}
                >
                  <img src={c.thumb} alt="" className="h-5 w-5 rounded-full" loading="lazy" />
                  <span className="truncate font-medium text-ink">{c.name}</span>
                  <span className="uppercase text-ink-faint">{c.symbol}</span>
                  {c.market_cap_rank && (
                    <span className="ml-auto text-xs text-ink-faint">#{c.market_cap_rank}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
