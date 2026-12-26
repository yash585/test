import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { FeaturedIcon, Rings, TOAST_RINGS, TONE_ICON, type FeaturedTone } from './FeaturedIcon';
import './Alert.css';

export type AlertType = FeaturedTone;
export interface AlertAction { label: ReactNode; onClick?: () => void; href?: string }

export interface AlertProps {
  /** design system `type`: default | info | success | warning | error */
  type?: AlertType;
  /** design system `placement`: inline (radius 12, full border) | banner (edge-to-edge, bottom border only). */
  placement?: 'inline' | 'banner';
  /** design system `decor`: none | outline (concentric rings behind the icon badge). */
  decor?: 'none' | 'outline';
  title: ReactNode;
  message?: ReactNode;
  /** Override the leading Lucide icon (design system `icon` scenarios, e.g. payment). */
  icon?: string;
  /** Primary text action (body/label) — design system `action`. */
  action?: AlertAction;
  /** Secondary text action (body/default) — design system `secondary-action`. */
  secondaryAction?: AlertAction;
  /** Free-form actions slot (used instead of action / secondaryAction). */
  actions?: ReactNode;
  onClose?: () => void;
  className?: string;
}

const ActionEl = ({ a, strong }: { a: AlertAction; strong?: boolean }) => {
  const cls = cx('ui-alert__action', strong ? 'ui-text-body-label' : 'ui-text-body-default');
  return a.href ? <a className={cls} href={a.href} onClick={a.onClick}>{a.label}</a> : <button type="button" className={cls} onClick={a.onClick}>{a.label}</button>;
};

/**
 * design system `alert` (System page): padding 16 (banner 16/24), gap 12, 32px icon badge, content top-aligned,
 * title = heading/h6, message = body/paragraph, actions = text row (gap 16, padding-top 8).
 */
export function Alert({ type = 'default', placement = 'inline', decor = 'none', title, message, icon, action, secondaryAction, actions, onClose, className }: AlertProps) {
  return (
    <div role={type === 'error' || type === 'warning' ? 'alert' : 'status'} className={cx('ui-alert', `ui-alert--${type}`, `ui-alert--${placement}`, decor === 'outline' && 'has-decor', className)}>
      {decor === 'outline' && <Rings {...TOAST_RINGS} />}
      <FeaturedIcon tone={type} icon={icon ?? TONE_ICON[type]} size={32} variant="badge" />
      <div className="ui-alert__content">
        <span className="ui-text-heading-h6-compact-title">{title}</span>
        {message && <span className="ui-text-body-paragraph">{message}</span>}
        {(action || secondaryAction || actions) && (
          <div className="ui-alert__actions">
            {actions ?? <>{action && <ActionEl a={action} strong />}{secondaryAction && <ActionEl a={secondaryAction} />}</>}
          </div>
        )}
      </div>
      {onClose && <button type="button" className="ui-alert__close" aria-label="Dismiss" onClick={onClose}><Icon name="x" size={18} /></button>}
    </div>
  );
}
