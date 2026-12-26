import { useRef, useState } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Pagination.css';

export interface PaginationItemProps {
  /** design system `type`: page | ellipsis */
  type?: 'page' | 'ellipsis';
  label: string | number;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** design system `pagination-item`: 32×32, radius 8; active = primary fill + label weight. */
export function PaginationItem({ type = 'page', label, active, disabled, onClick }: PaginationItemProps) {
  if (type === 'ellipsis') return <span className="ui-page-item is-ellipsis ui-text-body-default" aria-hidden>…</span>;
  return (
    <button type="button" className={cx('ui-page-item', active && 'is-active', active ? 'ui-text-body-label' : 'ui-text-body-default')} aria-current={active ? 'page' : undefined} disabled={disabled} onClick={onClick}>
      {typeof label === 'number' ? String(label).padStart(2, '0') : label}
    </button>
  );
}

const windowed = (page: number, count: number): (number | 'gap-l' | 'gap-r')[] => {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, 'gap-r', count];
  if (page >= count - 2) return [1, 'gap-l', count - 3, count - 2, count - 1, count];
  return [1, 'gap-l', page - 1, page, page + 1, 'gap-r', count];
};

export interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /** design system `type`: numbers (icon arrows) | prev-next (labelled buttons) | compact (summary text). */
  type?: 'numbers' | 'prev-next' | 'compact';
  /** design system `go-to`: an outline "Go to" button next to Next (default on for numbers / prev-next). Click it to type a page number. */
  goTo?: boolean;
  className?: string;
}

/**
 * design system `pagination` (desktop) / `pagination-mobile`: 32px controls; space-between row with gap 16;
 * pages gap 8; end group = [Go to] + Next with gap 8.
 */
export function Pagination({ page, pageCount, onChange, type = 'numbers', goTo, className }: PaginationProps) {
  const prev = page <= 1, next = page >= pageCount;
  const go = (p: number) => onChange(Math.min(pageCount, Math.max(1, p)));
  const showGoTo = goTo ?? type !== 'compact';
  const [editing, setEditing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const commit = () => { const n = parseInt(input.current?.value ?? '', 10); if (!Number.isNaN(n)) go(n); setEditing(false); };
  return (
    <nav aria-label="Pagination" className={cx('ui-pagination', className)}>
      {type === 'prev-next' ? (
        <button type="button" className="ui-page-btn ui-page-btn--outline ui-text-body-label" disabled={prev} onClick={() => go(page - 1)}><Icon name="arrow-left" />Previous</button>
      ) : (
        <button type="button" className="ui-page-btn ui-page-btn--outline ui-page-btn--icon" aria-label="Previous page" disabled={prev} onClick={() => go(page - 1)}><Icon name="arrow-left" /></button>
      )}
      {type === 'compact' ? (
        <span className="ui-text-body-label ui-pagination__summary">Page {page} of {pageCount}</span>
      ) : (
        <div className="ui-pagination__pages">
          {windowed(page, pageCount).map((p) => typeof p === 'number'
            ? <PaginationItem key={p} label={p} active={p === page} onClick={() => go(p)} />
            : <PaginationItem key={p} type="ellipsis" label="…" />)}
        </div>
      )}
      <div className="ui-pagination__end">
        {showGoTo && (editing ? (
          <input ref={input} autoFocus type="number" min={1} max={pageCount} aria-label="Go to page" className="ui-page-btn ui-page-btn--outline ui-page-goto ui-text-body-label" placeholder="Page"
            onBlur={() => setEditing(false)} onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false); }} />
        ) : (
          <button type="button" className="ui-page-btn ui-page-btn--outline ui-text-body-label" onClick={() => setEditing(true)}>Go to</button>
        ))}
        {type === 'prev-next' ? (
          <button type="button" className="ui-page-btn ui-page-btn--primary ui-text-body-label" disabled={next} onClick={() => go(page + 1)}>Next<Icon name="arrow-right" /></button>
        ) : (
          <button type="button" className="ui-page-btn ui-page-btn--primary ui-page-btn--icon" aria-label="Next page" disabled={next} onClick={() => go(page + 1)}><Icon name="arrow-right" /></button>
        )}
      </div>
    </nav>
  );
}

export interface PaginationDotsProps {
  count: number;
  /** 1-based current index */
  current: number;
  /** design system `tone`: default | inverse (over imagery, with a 32% black pill). */
  tone?: 'default' | 'inverse';
  /** design system `type`: dots | pill (current dot stretches to 24×8). */
  type?: 'dots' | 'pill';
  onSelect?: (index: number) => void;
  className?: string;
}

/** design system `pagination-dots`: 8px dots, gap 4. */
export function PaginationDots({ count, current, tone = 'default', type = 'dots', onSelect, className }: PaginationDotsProps) {
  return (
    <div className={cx('ui-dots', `ui-dots--${tone}`, type === 'pill' && 'ui-dots--pill', className)} role="tablist">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" role="tab" aria-selected={i + 1 === current} aria-label={`Slide ${i + 1}`} className={cx('ui-dots__dot', i + 1 === current && 'is-current')} onClick={() => onSelect?.(i + 1)} />
      ))}
    </div>
  );
}
