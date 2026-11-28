import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "campushub:draft:";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked (private windows); drafts are a convenience
  }
}

/**
 * Keeps a form's text fields in this browser while the student types, and
 * offers them back on the next visit. Photos are not stored: they are too big.
 * Pass key = null to switch drafts off (e.g. while editing an existing item).
 */
export function useDraft<T>(key: string | null, value: T, restore: (draft: T) => void, isEmpty: (value: T) => boolean) {
  const [restored, setRestored] = useState(false);
  const loaded = useRef(false);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;

  // Restore once, on the first render that has a key
  useEffect(() => {
    if (!key || loaded.current) return;
    loaded.current = true;
    const draft = read<T>(key);
    if (draft && !isEmpty(draft)) {
      restoreRef.current(draft);
      setRestored(true);
    }
    // isEmpty is a pure helper; only the key matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Save shortly after typing stops
  useEffect(() => {
    if (!key || !loaded.current) return;
    const timer = setTimeout(() => write(key, isEmpty(value) ? null : value), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, value]);

  /** Forget the saved draft (after publishing, or when the student discards it) */
  const clear = useCallback(() => {
    if (key) write(key, null);
    setRestored(false);
  }, [key]);

  return { restored, clear };
}
