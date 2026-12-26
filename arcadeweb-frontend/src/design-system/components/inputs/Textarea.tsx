import { forwardRef, useId, useState, type ChangeEvent, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { cx } from '../../utils/cx';
import { Field, type FieldState, type FieldStatus } from './Field';
import './Textarea.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  hint?: ReactNode;
  optional?: boolean;
  status?: FieldStatus;
  state?: FieldState;
  /** Word limit shown in the meta row as "n / max words" (design system textarea). */
  maxWords?: number;
}

const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

/** design system `textarea` (System page): box 120px min-height, pad 12/16, meta row with hint + word count. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, optional, required, status = 'default', state, maxWords, disabled, id, className, value, defaultValue, onChange, ...rest },
  ref,
) {
  const uid = useId();
  const tid = id ?? uid;
  const [inner, setInner] = useState(String(defaultValue ?? ''));
  const current = value !== undefined ? String(value) : inner;
  const effStatus: FieldStatus = state === 'success' || state === 'warning' || state === 'error' ? state : status;
  const isDisabled = disabled || state === 'disabled';
  const handle = (e: ChangeEvent<HTMLTextAreaElement>) => { setInner(e.target.value); onChange?.(e); };
  return (
    <Field label={label} htmlFor={tid} required={required} optional={optional} disabled={isDisabled} className={className}>
      <div className={cx('ui-field__box ui-textarea__box', effStatus !== 'default' && `is-${effStatus}`, state && ['hover', 'active', 'focus'].includes(state) && `is-${state}`, isDisabled && 'is-disabled')}>
        <textarea ref={ref} id={tid} className="ui-text-body-large ui-field__control ui-textarea__control" disabled={isDisabled} value={current} onChange={handle} required={required} {...rest} />
      </div>
      {(hint || maxWords) && (
        <div className="ui-textarea__meta">
          {hint && <span className={cx('ui-text-caption-default ui-field__hint', `is-${effStatus}`, isDisabled && 'is-disabled')}>{hint}</span>}
          {maxWords && <span className={cx('ui-text-caption-default ui-field__hint', isDisabled && 'is-disabled')} style={{ marginLeft: 'auto' }}>{wordCount(current)} / {maxWords} words</span>}
        </div>
      )}
    </Field>
  );
});
