import { useEffect, useState } from 'react';

/**
 * The current time as React state, refreshed every `intervalMs` (default: one minute).
 * Reading the clock once per tick (instead of calling `new Date()` during render) keeps
 * rendering pure, and the greeting / suggested azkar update by themselves while the app is open.
 */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
