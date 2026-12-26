import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Breadcrumb.css';

export interface BreadcrumbItem { label?: ReactNode; icon?: string; href?: string; onClick?: () => void }

export interface BreadcrumbProps {
  /** design system `type`: default (text, body/large-label) | compact (icon-only items, 18px). */
  type?: 'default' | 'compact';
  items: BreadcrumbItem[];
  className?: string;
}

/** design system `breadcrumb` (System page): gap 8, chevron-right separators, last item = foreground, others muted. */
export function Breadcrumb({ type = 'default', items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cx('ui-breadcrumb', `ui-breadcrumb--${type}`, className)}>
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          const content = <>{it.icon && <Icon name={it.icon} />}{type === 'default' && it.label && <span className="ui-text-body-large-label">{it.label}</span>}</>;
          return (
            <li key={i}>
              {i > 0 && <Icon name="chevron-right" className="ui-breadcrumb__sep" />}
              {last ? <span aria-current="page" className="ui-breadcrumb__item is-current">{content}</span>
                : it.href ? <a href={it.href} className="ui-breadcrumb__item" onClick={it.onClick}>{content}</a>
                : <button type="button" className="ui-breadcrumb__item" onClick={it.onClick}>{content}</button>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
