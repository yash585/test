import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './ToggleButton.css';

export interface ToggleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  /** design system `selected` */
  selected?: boolean;
  size?: 'md' | 'lg';
  /** Lucide icon name (leading). */
  icon?: string;
  /** Show a check icon when selected (design system `check` layer). */
  showCheck?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  children?: ReactNode;
}

/** design system `toggle-button` (System page): selected × state × size. */
export const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(function ToggleButton(
  { selected = false, size = 'md', icon, showCheck, onSelectedChange, onClick, className, children, ...rest },
  ref,
) {
  const iconSize = 18;
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={selected}
      className={cx('ui-toggle-btn', `ui-toggle-btn--${size}`, selected && 'is-selected', className)}
      onClick={(e) => { onSelectedChange?.(!selected); onClick?.(e); }}
      {...rest}
    >
      {selected && showCheck && <Icon name="check" size={iconSize} />}
      {icon && <Icon name={icon} size={iconSize} />}
      <span className={size === 'lg' ? 'ui-text-body-large-label' : 'ui-text-body-label'}>{children}</span>
    </button>
  );
});
