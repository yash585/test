import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './SelectionControls.css';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  error?: boolean;
  label?: ReactNode;
}

/** design system `radio`: 20×20 circle, 1.5px inside stroke, 10×10 dot when selected. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio({ error, label, className, ...rest }, ref) {
  return (
    <label className={cx('ui-radio', error && 'is-error', rest.disabled && 'is-disabled', className)}>
      <input {...rest} ref={ref} type="radio" className="ui-sel__input" aria-invalid={error || undefined} />
      <span className="ui-radio__box"><span className="ui-radio__dot" /></span>
      {label && <span className="ui-text-body-label ui-sel__label">{label}</span>}
    </label>
  );
});
