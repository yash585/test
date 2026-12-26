import type { SensorRow } from './sampleData';

export type RangeKey = '24h' | '7d' | '30d';
export const RANGES: Record<RangeKey, { labels: string[]; title: string; tab: string }> = {
  '24h': { title: 'Last 24 hours', tab: '24 hours', labels: ['00', '03', '06', '09', '12', '15', '18', '21'] },
  '7d': { title: 'Last 7 days', tab: '7 days', labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
  '30d': { title: 'Last 30 days', tab: '30 days', labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'] },
};

/** Sample history: a deterministic wave around the sensor's latest value, so it is stable for the same sensor and range. Replace with API data. */
export function history(sensor: SensorRow | undefined, range: RangeKey): number[] {
  const base = Number(sensor?.value);
  const n = RANGES[range].labels.length;
  const seed = [...`${sensor?.id ?? ''}${range}`].reduce((a, c) => a + c.charCodeAt(0), 0);
  const center = Number.isFinite(base) ? base : 50;
  return Array.from({ length: n }, (_, i) => Number((center * (1 + 0.08 * Math.sin(i * 1.3 + seed) + 0.04 * Math.cos(i * 0.7 + seed / 3))).toFixed(1)));
}

/** What the sensor page needs for one range: chart labels and values (one per bucket) and min/avg/max of the whole range. */
export interface SensorHistory { labels: string[]; values: number[]; summary: { min: number; avg: number; max: number } | null }

export function summarize(values: number[]) {
  const min = Math.min(...values); const max = Math.max(...values);
  return { min, max, avg: Number((values.reduce((a, v) => a + v, 0) / values.length).toFixed(1)) };
}
