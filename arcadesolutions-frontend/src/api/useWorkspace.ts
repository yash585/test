import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RangeKey, SensorHistory } from '../lib/sensorHistory';
import { ApiError } from './http';
import { fetchHistory, fetchPlants, mapPlants, type ApiPlant, type WorkspaceData } from './plantApi';

/** Seconds between refreshes while the tab is visible. The backend has no browser push channel yet, so the page polls (docs/API.md). */
export const POLL_MS = 5_000;
const MAX_BACKOFF_MS = 60_000;
/** Statuses and "Updated 8 sec ago" texts age between polls; this re-renders them. */
const TICK_MS = 10_000;

export interface Workspace {
  /** `loading` until the first answer (or the first failure). */
  status: 'loading' | 'ready';
  /** The last refresh's problem, or `''` when it worked. The data shown is the last good answer. */
  error: string;
  data: WorkspaceData;
  loadHistory: (sensorId: string, range: RangeKey) => Promise<SensorHistory>;
}

const EMPTY: WorkspaceData = { sites: [], plcs: [], sensors: [], alerts: [] };

/** The signed-in workspace's sites, PLCs, sensors and alerts from the backend, refreshed while the tab is visible. */
export function useWorkspace(): Workspace {
  const [plants, setPlants] = useState<ApiPlant[] | null>(null);
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const refresh = useRef<() => void>(() => undefined);

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    let failures = 0;

    const schedule = () => {
      if (stopped) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(run, Math.min(POLL_MS * 2 ** failures, MAX_BACKOFF_MS));
    };
    async function run() {
      if (stopped) return;
      if (document.visibilityState === 'hidden') { schedule(); return; }            // nobody is looking: do not ask
      try {
        const next = await fetchPlants();
        if (stopped) return;
        failures = 0;
        setPlants(next); setError(''); setNow(Date.now());
      } catch (e) {
        if (stopped) return;
        failures += 1; setFailed(true);
        // a 401 means the session ended: the auth provider signs the user out, so this is not shown as a data problem
        if (!(e instanceof ApiError && e.status === 401)) setError(e instanceof Error ? e.message : 'We could not load your data.');
      }
      schedule();
    }
    refresh.current = () => { window.clearTimeout(timer); void run(); };
    void run();

    const onVisible = () => { if (document.visibilityState === 'visible') refresh.current(); };
    document.addEventListener('visibilitychange', onVisible);
    const tick = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => { stopped = true; window.clearTimeout(timer); window.clearInterval(tick); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  const data = useMemo(() => (plants ? mapPlants(plants, now) : EMPTY), [plants, now]);
  const loadHistory = useCallback((sensorId: string, range: RangeKey) => fetchHistory(sensorId, range), []);
  return useMemo(() => ({ status: plants || failed ? 'ready' : 'loading', error, data, loadHistory }), [plants, failed, error, data, loadHistory]);
}
