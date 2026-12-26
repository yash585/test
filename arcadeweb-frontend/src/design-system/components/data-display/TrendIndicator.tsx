import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './TrendIndicator.css';

export interface TrendIndicatorProps {
  /** design system `direction`: up | down | flat */
  direction?: 'up' | 'down' | 'flat';
  delta?: string;
  note?: string;
  /** design system `show-note` */
  showNote?: boolean;
  className?: string;
}

const ICON = { up: 'trending-up', down: 'trending-down', flat: 'minus' } as const;

/** design system `trend-indicator`: icon 18 + delta (caption/label, success | error | muted) + note (caption, muted). */
export function TrendIndicator({ direction = 'up', delta = '12%', note = 'vs last month', showNote = true, className }: TrendIndicatorProps) {
  return (
    <span className={cx('ui-trend', `is-${direction}`, className)}>
      <span className="ui-trend__delta"><Icon name={ICON[direction]} /><span className="ui-text-body-label">{delta}</span></span>
      {showNote && <span className="ui-text-body-default ui-trend__note">{note}</span>}
    </span>
  );
}
