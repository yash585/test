import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './Field.css';

export type FieldStatus = 'default' | 'success' | 'warning' | 'error';
/** Visual state override — handy for documentation; real hover/focus/disabled come from the browser. */
export type FieldState = 'default' | 'filled' | 'hover' | 'active' | 'focus' | 'disabled' | 'success' | 'warning' | 'error' | 'open';

/** design system `field-required`: type = required | optional | none, rendered inside the label row. */
export function FieldLabel({ htmlFor, children, required, optional, disabled }: { htmlFor?: string; children: ReactNode; required?: boolean; optional?: boolean; disabled?: boolean }) {
  return (
    <div className="ui-field__label-row">
      <label htmlFor={htmlFor} className={cx('ui-text-body-label ui-field__label', disabled && 'is-disabled')}>{children}</label>
      {required && <span className="ui-text-caption-default ui-field__required" aria-hidden>*</span>}
      {optional && !required && <span className="ui-text-caption-default ui-field__optional">(optional)</span>}
    </div>
  );
}

export function FieldHint({ id, status = 'default', disabled, children }: { id?: string; status?: FieldStatus; disabled?: boolean; children: ReactNode }) {
  return <p id={id} className={cx('ui-text-caption-default ui-field__hint', `is-${status}`, disabled && 'is-disabled')}>{children}</p>;
}

/** Shared wrapper: label row + stack(box, hint). */
export function Field({ label, htmlFor, required, optional, disabled, hint, hintId, status = 'default', children, className }: {
  label?: ReactNode; htmlFor?: string; required?: boolean; optional?: boolean; disabled?: boolean; hint?: ReactNode; hintId?: string; status?: FieldStatus; children: ReactNode; className?: string;
}) {
  return (
    <div className={cx('ui-field', className)}>
      {label && <FieldLabel htmlFor={htmlFor} required={required} optional={optional} disabled={disabled}>{label}</FieldLabel>}
      <div className="ui-field__stack">
        {children}
        {hint && <FieldHint id={hintId} status={status} disabled={disabled}>{hint}</FieldHint>}
      </div>
    </div>
  );
}
