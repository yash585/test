import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const KEY = 'arcade-theme';

const read = (): ThemeMode => {
  const current = document.documentElement.dataset.mode;
  return current === 'dark' ? 'dark' : 'light';
};

/** Light/dark mode stored on <html data-mode>. index.html applies the saved or system choice before first paint. */
export function useTheme(): [ThemeMode, () => void, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>(read);

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    try { localStorage.setItem(KEY, mode); } catch { /* storage unavailable */ }
  }, [mode]);

  const toggle = useCallback(() => setMode((m) => (m === 'dark' ? 'light' : 'dark')), []);
  return [mode, toggle, setMode];
}
