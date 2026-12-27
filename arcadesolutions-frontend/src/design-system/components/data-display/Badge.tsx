import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Badge.css';

export type BadgeColor = 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'blue' | 'purple';

export interface BadgeProps {
  size?: 'sm' | 'md';
  color?: BadgeColor;
  /** design system `show-dot` */
  dot?: boolean;
  /** design system `show-icon` + `icon` (Lucide name) */
  icon?: string;
  /** design system `removable` */
  removable?: boolean;
  onRemove?: () => void;
  /** design system `dropdown` — trailing chevron */
  dropdown?: boolean;
  children?: ReactNode;
  className?: string;
}

/** design system `badge`: sm 24px / md 28px high, radius 8. Icon sizes 12 / 14. */
export function Badge({ size = 'md', color = 'neutral', dot, icon, removable, onRemove, dropdown, children, className }: BadgeProps) {
  const is = 18;
  return (
    <span className={cx('ui-badge', `ui-badge--${size}`, `ui-badge--${color}`, size === 'sm' ? 'ui-text-caption-label' : 'ui-text-body-label', className)}>
      {dot && <span className="ui-badge__dot" />}
      {icon && <Icon name={icon} size={is} />}
      <span>{children}</span>
      {dropdown && <Icon name="chevron-down" size={is} />}
      {removable && (
        <button type="button" className="ui-badge__remove" aria-label="Remove" onClick={(e) => { e.stopPropagation(); onRemove?.(); }}><Icon name="x" size={is} /></button>
      )}
    </span>
  );
}

export interface BadgeCountProps {
  /** design system `type`: number | dot */
  type?: 'number' | 'dot';
  color?: 'neutral' | 'primary' | 'error';
  count?: number;
  className?: string;
}

/** design system `badge-count` (System page): 20×20 pill / 8×8 dot. */
export function BadgeCount({ type = 'number', color = 'primary', count = 0, className }: BadgeCountProps) {
  return type === 'dot'
    ? <span className={cx('ui-badge-count-dot', `ui-badge-count--${color}`, className)} />
    : <span className={cx('ui-badge-count', `ui-badge-count--${color}`, 'ui-text-caption-label', className)}>{count}</span>;
}

/** design system `status-dot` / `Dot`: sizes 6 / 8 / 10, colors green / orange / red. */
export function StatusDot({ color = 'green', size = 'md', className }: { color?: 'green' | 'orange' | 'red'; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return <span className={cx('ui-status-dot', `ui-status-dot--${color}`, `ui-status-dot--${size}`, className)} />;
}
