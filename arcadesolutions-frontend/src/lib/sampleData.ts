/**
 * Frontend-only sample data for the dashboard and its pages. Nothing here comes from the backend (contracts unresolved, see docs/API.md).
 * Counts are consistent: each site's PLC and sensor totals equal the generated PLC and sensor rows.
 */
import { SENSOR_TYPES, sensorType, type Plc } from './equipment';
import type { Site } from './registration';
import type { SiteCredentials } from './siteCredentials';

export type Status = 'online' | 'delayed' | 'offline' | 'pending';
export type Tone = 'blue' | 'green' | 'amber';

export interface SiteRow { id: string; /** Windows-app sign-in for the site. Absent when the backend does not manage site credentials. */ credentials?: SiteCredentials; name: string; city: string; phone: string; plcs: number; sensors: number; color: Tone; last: string; status: Status; isNew?: boolean }
export interface PlcRow { id: string; siteId: string; name: string; site: string; type: string; sensors: number; status: Status; last: string; isNew?: boolean }
export interface SensorRow { id: string; plcId: string; siteId: string; name: string; plc: string; site: string; type: string; typeLabel: string; unit: string; address: string; value: string; status: Status; isNew?: boolean }

export type AlertSeverity = 'critical' | 'warning' | 'info';
export interface AlertItem { id: string; severity: AlertSeverity; title: string; source: string; time: string }


/** URL-safe id from a name: lowercase letters, numbers and single hyphens. */
const idSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'site';

const siteSeeds: Omit<SiteRow, 'id'>[] = [
  { credentials: { siteId: 'elecdesign-nashik-plant-k7m4', password: 'Wd7k-Qm4p-Zx9a' }, name: 'Nashik Plant', city: 'Nashik, Maharashtra', phone: '+91 98765 00001', plcs: 6, sensors: 42, color: 'blue', last: 'Updated now', status: 'online' },
  { credentials: { siteId: 'elecdesign-pune-works-q3x8', password: 'Hs3t-Vn8c-Rb6y' }, name: 'Pune Works', city: 'Pune, Maharashtra', phone: '+91 98765 00002', plcs: 5, sensors: 36, color: 'green', last: 'Updated 8 sec ago', status: 'online' },
  { credentials: { siteId: 'elecdesign-aurangabad-unit-h5t2', password: 'Jm5x-Tc2d-Ke7w' }, name: 'Aurangabad Unit', city: 'Chhatrapati Sambhajinagar', phone: '+91 98765 00003', plcs: 4, sensors: 28, color: 'green', last: 'Updated 12 sec ago', status: 'online' },
  { credentials: { siteId: 'elecdesign-kolhapur-facility-w9n6', password: 'Fp9g-Zb4n-Ua3s' }, name: 'Kolhapur Facility', city: 'Kolhapur, Maharashtra', phone: '+91 98765 00004', plcs: 3, sensors: 20, color: 'amber', last: '1 sensor delayed', status: 'delayed' },
];
const baseSites: SiteRow[] = siteSeeds.map((site) => ({ ...site, id: idSlug(site.name) }));

