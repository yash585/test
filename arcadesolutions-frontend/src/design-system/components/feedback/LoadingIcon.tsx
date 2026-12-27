import { cx } from '../../utils/cx';
import './LoadingIcon.css';

export type LoadingIconTone = 'primary' | 'on-fill' | 'error';

export interface LoadingIconProps {
  /** design system `tone`: primary | on-fill | error. */
  tone?: LoadingIconTone;
  className?: string;
}

/** 18×8 pill with an 8×8 dot travelling between the design system `phase=start` and `phase=end` positions. */
export function LoadingIcon({ tone = 'primary', className }: LoadingIconProps) {
  return (
    <span className={cx('ui-loading-icon', `ui-loading-icon--${tone}`, className)} role="status" aria-label="Loading">
      <span className="ui-loading-icon__dot" />
    </span>
  );
}
