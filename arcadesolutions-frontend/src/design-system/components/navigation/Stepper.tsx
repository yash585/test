import { Fragment, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Stepper.css';

export type StepState = 'done' | 'current' | 'upcoming' | 'error';

export interface StepperStepProps { state?: StepState; index?: number; label?: ReactNode; /** md = 24px badge (desktop); sm = 18px badge (mobile dots). */ size?: 'md' | 'sm'; showLabel?: boolean }

/** design system `stepper-step`: md = 24px badge, sm = 18px badge (12px icons); label = body/label. */
export function StepperStep({ state = 'upcoming', index = 1, label, size = 'md', showLabel = true }: StepperStepProps) {
  return (
    <span className={cx('ui-step', `is-${state}`, size === 'sm' && 'is-sm')} aria-current={state === 'current' ? 'step' : undefined}>
      <span className="ui-step__badge">
        {state === 'done' ? <Icon name="check" size={size === 'sm' ? 12 : 18} /> : state === 'error' ? <Icon name="x" size={size === 'sm' ? 12 : 18} /> : <span className="ui-text-caption-label">{index}</span>}
      </span>
      {showLabel && label !== undefined && <span className="ui-text-body-label ui-step__label">{label}</span>}
    </span>
  );
}

export interface StepperProps {
  steps: { label: ReactNode; error?: boolean }[];
  /** 1-based current step (design system `current`). */
  current: number;
  className?: string;
}

/** design system `stepper` (horizontal): steps joined by 16px 1px connectors; done connectors use primary. */
export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol className={cx('ui-stepper-h', className)}>
      {steps.map((s, i) => {
        const n = i + 1;
        const state: StepState = s.error ? 'error' : n < current ? 'done' : n === current ? 'current' : 'upcoming';
        return (
          <Fragment key={i}>
            {i > 0 && <li aria-hidden className={cx('ui-stepper-h__line', n <= current && 'is-done')} />}
            <li><StepperStep state={state} index={n} label={s.label} /></li>
          </Fragment>
        );
      })}
    </ol>
  );
}
