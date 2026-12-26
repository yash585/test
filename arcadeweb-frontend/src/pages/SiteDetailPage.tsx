import { useCallback, useState } from 'react';
import { useParams } from 'react-router';
import { Button, EmptyState, Table, type TableColumn } from '@ds/index';
import { Crumbs, DetailList, EntityLink, NotFound, RelatedAlerts, StatusBadge } from '../components/DetailParts';
import { PageHeader } from '../components/PageHeader';
import { SiteCredentialsDialog } from '../components/CredentialFields';
import { PasswordConfirmDialog } from '../components/ConfigDialogs';
import { usePageTitle } from '../lib/usePageTitle';
import { type AlertItem, type PlcRow, type SiteRow } from '../lib/sampleData';
import { paths, plcPath } from '../routes';

export function SiteDetailPage({ sites, plcs, alerts, onAddPlc, onRegeneratePassword, confirmPassword }: { sites: SiteRow[]; plcs: PlcRow[]; alerts: AlertItem[]; /** Absent when PLCs come from the desktop app and cannot be added here. */ onAddPlc?: () => void; /** Replaces the site's password with a new one. Absent when the backend does not manage site credentials. */ onRegeneratePassword?: (site: SiteRow) => void; /** Re-checks the admin's password before credentials are shown; when absent they open without asking. */ confirmPassword?: (password: string) => Promise<void> }) {
  const { siteId } = useParams();
  const [gate, setGate] = useState<{ id: number; open: boolean } | null>(null);
  const [creds, setCreds] = useState<{ open: boolean } | null>(null);
  const closeGate = useCallback(() => setGate((g) => (g ? { ...g, open: false } : g)), []);
  const closeCreds = useCallback(() => setCreds((c) => (c ? { open: false } : c)), []);
  const site = sites.find((s) => s.id === siteId);
  usePageTitle(site?.name ?? 'Site not found');
  if (!site) return <NotFound what="Site" backTo={paths.sites} backLabel="Back to sites" />;

  const sitePlcs = plcs.filter((p) => p.siteId === site.id);
  const siteAlerts = alerts.filter((a) => a.source.startsWith(site.name));
  const columns: TableColumn<PlcRow>[] = [
    { key: 'plc', header: 'PLC', width: '40%', cell: (p) => <EntityLink to={plcPath(site.id, p.id)} title={p.name} sub={p.type} label={`Open ${p.name}`} /> },
    { key: 'sensors', header: 'Sensors', width: '24%', cell: (p) => ({ type: 'text-strong', text: p.sensors }) },
    { key: 'last', header: 'Last update', width: '36%', cell: (p) => ({ type: 'text', text: p.last }) },
  ];

  return <>
    <Crumbs items={[{ label: 'Sites', to: paths.sites }, { label: site.name }]} />
    <PageHeader title={site.name} subtitle={site.city} actions={onAddPlc ? <Button icon="plus" onClick={onAddPlc}>Add PLC</Button> : undefined} />
    <section className="panel page-panel">
      <div className="panel-heading"><div><h2>Site details</h2><p>Current state of this location.</p></div></div>
      <DetailList items={[
        { label: 'Status', value: <StatusBadge status={site.status} /> },
        { label: 'Last update', value: site.last },
        { label: 'Location', value: site.city },
        { label: 'Plant phone', value: site.phone },
        { label: 'PLCs', value: site.plcs },
        { label: 'Sensors', value: site.sensors },
        { label: 'Alerts', value: siteAlerts.length },
      ]} />
    </section>
    {site.credentials && onRegeneratePassword && <section className="panel page-panel" aria-label="Windows app sign-in">
      <div className="panel-heading"><div><h2>Windows app sign-in</h2><p>The collector at this site signs in with a Site ID and password.</p></div>
        <Button variant="outline" icon="key-round" onClick={() => (confirmPassword ? setGate((g) => ({ id: (g?.id ?? 0) + 1, open: true })) : setCreds({ open: true }))}>View credentials</Button></div>
      <DetailList items={[{ label: 'Site ID', value: <span className="credential-hidden" aria-label="Hidden">••••••••</span> }, { label: 'Password', value: <span className="credential-hidden" aria-label="Hidden">••••••••••••</span> }]} />
    </section>}
    <section className="panel page-panel">
      <div className="panel-heading"><div><h2>PLCs</h2><p>Controllers at this site. Select one to see its sensors.</p></div></div>
      <div className="page-table">
        {sitePlcs.length
          ? <Table className="page-data-table" columns={columns} rows={sitePlcs} rowKey={(p) => p.id} />
          : <EmptyState size="card" scenario="no-results" title="No PLCs yet" description={onAddPlc ? 'Add a PLC to start collecting readings from this site.' : 'PLCs appear here once the ArcadeOT desktop app sends them.'} primary={onAddPlc ? <Button icon="plus" onClick={onAddPlc}>Add PLC</Button> : undefined} />}
      </div>
    </section>
    <RelatedAlerts alerts={siteAlerts} to={paths.alerts} />
    {gate && confirmPassword && <PasswordConfirmDialog key={gate.id} open={gate.open} description={`Enter your password to view the Windows app credentials for ${site.name}.`} onClose={closeGate} onConfirm={async (pw) => { await confirmPassword(pw); closeGate(); setCreds({ open: true }); }} />}
    {creds && site.credentials && onRegeneratePassword && <SiteCredentialsDialog open={creds.open} siteName={site.name} credentials={site.credentials} onRegenerate={() => onRegeneratePassword(site)} onClose={closeCreds} />}
  </>;
}
