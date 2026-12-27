import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Avatar, type AvatarProps } from './Avatar';
import './Tag.css';

export interface TagProps {
  children: ReactNode;
  /** design system `show-remove` */
  removable?: boolean;
  onRemove?: () => void;
  /** design system `leading=avatar` */
  avatar?: Omit<AvatarProps, 'size'>;
  disabled?: boolean;
  className?: string;
}

/** design system `tag`: 26px high, padding 4/4/4/8, radius 8, remove icon 16px. */
export function Tag({ children, removable = true, onRemove, avatar, disabled, className }: TagProps) {
  return (
    <span className={cx('ui-tag', disabled && 'is-disabled', className)}>
      {avatar && <Avatar size="xs" {...avatar} style={{ width: 18, height: 18 }} />}
      <span className="ui-text-body-label ui-tag__label">{children}</span>
      {removable && <button type="button" className="ui-tag__remove" aria-label="Remove" disabled={disabled} onClick={onRemove}><Icon name="x" size={18} /></button>}
    </span>
  );
}
