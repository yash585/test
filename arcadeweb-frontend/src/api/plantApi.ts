import { sensorType } from '../lib/equipment';
import type { AlertItem, PlcRow, SensorRow, SiteRow, Status } from '../lib/sampleData';
import type { RangeKey, SensorHistory } from '../lib/sensorHistory';
import { apiJson } from './http';

/**
 * Sites, PLCs, sensors and their readings from the backend (GET /v1/plants, GET /v1/sensors/{id}/history), mapped to the row
 * shapes the pages already use. The backend calls a site a "plant"; everything here is read-only: the plant comes from the
 * ArcadeOT desktop app, which sends it to the backend (PUT /v1/plant).
 */

export interface ApiSensor { id: string; sensor_name: string; sensor_type: string; memory_address: string; unit: string | null; is_active: boolean; value: number | null; timestamp: string | null }
export interface ApiPlc { id: string; plc_name: string; status: string | null; last_reading: string | null; online: boolean; sensors: ApiSensor[] }
export interface ApiPlant { id: string; plant_name: string; plant_address: string | null; plant_city: string | null; plant_pincode: string | null; plant_contact_number: string | null; plcs: ApiPlc[] }

export interface WorkspaceData { sites: SiteRow[]; plcs: PlcRow[]; sensors: SensorRow[]; alerts: AlertItem[] }

/** A reading newer than this is "online", newer than DELAYED_AFTER_S is "delayed", older is "offline". Matches the desktop app's 60 s / 5 min. */
export const ONLINE_WITHIN_S = 60;
export const DELAYED_WITHIN_S = 300;

/** The collector reads every PLC over Modbus TCP; the backend stores no PLC model. */
const PLC_TYPE = 'Modbus TCP';

const seconds = (iso: string, now: number) => Math.max(0, (now - Date.parse(iso)) / 1000);

export function statusFor(lastReading: string | null, plcStatus: string | null, now: number): Status {
  if (plcStatus === 'no-response') return 'offline';          // the desktop app says the PLC does not answer
  if (!lastReading) return 'pending';
  const age = seconds(lastReading, now);
  return age <= ONLINE_WITHIN_S ? 'online' : age <= DELAYED_WITHIN_S ? 'delayed' : 'offline';
}

/** "8 sec ago", "5 min ago", "3 hours ago", "2 days ago". */
export function ago(iso: string, now: number): string {
  const s = Math.round(seconds(iso, now));
  if (s < 5) return 'just now';
  if (s < 60) return `${s} sec ago`;
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) { const h = Math.floor(s / 3600); return `${h} ${h === 1 ? 'hour' : 'hours'} ago`; }
  const d = Math.floor(s / 86400);
  return `${d} ${d === 1 ? 'day' : 'days'} ago`;
}

const updated = (iso: string | null, now: number) => (!iso ? 'Waiting for data' : seconds(iso, now) < 5 ? 'Updated now' : `Updated ${ago(iso, now)}`);

/** A site is as healthy as its PLCs: all offline -> offline; any offline or delayed -> delayed; none reporting yet -> waiting. */
function siteStatus(statuses: Status[]): Status {
  if (!statuses.length || statuses.every((s) => s === 'pending')) return 'pending';
  if (statuses.every((s) => s === 'offline')) return 'offline';
  return statuses.some((s) => s === 'offline' || s === 'delayed') ? 'delayed' : 'online';
}

const newest = (values: (string | null)[]) => values.reduce<string | null>((a, b) => (b && (!a || Date.parse(b) > Date.parse(a)) ? b : a), null);
const colorFor = (s: Status) => (s === 'online' ? 'green' : s === 'pending' ? 'blue' : 'amber') as SiteRow['color'];
const shown = (value: number | null) => (value === null ? '—' : String(Math.round(value * 100) / 100));

export function mapPlants(plants: ApiPlant[], now = Date.now()): WorkspaceData {
  const sites: SiteRow[] = []; const plcs: PlcRow[] = []; const sensors: SensorRow[] = []; const alerts: AlertItem[] = [];
  for (const plant of plants) {
    const plcStatuses: Status[] = [];
    for (const plc of plant.plcs) {
      const status = statusFor(plc.last_reading, plc.status, now);
      plcStatuses.push(status);
      plcs.push({ id: plc.id, siteId: plant.id, name: plc.plc_name, site: plant.plant_name, type: PLC_TYPE, sensors: plc.sensors.length, status, last: updated(plc.last_reading, now) });
      for (const s of plc.sensors) {
        const known = sensorType(s.sensor_type);
        sensors.push({
          id: s.id, plcId: plc.id, siteId: plant.id, name: s.sensor_name, plc: plc.plc_name, site: plant.plant_name, type: s.sensor_type,
          typeLabel: known?.label ?? (s.sensor_type || 'Sensor'), unit: s.unit ?? known?.unit ?? '', address: s.memory_address, value: shown(s.value),
          status: statusFor(s.timestamp, plc.status, now),
        });
      }
      if (status === 'offline' || status === 'delayed') {
        alerts.push({
          id: `${status}-${plc.id}`, severity: status === 'offline' ? 'critical' : 'warning',
          title: status === 'offline' ? 'PLC not responding' : 'PLC reporting late',
          source: `${plant.plant_name} · ${plc.plc_name}`, time: plc.last_reading ? `last data ${ago(plc.last_reading, now)}` : 'no data yet',
        });
      }
    }
    const status = siteStatus(plcStatuses);
    sites.push({
      id: plant.id, name: plant.plant_name, city: plant.plant_city || plant.plant_address || '', phone: plant.plant_contact_number || '—',
      plcs: plant.plcs.length, sensors: plant.plcs.reduce((n, p) => n + p.sensors.length, 0), color: colorFor(status),
      last: updated(newest(plant.plcs.map((p) => p.last_reading)), now), status,
    });
  }
  // offline first, then delayed, so the newest problems lead the list
  alerts.sort((a, b) => Number(b.severity === 'critical') - Number(a.severity === 'critical'));
  return { sites, plcs, sensors, alerts };
}

export const fetchPlants = async () => (await apiJson<{ plants: ApiPlant[] }>('/v1/plants')).plants;

// ---- history ------------------------------------------------------------------------------------------------------------

interface ApiHistory { points: { start: string; avg: number; min: number; max: number; count: number }[]; summary: { min: number; avg: number; max: number; count: number } | null }

const two = (n: number) => Number(n.toFixed(2));

/** Chart labels for a bucket that starts at `iso`: the hour for a day, the weekday for a week, the date for a month (local time). */
export function bucketLabel(range: RangeKey, iso: string): string {
  const d = new Date(iso);
  if (range === '24h') return String(d.getHours()).padStart(2, '0');
  if (range === '7d') return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export async function fetchHistory(sensorId: string, range: RangeKey): Promise<SensorHistory> {
  const data = await apiJson<ApiHistory>(`/v1/sensors/${encodeURIComponent(sensorId)}/history?range=${range}`);
  return {
    labels: data.points.map((p) => bucketLabel(range, p.start)),
    values: data.points.map((p) => two(p.avg)),
    summary: data.summary ? { min: two(data.summary.min), avg: two(data.summary.avg), max: two(data.summary.max) } : null,
  };
}

