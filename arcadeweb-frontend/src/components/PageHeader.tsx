import type { ReactNode } from 'react';

/** Title, subtitle and optional actions shown at the top of every dashboard page. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return <div className="page-heading">
    <div><h1>{title}</h1>{subtitle && <p className="heading-subtitle">{subtitle}</p>}</div>
    {actions && <div className="heading-controls">{actions}</div>}
  </div>;
}
