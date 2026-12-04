import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Runs `fetcher` whenever `deps` change, and optionally every `refreshMs`.
 * - Background refreshes keep the current data on screen instead of flashing a loader.
 * - Responses that arrive after a newer request started are ignored.
 * - Pass `enabled: false` to skip fetching.
 */
export function useApi(fetcher, deps, { refreshMs, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled, updatedAt: null });
  const fetcherRef = useRef(fetcher);
  const requestId = useRef(0);

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const run = useCallback(async (background = false) => {
    const id = ++requestId.current;
    if (!background) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetcherRef.current();
      if (id === requestId.current) setState({ data, error: null, loading: false, updatedAt: Date.now() });
    } catch (error) {
      if (id !== requestId.current) return;
      // A failed background refresh keeps showing the last good data.
      setState((s) => (background && s.data ? s : { data: null, error, loading: false, updatedAt: null }));
    }
  }, []);

  useEffect(() => {
    const ids = requestId; // stable ref object; bumping it invalidates in-flight responses
    if (!enabled) {
      ids.current++;
      setState({ data: null, error: null, loading: false, updatedAt: null });
      return;
    }
    run(false);
    const timer = refreshMs
      ? setInterval(() => document.visibilityState === "visible" && run(true), refreshMs)
      : null;
    return () => {
      ids.current++;
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, refreshMs, run]);

  // When rate limited, try again on our own after the suggested delay.
  const { error } = state;
  useEffect(() => {
    if (!error?.rateLimited) return;
    const t = setTimeout(() => run(state.data != null), (error.retryAfter || 20) * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, run]);

  return { ...state, retry: () => run(false) };
}
