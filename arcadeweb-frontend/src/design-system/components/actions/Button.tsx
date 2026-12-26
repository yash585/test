import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { LoadingIcon, type LoadingIconTone } from '../feedback/LoadingIcon';
import './Button.css';

export type ButtonVariant = 'primary' | 'destructive' | 'outline' | 'secondary-destructive' | 'tertiary';
export type ButtonSize = 'md' | 'lg';
export type ButtonIconPosition = 'none' | 'leading' | 'trailing' | 'only';

const TONE: Record<ButtonVariant, LoadingIconTone> = {
  primary: 'on-fill',
  destructive: 'on-fill',
  outline: 'primary',
  tertiary: 'primary',
  'secondary-destructive': 'error',
};

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** design system `type`. (Renamed so it does not clash with the native `type` attribute.) */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Lucide icon name. Position derived from `iconPosition`. */
  icon?: string;
  /** design system `icon-position`. Defaults to `leading` when `icon` is set and children exist, `only` when there are no children. */
  iconPosition?: ButtonIconPosition;
  /** design system `state=loading` */
  loading?: boolean;
  htmlType?: 'button' | 'submit' | 'reset';
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, iconPosition, loading, disabled, htmlType = 'button', className, children, onMouseMove, ...rest },
  ref,
) {
  const hasLabel = children !== undefined && children !== null && children !== false;
  const position: ButtonIconPosition = iconPosition ?? (icon ? (hasLabel ? 'leading' : 'only') : 'none');
  const iconSize = 18;
  const glow = variant === 'primary' || variant === 'destructive';

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (glow) {
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--ui-gx', `${e.clientX - r.left}px`);
      e.currentTarget.style.setProperty('--ui-gy', `${e.clientY - r.top}px`);
    }
    onMouseMove?.(e);
  };

  const iconEl = icon ? <Icon name={icon} size={iconSize} /> : null;
  return (
    <button
      ref={ref}
      type={htmlType}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx('ui-btn', `ui-btn--${variant}`, `ui-btn--${size}`, position === 'only' && 'ui-btn--icon-only', loading && 'ui-btn--loading', className)}
      onMouseMove={handleMove}
      {...rest}
    >
      {glow && <span className="ui-btn__glow" aria-hidden />}
      {loading && <LoadingIcon tone={TONE[variant]} />}
      {!loading && position !== 'trailing' && iconEl}
      {position !== 'only' && hasLabel && <span className={cx('ui-btn__label', size === 'lg' ? 'ui-text-body-large-label' : 'ui-text-body-label')}>{children}</span>}
      {!loading && position === 'trailing' && iconEl}
    </button>
  );
});
