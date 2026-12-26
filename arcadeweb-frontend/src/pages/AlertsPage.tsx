import { Badge, EmptyState, Icon } from '@ds/index';
import { PageHeader } from '../components/PageHeader';
import type { AlertItem, AlertSeverity } from '../lib/sampleData';

const SEVERITY: Record<AlertSeverity, { label: string; color: 'error' | 'warning' | 'primary'; icon: string }> = {
  critical: { label: 'Critical', color: 'error', icon: 'octagon-alert' },
  warning: { label: 'Warning', color: 'warning', icon: 'triangle-alert' },
  info: { label: 'Info', color: 'primary', icon: 'info' },
};

/** Read-only list of alerts. */
export function AlertsPage({ alerts }: { alerts: AlertItem[] }) {
  return <>
    <PageHeader title="Alerts" subtitle="Problems and notices from your sites and equipment." />
      {alerts.length ? <ul className="alert-list">
        {alerts.map((a) => {
          const sev = SEVERITY[a.severity];
          return <li key={a.id} className={`alert-row alert-row--${a.severity}`}>
            <span className="alert-row__icon"><Icon name={sev.icon} size={18} /></span>
            <span className="alert-row__copy"><strong>{a.title}</strong><small>{a.source} · {a.time}</small></span>
            <Badge size="sm" color={sev.color}>{sev.label}</Badge>
          </li>;
        })}
      </ul> : <EmptyState size="card" scenario="all-caught-up" title="No alerts" description="Everything is running normally." />}
  </>;
}
