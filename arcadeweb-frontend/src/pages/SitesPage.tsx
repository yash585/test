import { useMemo, useState } from 'react';
import { Button, EmptyState, Input, Select, Table, type TableColumn } from '@ds/index';
import { PageHeader } from '../components/PageHeader';
import { EntityLink } from '../components/DetailParts';
import { ListFooter } from '../components/ListFooter';
import { usePagination } from '../lib/usePagination';
import { sitePath } from '../routes';
import { STATUS_COLOR, STATUS_LABEL, type SiteRow, type Status } from '../lib/sampleData';

const STATUS_OPTIONS = [{ value: 'all', label: 'All statuses' }, ...(['online', 'delayed', 'offline', 'pending'] as Status[]).map((s) => ({ value: s, label: STATUS_LABEL[s] }))];

export function SitesPage({ sites, onAddSite }: { sites: SiteRow[]; /** Absent when sites come from the desktop app and cannot be added here. */ onAddSite?: () => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sites.filter((s) => (status === 'all' || s.status === status) && (!q || `${s.name} ${s.city}`.toLowerCase().includes(q)));
  }, [sites, query, status]);

  const paged = usePagination(rows);
  const columns: TableColumn<SiteRow>[] = [
    { key: 'site', header: 'Site', width: '28%', cell: (s) => <EntityLink to={sitePath(s.id)} title={s.name} sub={s.city} label={`Open ${s.name}`} /> },
    { key: 'status', header: 'Status', width: '16%', cell: (s) => ({ type: 'chip', label: STATUS_LABEL[s.status], color: STATUS_COLOR[s.status] }) },
    { key: 'plcs', header: 'PLCs', width: '10%', cell: (s) => ({ type: 'text-strong', text: s.plcs }) },
    { key: 'sensors', header: 'Sensors', width: '10%', cell: (s) => ({ type: 'text-strong', text: s.sensors }) },
    { key: 'last', header: 'Last update', width: '18%', cell: (s) => ({ type: 'text', text: s.last }) },
    { key: 'phone', header: 'Plant phone', width: '18%', cell: (s) => ({ type: 'icon-leading', icon: 'phone', text: s.phone }) },
  ];

  return <>
    <PageHeader title="Sites" subtitle={`${sites.length} ${sites.length === 1 ? 'site' : 'sites'} across your workspace.`} actions={<>
      <Input className="page-search" aria-label="Search sites" placeholder="Search sites" leadingIcon="search" value={query} onChange={(e) => { setQuery(e.target.value); paged.setPage(1); }} />
      <Select className="page-filter" aria-label="Status" options={STATUS_OPTIONS} value={status} onChange={(v) => { setStatus(String(v)); paged.setPage(1); }} leadingIcon="activity" />
      {onAddSite && <Button icon="plus" onClick={onAddSite}>Add site</Button>}
    </>} />
    <section className="panel page-panel page-panel--table">
      <div className="page-table">
        {rows.length
          ? <Table className="page-data-table" columns={columns} rows={paged.pageRows} rowKey={(s) => s.id} />
          : sites.length
            ? <EmptyState size="card" scenario="no-results" title="No sites match" description="Try a different search or status." />
            : <EmptyState size="card" scenario="no-results" title="No sites yet" description={onAddSite ? 'Add your first site to start monitoring.' : 'Your sites appear here once the ArcadeOT desktop app signs in with this account and sends its plant.'} />}
      </div>
    </section>
    <ListFooter from={paged.from} to={paged.to} total={rows.length} page={paged.page} pageCount={paged.pageCount} onPage={paged.setPage} noun="sites" />
  </>;
}
