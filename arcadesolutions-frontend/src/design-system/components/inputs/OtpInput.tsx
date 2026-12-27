import { useRef, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { FieldHint, FieldLabel, type FieldStatus } from './Field';
import './OtpInput.css';

export interface OtpInputProps {
  /** design system `length`: 4 | 6 */
  length?: 4 | 6;
  value: string;
  onChange: (value: string) => void;
  label?: ReactNode;
  hint?: ReactNode;
  status?: FieldStatus;
  disabled?: boolean;
  className?: string;
}

/** design system `otp-input` (System page): 48×48 cells, radius 12, gap 12, digit = heading/h4-section-title. */
export function OtpInput({ length = 4, value, onChange, label, hint, status = 'default', disabled, className }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = value.padEnd(length, ' ').slice(0, length).split('');
  const set = (i: number, ch: string) => {
    const next = chars.slice(); next[i] = ch || ' ';
    onChange(next.join('').replace(/\s+$/, ''));
  };
  const onKey = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !chars[i].trim() && i > 0) { refs.current[i - 1]?.focus(); }
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
  };
  const onPaste = (e: ClipboardEvent) => {
    const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, length - 1)]?.focus(); }
  };
  return (
    <div className={cx('ui-otp', className)}>
      {label && <FieldLabel disabled={disabled}>{label}</FieldLabel>}
      <div className="ui-otp__cells" onPaste={onPaste}>
        {chars.map((c, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            className={cx('ui-otp__cell ui-text-heading-h4-section-title', status !== 'default' && `is-${status}`)}
            inputMode="numeric"
            maxLength={1}
            value={c.trim()}
            disabled={disabled}
            aria-label={`Digit ${i + 1}`}
            onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(-1); set(i, d); if (d && i < length - 1) refs.current[i + 1]?.focus(); }}
            onKeyDown={onKey(i)}
          />
        ))}
      </div>
      {hint && <FieldHint status={status} disabled={disabled}>{hint}</FieldHint>}
    </div>
  );
}
