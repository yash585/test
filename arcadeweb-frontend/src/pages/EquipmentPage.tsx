import { useMemo, useState } from 'react';
import { Button, EmptyState, Input, Select, Table, type TableColumn } from '@ds/index';
import { PageHeader } from '../components/PageHeader';
import { EntityLink } from '../components/DetailParts';
import { ListFooter } from '../components/ListFooter';
import { usePagination } from '../lib/usePagination';
import { plcPath } from '../routes';
import type { PlcRow, SiteRow } from '../lib/sampleData';

export function EquipmentPage({ sites, plcs, onAddPlc }: { sites: SiteRow[]; plcs: PlcRow[]; /** Absent when PLCs come from the desktop app and cannot be added here. */ onAddPlc?: () => void }) {
  const [query, setQuery] = useState('');
  const [site, setSite] = useState('all');
  const q = query.trim().toLowerCase();
  const rows = useMemo(() => plcs.filter((p) => (site === 'all' || p.site === site) && (!q || `${p.name} ${p.type} ${p.site}`.toLowerCase().includes(q))), [plcs, site, q]);
  const siteOptions = [{ value: 'all', label: 'All sites' }, ...sites.map((s) => ({ value: s.name, label: s.name }))];

  const paged = usePagination(rows);
  const columns: TableColumn<PlcRow>[] = [
    { key: 'plc', header: 'PLC', width: '34%', cell: (p) => <EntityLink to={plcPath(p.siteId, p.id)} title={p.name} sub={p.type} label={`Open ${p.name}`} /> },
    { key: 'site', header: 'Site', width: '28%', cell: (p) => ({ type: 'text', text: p.site }) },
    { key: 'sensors', header: 'Sensors', width: '16%', cell: (p) => ({ type: 'text-strong', text: p.sensors }) },
    { key: 'last', header: 'Last update', width: '22%', cell: (p) => ({ type: 'text', text: p.last }) },
  ];

  return <>
    <PageHeader title="Equipment" subtitle="PLCs across your sites." actions={<>
      <Input className="page-search" aria-label="Search PLCs" placeholder="Search PLCs" leadingIcon="search" value={query} onChange={(e) => { setQuery(e.target.value); paged.setPage(1); }} />
      <Select className="page-filter" aria-label="Site" options={siteOptions} value={site} onChange={(v) => { setSite(String(v)); paged.setPage(1); }} leadingIcon="map-pin" />
      {onAddPlc && <Button icon="plus" onClick={onAddPlc}>Add PLC</Button>}
    </>} />
    <section className="panel page-panel page-panel--table">
      <div className="page-table">
        {rows.length
          ? <Table className="page-data-table" columns={columns} rows={paged.pageRows} rowKey={(p) => p.id} />
          : plcs.length
            ? <EmptyState size="card" scenario="no-results" title="No PLCs match" description="Try a different search or site." />
            : <EmptyState size="card" scenario="no-results" title="No PLCs yet" description={onAddPlc ? 'Add a PLC to start collecting readings.' : 'Your PLCs appear here once the ArcadeOT desktop app signs in with this account and sends its plant.'} />}
      </div>
    </section>
    <ListFooter from={paged.from} to={paged.to} total={rows.length} page={paged.page} pageCount={paged.pageCount} onPage={paged.setPage} noun="PLCs" />
  </>;
}
