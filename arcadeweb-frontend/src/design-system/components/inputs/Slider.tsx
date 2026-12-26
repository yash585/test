import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './Slider.css';

export interface SliderProps {
  /** design system `type`: single | range */
  type?: 'single' | 'range';
  /** single: number, range: [start, end] */
  value?: number | [number, number];
  defaultValue?: number | [number, number];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** design system `size`: md (34px, desktop) | lg (44px, mobile) */
  size?: 'md' | 'lg';
  /** Show the value tooltip above the active thumb (design system `tooltip` layer). */
  showTooltip?: boolean;
  formatValue?: (n: number) => string;
  onChange?: (value: number | [number, number]) => void;
  'aria-label'?: string;
  className?: string;
}

/** design system `slider`: md 6px track / 18px knob, lg 8px / 24px; 2px knob ring, hover halo @16%, 2px focus ring. */
export function Slider({
  type = 'single', value, defaultValue, min = 0, max = 100, step = 1, disabled, size = 'md', showTooltip, formatValue = (n) => `${n}`, onChange, className, ...aria
}: SliderProps) {
  const init: [number, number] = type === 'range'
    ? ((defaultValue as [number, number]) ?? [min, (min + max) / 2])
    : [min, (defaultValue as number) ?? min];
  const [inner, setInner] = useState<[number, number]>(init);
  const cur: [number, number] = value === undefined ? inner : type === 'range' ? (value as [number, number]) : [min, value as number];
  const [active, setActive] = useState<0 | 1 | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const pct = (n: number) => ((n - min) / (max - min)) * 100;

  const emit = useCallback((next: [number, number]) => {
    setInner(next);
    onChange?.(type === 'range' ? next : next[1]);
  }, [onChange, type]);

  const snap = (n: number) => Math.min(max, Math.max(min, Math.round((n - min) / step) * step + min));
  const setThumb = (which: 0 | 1, n: number) => {
    const next: [number, number] = [...cur];
    next[which] = snap(n);
    if (type === 'range') { if (which === 0) next[0] = Math.min(next[0], next[1]); else next[1] = Math.max(next[1], next[0]); }
    emit(next);
  };
  const fromPointer = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    return min + ((e.clientX - r.left) / r.width) * (max - min);
  };
  const onDown = (which?: 0 | 1) => (e: PointerEvent) => {
    if (disabled) return;
    const n = fromPointer(e);
    const w: 0 | 1 = which ?? (type === 'range' ? (Math.abs(n - cur[0]) < Math.abs(n - cur[1]) ? 0 : 1) : 1);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setActive(w); setThumb(w, n);
  };
  const onMove = (e: PointerEvent) => { if (active !== null && !disabled) setThumb(active, fromPointer(e)); };
  const onKey = (which: 0 | 1) => (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : e.key === 'Home' ? -Infinity : e.key === 'End' ? Infinity : 0;
    if (d) { e.preventDefault(); setThumb(which, d === Infinity ? max : d === -Infinity ? min : cur[which] + d); }
  };
  const left = type === 'range' ? pct(cur[0]) : 0;
  const thumbs: (0 | 1)[] = type === 'range' ? [0, 1] : [1];
  return (
    <div className={cx('ui-slider', size === 'lg' && 'ui-slider--lg', disabled && 'is-disabled', className)} onPointerMove={onMove} onPointerUp={() => setActive(null)}>
      <div className="ui-slider__track" ref={track} onPointerDown={onDown()}>
        <div className="ui-slider__fill" style={{ left: `${left}%`, width: `${pct(cur[1]) - left}%` }} />
        {thumbs.map((w) => (
          <div key={w} className={cx('ui-slider__thumb', active === w && 'is-active')} style={{ left: `${pct(cur[w])}%` }}>
            <button type="button" role="slider" disabled={disabled} className="ui-slider__knob" aria-valuemin={min} aria-valuemax={max} aria-valuenow={cur[w]}
              aria-label={aria['aria-label'] ? (type === 'range' ? `${aria['aria-label']} ${w === 0 ? 'start' : 'end'}` : aria['aria-label']) : undefined}
              onPointerDown={(e) => { e.stopPropagation(); onDown(w)(e); }} onKeyDown={onKey(w)} />
            {showTooltip && <span className="ui-slider__tooltip ui-text-body-label">{formatValue(cur[w])}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export interface SliderFieldProps extends SliderProps {
  label?: ReactNode;
  /** Right-aligned value text (design system shows e.g. "50%"). */
  valueLabel?: ReactNode;
  helper?: ReactNode;
}

/** design system `slider-field`: header (label + value), slider, min/max ends, optional helper. */
export function SliderField({ label, valueLabel, helper, min = 0, max = 100, formatValue, ...slider }: SliderFieldProps) {
  const [v, setV] = useState(slider.defaultValue ?? min);
  const current = slider.value ?? v;
  const text = valueLabel ?? (Array.isArray(current) ? `${current[0]} – ${current[1]}` : (formatValue ?? ((n: number) => `${n}%`))(current));
  return (
    <div className="ui-slider-field">
      <div className="ui-slider-field__header">
        <span className="ui-text-body-label">{label}</span>
        <span className="ui-text-body-label ui-slider-field__value">{text}</span>
      </div>
      <Slider {...slider} min={min} max={max} onChange={(n) => { setV(n); slider.onChange?.(n); }} />
      <div className="ui-slider-field__ends ui-text-caption-default"><span>{min}</span><span>{max}</span></div>
      {helper && <p className="ui-text-caption-default ui-slider-field__helper">{helper}</p>}
    </div>
  );
}
