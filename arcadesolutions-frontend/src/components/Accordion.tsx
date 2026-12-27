import { useId, type ReactNode } from 'react';
import { Icon } from '@ds/index';

/** One collapsible card: a header button (title, optional meta, flipping chevron) and an animated panel. The parent owns which cards are open. */
export function AccordionCard({ title, meta, icon, open, onToggle, children }: { title: ReactNode; meta?: ReactNode; /** Lucide name for a leading tile. When set, the open content is indented to line up with the title. */ icon?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const uid = useId();
  return <div className={`acc-card${open ? ' is-open' : ''}${icon ? ' has-icon' : ''}`}>
    <button type="button" className="acc-trigger" id={`${uid}-h`} aria-expanded={open} aria-controls={`${uid}-p`} onClick={onToggle}>
      {icon && <span className="acc-icon"><Icon name={icon} size={18} /></span>}
      <span className="acc-title">{title}</span>
      {meta && <span className="acc-meta">{meta}</span>}
      <Icon name="chevron-down" size={18} className="acc-chevron" />
    </button>
    <div className="acc-panel" id={`${uid}-p`} role="region" aria-labelledby={`${uid}-h`}><div className="acc-panel__inner"><div className="acc-content">{children}</div></div></div>
  </div>;
}
