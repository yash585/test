import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Dropdown.css';

export interface DropdownProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'md' | 'lg';
  /** design system `state=open` */
  open?: boolean;
  /** design system `applied=true` — highlights the trigger and shows the count badge. */
  applied?: boolean;
  /** Number shown in the count badge when `applied`. */
  count?: number;
  /** design system `leading=icon` — Lucide name (the file uses `list-filter`). */
  leadingIcon?: string;
  children?: ReactNode;
}

/** design system `dropdown` — a filter-style trigger button (height 34/44, radius 12, 1px inside stroke). */
export const Dropdown = forwardRef<HTMLButtonElement, DropdownProps>(function Dropdown(
  { size = 'md', open, applied, count, leadingIcon, className, children = 'Dropdown', ...rest }, ref,
) {
  const iconSize = 18;
  return (
    <button ref={ref} type="button" aria-haspopup="menu" aria-expanded={open} className={cx('ui-dropdown', `ui-dropdown--${size}`, open && 'is-open', applied && 'is-applied', className)} {...rest}>
      {leadingIcon && <Icon name={leadingIcon} size={iconSize} />}
      <span className={size === 'lg' ? 'ui-text-body-large-label' : 'ui-text-body-label'}>{children}</span>
      {applied && count !== undefined && <span className="ui-text-caption-strong ui-dropdown__count">{count}</span>}
      <Icon name={open ? 'chevron-up' : 'chevron-down'} size={iconSize} />
    </button>
  );
});
