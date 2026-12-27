import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Field, type FieldState, type FieldStatus } from './Field';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: ReactNode;
  hint?: ReactNode;
  /** design system `show-optional` */
  optional?: boolean;
  /** design system `show-required` */
  required?: boolean;
  /** design system states success | warning | error */
  status?: FieldStatus;
  /** Force a visual state (docs). */
  state?: FieldState;
  /** design system `leading=icon` — Lucide name */
  leadingIcon?: string;
  /** design system `trailing=icon` — Lucide name */
  trailingIcon?: string;
  /** design system `leading=text` */
  leadingText?: ReactNode;
  /** design system `trailing=text` */
  trailingText?: ReactNode;
  /** design system `leading=dropdown` / `trailing=dropdown` — arbitrary node (e.g. a text + chevron). */
  leadingAddon?: ReactNode;
  trailingAddon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, optional, required, status = 'default', state, leadingIcon, trailingIcon, leadingText, trailingText, leadingAddon, trailingAddon, disabled, id, className, ...rest },
  ref,
) {
  const uid = useId();
  const inputId = id ?? uid;
  const hintId = `${inputId}-hint`;
  const effStatus: FieldStatus = state === 'success' || state === 'warning' || state === 'error' ? state : status;
  const isDisabled = disabled || state === 'disabled';
  return (
    <Field label={label} htmlFor={inputId} required={required} optional={optional} disabled={isDisabled} hint={hint} hintId={hintId} status={effStatus} className={className}>
      <div className={cx('ui-field__box', effStatus !== 'default' && `is-${effStatus}`, state && ['hover', 'active', 'focus', 'open'].includes(state) && `is-${state}`, isDisabled && 'is-disabled')}>
        {leadingIcon && <span className="ui-field__addon"><Icon name={leadingIcon} /></span>}
        {leadingText && <span className="ui-field__addon">{leadingText}</span>}
        {leadingAddon && <span className="ui-field__addon">{leadingAddon}</span>}
        <input
          ref={ref}
          id={inputId}
          className="ui-text-body-large ui-field__control"
          disabled={isDisabled}
          aria-invalid={effStatus === 'error' || undefined}
          aria-describedby={hint ? hintId : undefined}
          required={required}
          {...rest}
        />
        {trailingText && <span className="ui-field__addon">{trailingText}</span>}
        {trailingAddon && <span className="ui-field__addon">{trailingAddon}</span>}
        {trailingIcon && <span className="ui-field__addon"><Icon name={trailingIcon} /></span>}
      </div>
    </Field>
  );
});
