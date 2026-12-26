import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Avatar, type AvatarProps } from './Avatar';
import { Icon } from '../../icons/Icon';
import './NotificationItem.css';

export interface NotificationItemProps {
  /** design system `state`: unread | read */
  unread?: boolean;
  message: ReactNode;
  time: ReactNode;
  avatar?: Omit<AvatarProps, 'size'>;
  /** design system `type`: user (avatar) | system (alert-icon in a 1px-bordered circle). */
  type?: 'user' | 'system';
  /** System rows: icon name and tone (design system alert-icon `type`). */
  icon?: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
  onClick?: () => void;
  className?: string;
}

/** design system `notification-item` (System page): 78px row, padding 12/16, gap 12, 36px leading avatar/alert-icon, 2px text gap; unread = info-subtle bg + 8px primary dot. */
export function NotificationItem({ unread, message, time, avatar = { type: 'initials', initials: 'EM' }, type = 'user', icon = 'bell', tone = 'info', onClick, className }: NotificationItemProps) {
  return (
    <button type="button" className={cx('ui-notif', unread && 'is-unread', className)} onClick={onClick}>
      {type === 'system'
        ? <span className={cx('ui-notif__icon', `is-${tone}`)}><Icon name={icon} size={18} /></span>
        : <Avatar size="lg" {...avatar} className="ui-notif__avatar" style={{ width: 36, height: 36 }} />}
      <span className="ui-notif__body">
        <span className="ui-text-body-default ui-notif__message">{message}</span>
        <span className="ui-text-caption-default ui-notif__time">{time}</span>
      </span>
      {unread && <span className="ui-notif__dot" aria-label="Unread" />}
    </button>
  );
}
