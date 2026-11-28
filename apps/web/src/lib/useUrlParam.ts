import { useCallback } from "react";
import { useSearchParams } from "react-router";

/**
 * A string filter kept in the URL's query string, so it survives Back
 * navigation and can be shared as a link. Empty values are left out of the URL.
 * Updates replace the history entry, so typing doesn't flood the Back button.
 */
export function useUrlParam(key: string): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams();
  const value = params.get(key) ?? "";
  const setValue = useCallback(
    (next: string) => {
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          if (next) updated.set(key, next);
          else updated.delete(key);
          return updated;
        },
        { replace: true },
      );
    },
    [key, setParams],
  );
  return [value, setValue];
}

/** Removes several filters from the URL in one update */
export function useClearUrlParams() {
  const [, setParams] = useSearchParams();
  return useCallback(
    (keys: string[]) => {
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          for (const key of keys) updated.delete(key);
          return updated;
        },
        { replace: true },
      );
    },
    [setParams],
  );
}
