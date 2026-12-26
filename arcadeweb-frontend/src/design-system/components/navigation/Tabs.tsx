import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { BadgeCount } from '../data-display/Badge';
import './Tabs.css';

export interface TabItem { value: string; label: ReactNode; icon?: string; count?: number; disabled?: boolean }

export interface TabsProps {
  /** design system `tabs-line` | `tabs-segmented` */
  variant?: 'line' | 'segmented';
  size?: 'md' | 'lg';
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  /** design system `width=fill` — tabs stretch equally. */
  fill?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * design system `tabs-line` (bottom border, 26px items, gap 24, active = 1.5px primary underline) and `tabs-segmented`
 * (white track with 1px border, radius 12, pad 4; active = primary chip, white text). The active marker is a single element that
 * slides between tabs (transform, ease-in-out); changes made with the keyboard still move it, but no
 * other decorative motion runs on them.
 */
export function Tabs({ variant = 'line', size = 'md', items, value, onChange, fill, className, ...aria }: TabsProps) {
  const list = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ x: number; w: number } | null>(null);
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`);
    if (el) setInd({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value]);
  useLayoutEffect(() => { measure(); }, [measure, items, size, variant, fill]);
  useLayoutEffect(() => {
    if (!list.current || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure); ro.observe(list.current);
    return () => ro.disconnect();
  }, [measure]);
  useLayoutEffect(() => { const r = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(r); }, []);

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const enabled = items.filter((i) => !i.disabled);
    const idx = enabled.findIndex((i) => i.value === value);
    const next = enabled[(idx + (e.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length];
    onChange(next.value);
    list.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
  };
  return (
    <div ref={list} role="tablist" aria-label={aria['aria-label']} onKeyDown={onKey} className={cx('ui-tabs', `ui-tabs--${variant}`, `ui-tabs--${size}`, fill && 'is-fill', className)}>
      {ind && <span className="ui-tabs__indicator" data-ready={ready || undefined} style={{ '--x': `${ind.x}px`, '--w': `${ind.w}px` } as CSSProperties} aria-hidden />}
      {items.map((t) => {
        const active = t.value === value;
        return (
          <button key={t.value} role="tab" type="button" data-value={t.value} aria-selected={active} tabIndex={active ? 0 : -1} disabled={t.disabled}
            className={cx('ui-tab', active && 'is-active', active ? 'ui-text-body-label' : 'ui-text-body-default')} onClick={() => onChange(t.value)}>
            {t.icon && <Icon name={t.icon} size={18} />}
            <span>{t.label}</span>
            {t.count !== undefined && <BadgeCount color={active ? 'primary' : 'neutral'} count={t.count} />}
          </button>
        );
      })}
    </div>
  );
}

/* ---- Sidebar nav tab (design system `tab` on the Components page: Expanded | Collapsed | Compact × Default | Active | Hover) ---- */
export interface NavTabProps {
  type?: 'expanded' | 'collapsed' | 'compact';
  icon: string;
  label?: ReactNode;
  active?: boolean;
  onClick?: () => void;
  /** design system `Dropdown` — trailing chevron. */
  dropdown?: boolean;
  className?: string;
}

/** White-on-brand sidebar tab: pad 8/10, gap 8, radius 2; hover = white@10%, active = white@20% + white edge. */
export function NavTab({ type = 'expanded', icon, label, active, onClick, dropdown, className }: NavTabProps) {
  return (
    <button type="button" aria-current={active ? 'page' : undefined} aria-label={type === 'collapsed' && typeof label === 'string' ? label : undefined} onClick={onClick}
      className={cx('ui-navtab', `ui-navtab--${type}`, active && 'is-active', className)}>
      <Icon name={icon} />
      {type !== 'collapsed' && <span className="ui-text-body-default ui-navtab__label">{label}</span>}
      {dropdown && type === 'expanded' && <Icon name="chevron-down" />}
    </button>
  );
}
