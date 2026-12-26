import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './SelectionControls.css';

export interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'> {
  label?: ReactNode;
}

/** design system `toggle`: 40×24 track, 2px padding, 24×20 pill thumb. */
export const Toggle = forwardRef<HTMLInputElement, ToggleProps>(function Toggle({ label, className, ...rest }, ref) {
  return (
    <label className={cx('ui-toggle', rest.disabled && 'is-disabled', className)}>
      <input {...rest} ref={ref} type="checkbox" role="switch" className="ui-sel__input" />
      <span className="ui-toggle__track"><span className="ui-toggle__thumb" /></span>
      {label && <span className="ui-text-body-label ui-sel__label">{label}</span>}
    </label>
  );
});
