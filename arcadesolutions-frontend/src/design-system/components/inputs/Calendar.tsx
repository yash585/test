import { useState } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Calendar.css';

export type CalendarDayState = 'default' | 'today' | 'selected' | 'range-start' | 'in-range' | 'range-end' | 'outside' | 'disabled';

/** design system `calendar-day`: 40×40, radius 12. */
export function CalendarDay({ day, state = 'default', onClick }: { day: number | string; state?: CalendarDayState; onClick?: () => void }) {
  return (
    <button type="button" className={cx('ui-cal-day', `is-${state}`, state === 'default' || state === 'in-range' || state === 'outside' || state === 'disabled' ? 'ui-text-body-default' : 'ui-text-body-label')} disabled={state === 'disabled'} onClick={onClick} aria-selected={state === 'selected' || state === 'range-start' || state === 'range-end' || undefined}>
      {day}
    </button>
  );
}

export type CalendarValue = Date | null | [Date | null, Date | null];

export interface CalendarProps {
  /** design system menu types `calendar` | `calendar-range`. */
  mode?: 'single' | 'range';
  value?: CalendarValue;
  onChange?: (value: CalendarValue) => void;
  /** Month shown initially. */
  month?: Date;
  isDisabled?: (d: Date) => boolean;
  className?: string;
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** design system `menu` type=calendar / calendar-range: 344px wide, padding 16, gap 12, radius 16. Weeks start on Monday. */
export function Calendar({ mode = 'single', value, onChange, month, isDisabled, className }: CalendarProps) {
  const [view, setView] = useState(() => { const m = month ?? new Date(); return new Date(m.getFullYear(), m.getMonth(), 1); });
  const [inner, setInner] = useState<CalendarValue>(value ?? null);
  const cur: CalendarValue = value !== undefined ? value : inner;
  const today = new Date();
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(view.getFullYear(), view.getMonth(), 1 - offset);
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const [rs, re] = Array.isArray(cur) ? cur : [null, null];

  const pick = (d: Date) => {
    let next: CalendarValue;
    if (mode === 'single') next = d;
    else if (!rs || (rs && re)) next = [d, null];
    else next = d < rs ? [d, rs] : [rs, d];
    setInner(next); onChange?.(next);
  };
  const stateOf = (d: Date): CalendarDayState => {
    if (isDisabled?.(d)) return 'disabled';
    if (mode === 'single') { if (cur instanceof Date && sameDay(cur, d)) return 'selected'; }
    else {
      if (rs && sameDay(rs, d)) return 'range-start';
      if (re && sameDay(re, d)) return 'range-end';
      if (rs && re && d > rs && d < re) return 'in-range';
    }
    if (d.getMonth() !== view.getMonth()) return 'outside';
    if (sameDay(d, today)) return 'today';
    return 'default';
  };
  const title = view.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const shift = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  return (
    <div className={cx('ui-cal', className)}>
      <div className="ui-cal__header">
        <button type="button" className="ui-cal__nav" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="chevron-left" /></button>
        <span className="ui-text-body-label ui-cal__title" aria-live="polite">{title}</span>
        <button type="button" className="ui-cal__nav" aria-label="Next month" onClick={() => shift(1)}><Icon name="chevron-right" /></button>
      </div>
      <div className="ui-cal__weekdays">{WEEKDAYS.map((w) => <span key={w} className="ui-text-caption-label ui-cal__wd">{w}</span>)}</div>
      <div className="ui-cal__grid" role="grid">
        {days.map((d) => <CalendarDay key={d.toISOString()} day={d.getDate()} state={stateOf(d)} onClick={() => pick(d)} />)}
      </div>
    </div>
  );
}
