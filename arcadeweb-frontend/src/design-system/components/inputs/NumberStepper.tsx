import { useId, useState, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Field } from './Field';
import './NumberStepper.css';

export interface NumberStepperProps {
  label?: ReactNode;
  hint?: ReactNode;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange?: (value: number) => void;
  className?: string;
}

/** design system `number-stepper` (System page): 146×40 box, 40px buttons, 64px value cell. States min/max are derived from min/max props. */
export function NumberStepper({ label, hint, value, defaultValue = 0, min = -Infinity, max = Infinity, step = 1, disabled, onChange, className }: NumberStepperProps) {
  const uid = useId();
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const set = (n: number) => { const c = Math.min(max, Math.max(min, n)); setInner(c); onChange?.(c); };
  return (
    <Field label={label} htmlFor={uid} hint={hint} disabled={disabled} className={className}>
      <div className={cx('ui-stepper', disabled && 'is-disabled')} role="group">
        <button type="button" className="ui-stepper__btn" aria-label="Decrease" disabled={disabled || v <= min} onClick={() => set(v - step)}><Icon name="minus" /></button>
        <span id={uid} className="ui-stepper__value ui-text-body-large-label" aria-live="polite">{v}</span>
        <button type="button" className="ui-stepper__btn" aria-label="Increase" disabled={disabled || v >= max} onClick={() => set(v + step)}><Icon name="plus" /></button>
      </div>
    </Field>
  );
}
