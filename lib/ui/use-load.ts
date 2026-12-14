"use client";

import { useCallback, useEffect, useState } from "react";

type LoadState<T> = { key: string; data: T | null; error: string | null };

/**
 * Loads data for a screen. State is only set from promise callbacks, so pages
 * using it don't trip react-hooks/set-state-in-effect. `loading` is true while
 * the deps' first load is pending; `reload()` refreshes without a skeleton.
 */
export function useLoad<T>(
  loader: () => Promise<T>,
  deps: unknown[],
): { data: T | null; error: string | null; loading: boolean; reload: () => void } {
  const key = JSON.stringify(deps);
  const [state, setState] = useState<LoadState<T>>({ key: "", data: null, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loader().then(
      (data) => {
        if (!cancelled) setState({ key, data, error: null });
      },
      (err: unknown) => {
        if (!cancelled) {
          setState((prev) => ({
            key,
            data: prev.key === key ? prev.data : null,
            error: err instanceof Error ? err.message : "Something went wrong.",
          }));
        }
      },
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const current = state.key === key;

  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: !current,
    reload,
  };
}
