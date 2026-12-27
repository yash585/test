import { useState } from 'react';
import { cx } from '../../utils/cx';
import { Button } from '../actions/Button';
import './TimePicker.css';

/** design system `picker-option`: 64×36, radius 12; selected = primary-50 bg + primary label. */
export function PickerOption({ label, selected, onClick }: { label: string; selected?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={cx('ui-picker-opt', selected && 'is-selected', selected ? 'ui-text-body-label' : 'ui-text-body-default')} aria-pressed={selected} onClick={onClick}>{label}</button>
  );
}

export interface TimeValue { hour: number; minute: number; period?: 'AM' | 'PM' }

export interface TimePickerProps {
  /** design system menu types `time-12h` | `time-24h`. */
  format?: '12h' | '24h';
  title?: string;
  value?: TimeValue;
  onApply?: (value: TimeValue) => void;
  onCancel?: () => void;
  minuteStep?: number;
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** design system `menu` type=time-12h / time-24h: padding 16, gap 12, radius 16; 3 (or 2) columns of picker options + Cancel/Apply actions. */
export function TimePicker({ format = '12h', title = 'Select time', value, onApply, onCancel, minuteStep = 5, className }: TimePickerProps) {
  const [t, setT] = useState<TimeValue>(value ?? { hour: format === '12h' ? 9 : 9, minute: 0, period: 'AM' });
  const hours = format === '12h' ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep);
  return (
    <div className={cx('ui-time', className)}>
      <span className="ui-text-body-label">{title}</span>
      <div className="ui-time__cols">
        <div className="ui-time__col" role="listbox" aria-label="Hours">{hours.map((h) => <PickerOption key={h} label={pad(h)} selected={t.hour === h} onClick={() => setT({ ...t, hour: h })} />)}</div>
        <div className="ui-time__col" role="listbox" aria-label="Minutes">{minutes.map((m) => <PickerOption key={m} label={pad(m)} selected={t.minute === m} onClick={() => setT({ ...t, minute: m })} />)}</div>
        {format === '12h' && (
          <div className="ui-time__col ui-time__col--period" role="listbox" aria-label="Period">{(['AM', 'PM'] as const).map((p) => <PickerOption key={p} label={p} selected={t.period === p} onClick={() => setT({ ...t, period: p })} />)}</div>
        )}
      </div>
      <div className="ui-time__actions">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={() => onApply?.(t)}>Apply</Button>
      </div>
    </div>
  );
}
