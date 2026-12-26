import { forwardRef, useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './SelectionControls.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** design system `checked=indeterminate` */
  indeterminate?: boolean;
  /** design system `state=error` */
  error?: boolean;
  label?: ReactNode;
}

/** design system `checkbox`: 20×20, radius 8, 1.5px inside stroke, check = Lucide `check`. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ indeterminate, error, label, className, ...rest }, ref) {
  const inner = useRef<HTMLInputElement | null>(null);
  useEffect(() => { if (inner.current) inner.current.indeterminate = !!indeterminate; }, [indeterminate]);
  return (
    <label className={cx('ui-check', error && 'is-error', rest.disabled && 'is-disabled', className)}>
      <input
        {...rest}
        ref={(el) => { inner.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
        type="checkbox"
        className="ui-sel__input"
        aria-invalid={error || undefined}
      />
      <span className="ui-check__box" data-indeterminate={indeterminate || undefined}>
        <Icon name="check" size={14} className="ui-check__tick" />
        <span className="ui-check__dash" />
      </span>
      {label && <span className="ui-text-body-label ui-sel__label">{label}</span>}
    </label>
  );
});
