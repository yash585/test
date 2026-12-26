import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { AreaChart, Button, EmptyState, KpiCard, Table, Tabs, type TableColumn } from '@ds/index';
import { Crumbs, DetailList, NotFound } from '../components/DetailParts';
import { PageHeader } from '../components/PageHeader';
import { sensorType } from '../lib/equipment';
import { RANGES, history, summarize, type RangeKey, type SensorHistory } from '../lib/sensorHistory';
import { usePageTitle } from '../lib/usePageTitle';
import type { PlcRow, SensorRow, SiteRow } from '../lib/sampleData';
import { paths, plcPath, sitePath } from '../routes';

/** How often an open sensor page asks for its history again. Readings arrive every few seconds; a chart bucket spans hours. */
const HISTORY_REFRESH_MS = 30_000;

/** `loadHistory` gives real readings for a range (live data). When absent the sample wave is shown. */
export function SensorDetailPage({ sites, plcs, sensors, loadHistory }: { sites: SiteRow[]; plcs: PlcRow[]; sensors: SensorRow[]; loadHistory?: (sensorId: string, range: RangeKey) => Promise<SensorHistory> }) {
  const { siteId, plcId, sensorId } = useParams();
  const [range, setRange] = useState<RangeKey>('24h');
  const sensor = sensors.find((s) => s.id === sensorId && s.plcId === plcId && s.siteId === siteId);
  const plc = plcs.find((p) => p.id === plcId && p.siteId === siteId);
  const site = sites.find((s) => s.id === siteId);
  const hasData = !!sensor && sensor.value !== '—';
  const sampleValues = useMemo(() => (hasData && !loadHistory ? history(sensor, range) : []), [hasData, loadHistory, sensor, range]);
  // live history: the answer is kept with the sensor and range it belongs to, so a slow answer never shows under another range
  const wanted = `${sensor?.id}:${range}`;
  const [fetched, setFetched] = useState<{ key: string; history: SensorHistory } | null>(null);
  const [historyError, setHistoryError] = useState('');
  useEffect(() => {
    if (!loadHistory || !sensor || !hasData) return;
    let active = true;
    const load = () => loadHistory(sensor.id, range).then(
      (h) => { if (active) { setFetched({ key: `${sensor.id}:${range}`, history: h }); setHistoryError(''); } },
      (e: unknown) => { if (active) setHistoryError(e instanceof Error ? e.message : 'We could not load the readings.'); },
    );
    void load();
    const timer = window.setInterval(() => void load(), HISTORY_REFRESH_MS);
    return () => { active = false; window.clearInterval(timer); };
  }, [loadHistory, sensor?.id, hasData, range]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = loadHistory && fetched?.key === wanted ? fetched.history : null;
  usePageTitle(sensor?.name ?? 'Sensor not found');
  if (!sensor || !plc || !site) {
    const back = plc && site ? { to: plcPath(site.id, plc.id), label: `Back to ${plc.name}` } : { to: paths.sites, label: 'Back to sites' };
    return <NotFound what="Sensor" backTo={back.to} backLabel={back.label} />;
  }

  const unit = sensor.unit;
  const labels = loadHistory ? (live?.labels ?? []) : RANGES[range].labels;
  const values = loadHistory ? (live?.values ?? []) : sampleValues;
  const stats = loadHistory ? live?.summary ?? null : hasData ? summarize(values) : null;
  const rows = labels.map((label, i) => ({ label: `${label}`, value: values[i], n: i })).reverse();
  const columns: TableColumn<{ label: string; value: number; n: number }>[] = [
    { key: 'period', header: RANGES[range].title, width: '50%', cell: (r) => ({ type: 'text', text: r.label }) },
    { key: 'value', header: unit ? `Value (${unit})` : 'Value', width: '50%', cell: (r) => <span className="reading-value"><strong>{r.value}</strong>{unit && <small>{unit}</small>}</span> },
  ];
  const icon = sensorType(sensor.type)?.icon ?? 'radio';

  return <>
    <Crumbs items={[{ label: 'Sites', to: paths.sites }, { label: site.name, to: sitePath(site.id) }, { label: plc.name, to: plcPath(site.id, plc.id) }, { label: sensor.name }]} />
    <PageHeader title={sensor.name} subtitle={`${sensor.typeLabel} · ${plc.name} · ${site.name}`} />

    <section className="metric-grid" aria-label="Sensor summary">
      <KpiCard className="metric-card metric-card--sensors" label="Latest value" value={hasData ? `${sensor.value} ${unit}`.trim() : '—'} icon={icon} decoration="accent" />
      <KpiCard className="metric-card metric-card--sites" label={`Minimum · ${RANGES[range].tab}`} value={stats ? `${stats.min} ${unit}`.trim() : '—'} icon="arrow-down" decoration="accent" />
      <KpiCard className="metric-card metric-card--equipment" label={`Average · ${RANGES[range].tab}`} value={stats ? `${stats.avg} ${unit}`.trim() : '—'} icon="activity" decoration="accent" />
      <KpiCard className="metric-card metric-card--alert" label={`Maximum · ${RANGES[range].tab}`} value={stats ? `${stats.max} ${unit}`.trim() : '—'} icon="arrow-up" decoration="accent" />
    </section>

    <section className="panel page-panel">
      <div className="panel-heading">
        <div><h2>Sensor history</h2><p>{hasData ? `${sensor.name} · ${RANGES[range].title.toLowerCase()}` : 'No readings yet'}</p></div>
        {hasData && <Tabs variant="segmented" value={range} onChange={(v) => setRange(v as RangeKey)} aria-label="Range" items={(Object.keys(RANGES) as RangeKey[]).map((k) => ({ value: k, label: RANGES[k].tab }))} />}
      </div>
      {hasData && values.length > 0
        ? <div className="report-chart" role="img" aria-label={`${sensor.name} over ${RANGES[range].title.toLowerCase()}`}><AreaChart labels={labels} values={values} /></div>
        : hasData && historyError
          ? <EmptyState size="card" scenario="no-results" title="We could not load the readings" description={historyError} />
          : hasData && live
            ? <EmptyState size="card" scenario="no-results" title="No readings in this period" description="Pick a longer range, or wait for the next reading." />
            : hasData
              ? <div className="route-splash" role="status" aria-live="polite">Loading readings…</div>
              : <EmptyState size="card" scenario="no-results" title="Waiting for data" description="Readings appear here once the connected PLC sends its first value." />}
    </section>

    {hasData && values.length > 0 && <section className="panel page-panel">
      <div className="panel-heading"><div><h2>Readings</h2><p>Values for the selected range, newest first.</p></div></div>
      <div className="page-table"><Table className="page-data-table" columns={columns} rows={rows} rowKey={(r) => String(r.n)} /></div>
    </section>}

    <section className="panel page-panel">
      <div className="panel-heading"><div><h2>Sensor details</h2><p>How this sensor is read.</p></div></div>
      <DetailList items={[
        { label: 'Type', value: sensor.typeLabel },
        { label: 'Unit', value: unit || '—' },
        { label: 'Memory address', value: sensor.address },
        { label: 'PLC', value: <Link className="detail-link" to={plcPath(site.id, plc.id)}>{plc.name}</Link> },
        { label: 'Site', value: <Link className="detail-link" to={sitePath(site.id)}>{site.name}</Link> },
      ]} />
    </section>
  </>;
}