/** Small deterministic generator so the sample rows are the same on every load. */
function rng(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const RANGE: Record<string, [number, number]> = {
  temperature: [20, 90], pressure: [1, 8], flow: [40, 200], level: [30, 95], humidity: [30, 70], gas: [90, 99], vibration: [0.5, 6], voltage: [215, 245], current: [5, 40], power: [5, 120],
};
const PLC_MODELS = ['Siemens S7', 'Allen-Bradley', 'Mitsubishi', 'Schneider', 'Delta'];

function buildEquipment() {
  const next = rng(7);
  const plcs: PlcRow[] = []; const sensors: SensorRow[] = [];
  baseSites.forEach((site, s) => {
    const short = site.name.split(' ')[0];
    for (let i = 0; i < site.plcs; i++) {
      const count = Math.floor(site.sensors / site.plcs) + (i < site.sensors % site.plcs ? 1 : 0);
      const delayed = site.status === 'delayed' && i === site.plcs - 1;
      const plcName = `${short} PLC ${String(i + 1).padStart(2, '0')}`;
      const id = `plc-${s}-${i}`;
      plcs.push({ id, siteId: site.id, name: plcName, site: site.name, type: PLC_MODELS[(i + s) % PLC_MODELS.length], sensors: count, status: delayed ? 'delayed' : 'online', last: delayed ? '1 sensor delayed' : 'Updated now' });
      for (let j = 0; j < count; j++) {
        const t = SENSOR_TYPES[(j + i * 3 + s) % SENSOR_TYPES.length];
        const [lo, hi] = RANGE[t.value];
        sensors.push({
          id: `${id}-s${j}`, plcId: id, siteId: site.id, name: `${t.label} ${j + 1}`, plc: plcName, site: site.name, type: t.value, typeLabel: t.label, unit: t.unit, address: String(40001 + j * 2),
          value: (lo + next() * (hi - lo)).toFixed(1), status: delayed && j === count - 1 ? 'delayed' : 'online',
        });
      }
    }
  });
  return { plcs, sensors };
}

const built = buildEquipment();
export const sampleSites = baseSites;
export const samplePlcs = built.plcs;
export const sampleSensors = built.sensors;

export const sampleAlerts: AlertItem[] = [
  { id: 'a1', severity: 'warning', title: 'Outlet pressure drifting', source: 'Pune Works · Pune PLC 02', time: '2 min ago' },
  { id: 'a2', severity: 'warning', title: 'Sensor reporting late', source: 'Kolhapur Facility · Kolhapur PLC 03', time: '14 min ago' },
  { id: 'a3', severity: 'info', title: 'Firmware update available', source: '3 PLCs', time: '1 hour ago' },
  { id: 'a4', severity: 'warning', title: 'High reactor temperature', source: 'Nashik Plant · Nashik PLC 01', time: '5 hours ago' },
];

/** Merges what the user created in the setup flow into the sample lists. */
export function mergeCreated(createdSites: Site[], createdPlcs: Plc[]) {
  const sites: SiteRow[] = [...sampleSites];
  const plcs: PlcRow[] = [...samplePlcs];
  const sensors: SensorRow[] = [...sampleSensors];
  const taken = new Set(sites.map((x) => x.id));
  for (const s of createdSites) {
    const own = createdPlcs.filter((p) => p.site === s.name);
    let id = idSlug(s.name); for (let n = 2; taken.has(id); n += 1) id = `${idSlug(s.name)}-${n}`;
    taken.add(id);
    sites.push({ id, credentials: s.credentials ?? { siteId: '—', password: '—' }, name: s.name, city: s.location, phone: s.phone, plcs: own.length, sensors: own.reduce((n, p) => n + p.sensors.length, 0), color: 'blue', last: 'Waiting for data', status: 'pending', isNew: true });
  }
  const siteId = (name: string) => sites.find((x) => x.name === name)?.id ?? '';
  for (const p of createdPlcs) {
    plcs.push({ id: p.id, siteId: siteId(p.site), name: p.name, site: p.site, type: p.type, sensors: p.sensors.length, status: 'pending', last: 'Waiting for data', isNew: true });
    for (const s of p.sensors) {
      const t = sensorType(s.type);
      sensors.push({ id: s.id, plcId: p.id, siteId: siteId(p.site), name: s.name, plc: p.name, site: p.site, type: s.type, typeLabel: t?.label ?? s.type, unit: t?.unit ?? '', address: s.address, value: '—', status: 'pending', isNew: true });
    }
  }
  // PLCs added to sample sites bump those sites' counts
  for (const p of createdPlcs) {
    const site = sites.find((x) => x.name === p.site && !x.isNew);
    if (site) { const i = sites.indexOf(site); sites[i] = { ...site, plcs: site.plcs + 1, sensors: site.sensors + p.sensors.length }; }
  }
  return { sites, plcs, sensors };
}

export const STATUS_LABEL: Record<Status, string> = { online: 'Online', delayed: 'Delayed', offline: 'Offline', pending: 'Waiting for data' };
export const STATUS_COLOR: Record<Status, 'success' | 'warning' | 'error' | 'neutral'> = { online: 'success', delayed: 'warning', offline: 'error', pending: 'neutral' };
