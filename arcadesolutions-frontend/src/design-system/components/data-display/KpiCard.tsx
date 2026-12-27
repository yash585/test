import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { TrendIndicator, type TrendIndicatorProps } from './TrendIndicator';
import './KpiCard.css';

/** design system `dots-pattern` (111×51): 31 dots, 3×3, exact positions and opacities. */
const DOTS: [number, number, number][] = [[108, 0, 0.5], [108, 12, 0.43], [108, 24, 0.36], [108, 36, 0.29], [108, 48, 0.22], [96, 0, 0.43], [96, 12, 0.4], [96, 24, 0.34], [96, 36, 0.28], [96, 48, 0.21], [84, 0, 0.36], [84, 12, 0.34], [84, 24, 0.3], [84, 36, 0.25], [84, 48, 0.19], [72, 0, 0.29], [72, 12, 0.28], [72, 24, 0.25], [72, 36, 0.2], [72, 48, 0.15], [60, 0, 0.22], [60, 12, 0.21], [60, 24, 0.19], [60, 36, 0.15], [60, 48, 0.1], [48, 0, 0.15], [48, 12, 0.14], [48, 24, 0.12], [48, 36, 0.09], [36, 0, 0.08], [36, 12, 0.07]];

export interface KpiCardProps {
  label: ReactNode;
  value: ReactNode;
  /** Lucide icon shown in the header (design system `icon-wrap`). */
  icon?: string;
  trend?: Pick<TrendIndicatorProps, 'direction' | 'delta' | 'note' | 'showNote'>;
  /** design system `style`: dots (decorative dot field) | accent (3×18 accent bar). */
  decoration?: 'dots' | 'accent';
  /** design system `state=loading` — skeleton. */
  loading?: boolean;
  className?: string;
}

/** design system `kpi-cards` (System page): padding 20, gap 12, radius 16, 1px border, value = metric/kpi. */
export function KpiCard({ label, value, icon, trend, decoration = 'dots', loading, className }: KpiCardProps) {
  if (loading) {
    return (
      <div className={cx('ui-kpi is-loading', className)} aria-busy>
        <div className="ui-kpi__skeleton"><span style={{ width: 72, height: 14 }} /><span style={{ width: 120, height: 30 }} /><span style={{ width: 140, height: 14 }} /></div>
      </div>
    );
  }
  return (
    <div className={cx('ui-kpi', `ui-kpi--${decoration}`, className)}>
      {decoration === 'dots' && (
        <svg className="ui-kpi__dots" width="111" height="51" viewBox="0 0 111 51" aria-hidden>
          {DOTS.map(([x, y, o]) => <circle key={`${x}-${y}`} cx={x + 1.5} cy={y + 1.5} r="1.5" fill="var(--ui-primary)" opacity={o} />)}
        </svg>
      )}
      {decoration === 'accent' && <span className="ui-kpi__accent" aria-hidden />}
      <div className="ui-kpi__content">
        <div className="ui-kpi__header">
          {icon && <Icon name={icon} size={18} />}
          <span className="ui-text-body-label ui-kpi__label">{label}</span>
        </div>
        <span className="ui-text-metric-kpi ui-kpi__value">{value}</span>
        {trend && <TrendIndicator {...trend} />}
      </div>
    </div>
  );
}
