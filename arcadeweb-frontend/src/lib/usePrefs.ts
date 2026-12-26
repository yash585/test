import { useCallback, useState } from 'react';

export interface Prefs { critical: boolean; warning: boolean; offline: boolean; weekly: boolean; email: boolean; sms: boolean; timezone: string }

export const DEFAULT_PREFS: Prefs = { critical: true, warning: true, offline: true, weekly: false, email: true, sms: false, timezone: 'Asia/Kolkata' };
const KEY = 'arcade-prefs';

const read = (): Prefs => {
  try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULT_PREFS; }
};

/** Notification and workspace preferences, kept in this browser until the backend defines where they live. */
export function usePrefs(): [Prefs, (patch: Partial<Prefs>) => void] {
  const [prefs, setPrefs] = useState<Prefs>(read);
  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  }, []);
  return [prefs, update];
}
