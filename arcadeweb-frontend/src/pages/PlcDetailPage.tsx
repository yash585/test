import { Link, useParams } from 'react-router';
import { Table, type TableColumn } from '@ds/index';
import { Crumbs, DetailList, EntityLink, NotFound, RelatedAlerts } from '../components/DetailParts';
import { PageHeader } from '../components/PageHeader';
import { usePageTitle } from '../lib/usePageTitle';
import { type AlertItem, type PlcRow, type SensorRow, type SiteRow } from '../lib/sampleData';
import { paths, sensorPath, sitePath } from '../routes';

export function PlcDetailPage({ sites, plcs, sensors, alerts }: { sites: SiteRow[]; plcs: PlcRow[]; sensors: SensorRow[]; alerts: AlertItem[] }) {
  const { siteId, plcId } = useParams();
  const plc = plcs.find((p) => p.id === plcId && p.siteId === siteId);
  const site = sites.find((s) => s.id === siteId);
  usePageTitle(plc?.name ?? 'PLC not found');
  if (!plc || !site) return <NotFound what="PLC" backTo={site ? sitePath(site.id) : paths.sites} backLabel={site ? `Back to ${site.name}` : 'Back to sites'} />;

  const plcSensors = sensors.filter((s) => s.plcId === plc.id);
  const plcAlerts = alerts.filter((a) => a.source.includes(plc.name));
  const columns: TableColumn<SensorRow>[] = [
    { key: 'sensor', header: 'Sensor', width: '40%', cell: (s) => <EntityLink to={sensorPath(site.id, plc.id, s.id)} title={s.name} sub={s.typeLabel} label={`Open ${s.name}`} /> },
    { key: 'address', header: 'Address', width: '24%', cell: (s) => ({ type: 'text', text: s.address }) },
    { key: 'value', header: 'Latest value', width: '36%', cell: (s) => <span className="reading-value"><strong>{s.value}</strong>{s.value !== '—' && <small>{s.unit}</small>}</span> },
  ];

  return <>
    <Crumbs items={[{ label: 'Sites', to: paths.sites }, { label: site.name, to: sitePath(site.id) }, { label: plc.name }]} />
    <PageHeader title={plc.name} subtitle={`${plc.type} · ${site.name}`} />
    <section className="panel page-panel">
      <div className="panel-heading"><div><h2>PLC details</h2><p>Controller information.</p></div></div>
      <DetailList items={[
        { label: 'Last update', value: plc.last },
        { label: 'Type', value: plc.type },
        { label: 'Site', value: <Link className="detail-link" to={sitePath(site.id)}>{site.name}</Link> },
        { label: 'Sensors', value: plc.sensors },
        { label: 'Alerts', value: plcAlerts.length },
      ]} />
    </section>
    <section className="panel page-panel">
      <div className="panel-heading"><div><h2>Sensors</h2><p>Select a sensor to see its readings and history.</p></div></div>
      <div className="page-table"><Table className="page-data-table" columns={columns} rows={plcSensors} rowKey={(s) => s.id} /></div>
    </section>
    <RelatedAlerts alerts={plcAlerts} to={paths.alerts} />
  </>;
}
