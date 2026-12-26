import { cx } from '../../utils/cx';
import './ProgressBar.css';

export interface ProgressBarProps {
  /** 0–100 */
  value: number;
  /** design system `type`: default (primary) | graded (colour follows value). */
  type?: 'default' | 'graded';
  /** design system `show-label` */
  showLabel?: boolean;
  className?: string;
}

/**
 * Graded colours seen in design system: 0/10/25 → orange/400, 35/50 → yellow/400, 72/75/95 → primary, 100 → green/600.
 * Cut-offs between those samples are inferred: <30 orange, <60 yellow, <100 primary.
 */
export const gradedTone = (v: number) => (v >= 100 ? 'success' : v >= 60 ? 'primary' : v >= 30 ? 'yellow' : 'orange');

/** design system `progress-bar`: 8px track radius 4, fill with a white linear "shine" on its trailing 60%. */
export function ProgressBar({ value, type = 'default', showLabel, className }: ProgressBarProps) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cx('ui-progress', showLabel && 'has-label', className)}>
      <div className="ui-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v}>
        <div className={cx('ui-progress__fill', type === 'graded' && `is-${gradedTone(v)}`)} style={{ width: `${v}%` }}>
          {v > 0 && <span className="ui-progress__shine" />}
        </div>
      </div>
      {showLabel && <span className="ui-text-caption-label ui-progress__label">{v}%</span>}
    </div>
  );
}
