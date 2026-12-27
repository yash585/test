import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Badge, Breadcrumb, Button, EmptyState, Icon } from '@ds/index';
import { STATUS_COLOR, STATUS_LABEL, type AlertItem, type Status } from '../lib/sampleData';

/** Name cell (with optional caption) that links to a detail page. Used in tables. */
export function EntityLink({ to, title, sub, label }: { to: string; title: ReactNode; sub?: ReactNode; label?: string }) {
  return <Link to={to} className="cell-link" aria-label={label}>
    <span className="ui-td__stack"><span className="ui-text-body-label">{title}</span>{sub && <span className="ui-text-caption-default ui-td__muted">{sub}</span>}</span>
  </Link>;
}

/** Trail above a detail page title: every item but the last links back up the hierarchy. */
export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  const navigate = useNavigate();
  return <Breadcrumb className="detail-crumbs" items={items.map((item) => ({ label: item.label, onClick: item.to ? () => navigate(item.to!) : undefined }))} />;
}

export function StatusBadge({ status }: { status: Status }) {
  return <Badge size="sm" color={STATUS_COLOR[status]} dot>{STATUS_LABEL[status]}</Badge>;
}

/** Label/value pairs in a responsive grid. */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <dl className="detail-list">{items.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>;
}

/** Shown when a URL names a site, PLC or sensor that does not exist (or no longer does). */
export function NotFound({ what, backTo, backLabel }: { what: string; backTo: string; backLabel: string }) {
  const navigate = useNavigate();
  return <EmptyState size="card" scenario="no-results" title={`${what} not found`} description="It may have been removed, or the link is wrong." primary={<Button variant="outline" icon="arrow-left" onClick={() => navigate(backTo)}>{backLabel}</Button>} />;
}

const SEVERITY_COLOR = { critical: 'error', warning: 'warning', info: 'neutral' } as const;

/** Alerts that belong to the page's site or PLC, with a way to the full list. */
export function RelatedAlerts({ alerts, to }: { alerts: AlertItem[]; to: string }) {
  return <section className="panel page-panel">
    <div className="panel-heading"><div><h2>Alerts</h2><p>{alerts.length ? `${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'} in this view` : 'No alerts.'}</p></div><Link className="text-action detail-link" to={to}>All alerts <Icon name="arrow-right" size={18} /></Link></div>
    {alerts.length > 0 && <ul className="related-alerts">{alerts.map((a) => <li key={a.id}>
      <Badge size="sm" color={SEVERITY_COLOR[a.severity]}>{a.severity}</Badge>
      <span className="related-alerts__title"><strong>{a.title}</strong><small>{a.source}</small></span>
      <span className="related-alerts__meta">{a.time}</span>
    </li>)}</ul>}
  </section>;
}
