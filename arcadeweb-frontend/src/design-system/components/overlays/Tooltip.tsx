import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode, cloneElement } from 'react';
import { usePresence } from '../../hooks/usePresence';
import { cx } from '../../utils/cx';
import './Tooltip.css';

export type TooltipArrow = 'none' | 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center' | 'top-left' | 'top-right' | 'left' | 'right';

export interface TooltipBubbleProps {
  /** design system `tone`: primary | dark */
  tone?: 'primary' | 'dark';
  /** design system `content`: simple (one line) | rich (title + description). */
  content?: 'simple' | 'rich';
  /** design system `arrow` */
  arrow?: TooltipArrow;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
}

/** Static tooltip surface — design system `tooltip` (radius 8, shadow 0 2 8 @12%, rich width 280). */
export function TooltipBubble({ tone = 'primary', content = 'simple', arrow = 'none', title, description, className }: TooltipBubbleProps) {
  const side = arrow.startsWith('bottom') ? 'bottom' : arrow.startsWith('top') ? 'top' : arrow === 'left' || arrow === 'right' ? arrow : null;
  const align = arrow.endsWith('left') ? 'start' : arrow.endsWith('right') ? 'end' : 'center';
  return (
    <div role="tooltip" className={cx('ui-tooltip', `ui-tooltip--${tone}`, `ui-tooltip--${content}`, side && `has-arrow-${side}`, className)} data-align={align}>
      {side === 'top' && <span className="ui-tooltip__arrow ui-tooltip__arrow--top" />}
      <div className="ui-tooltip__body">
        <span className="ui-text-body-label ui-tooltip__title">{title}</span>
        {content === 'rich' && description && <span className="ui-text-body-default ui-tooltip__desc">{description}</span>}
      </div>
      {side === 'bottom' && <span className="ui-tooltip__arrow ui-tooltip__arrow--bottom" />}
      {side === 'left' && <span className="ui-tooltip__arrow ui-tooltip__arrow--left" />}
      {side === 'right' && <span className="ui-tooltip__arrow ui-tooltip__arrow--right" />}
    </div>
  );
}

export interface TooltipProps extends Omit<TooltipBubbleProps, 'arrow'> {
  /** Where the bubble appears relative to the trigger. */
  placement?: 'top' | 'bottom' | 'left' | 'right';
  children: ReactElement<{ 'aria-describedby'?: string; onMouseEnter?: () => void; onMouseLeave?: () => void; onFocus?: () => void; onBlur?: () => void }>;
}

/** Shared across all tooltips: once one has been shown, neighbours open instantly (no delay, no animation). */
const warm = { until: 0, open: 0 };
const OPEN_DELAY = 300;
const WARM_WINDOW = 400;

/** Hover / focus tooltip around any focusable element. Delays the first one, then skips delay + animation for adjacent ones. */
export function Tooltip({ placement = 'top', children, ...bubble }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  const { mounted, state } = usePresence(open, 110);
  const arrow: TooltipArrow = placement === 'top' ? 'bottom-center' : placement === 'bottom' ? 'top-center' : placement === 'left' ? 'right' : 'left';

  const show = (immediate: boolean) => {
    clearTimeout(timer.current);
    const isWarm = Date.now() < warm.until || warm.open > 0;
    if (immediate || isWarm) { setInstant(isWarm); warm.open += 1; setOpen(true); return; }
    timer.current = setTimeout(() => { setInstant(false); warm.open += 1; setOpen(true); }, OPEN_DELAY);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setOpen((o) => { if (o) { warm.open = Math.max(0, warm.open - 1); warm.until = Date.now() + WARM_WINDOW; } return false; });
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <span className="ui-tooltip-wrap" onMouseEnter={() => show(false)} onMouseLeave={hide} onFocus={() => show(true)} onBlur={hide} onKeyDown={(e) => { if (e.key === 'Escape') hide(); }}>
      {cloneElement(children, { 'aria-describedby': open ? id : undefined })}
      {mounted && <span id={id} className={cx('ui-tooltip-pos', `is-${placement}`)} data-state={state} data-instant={instant || undefined}><TooltipBubble {...bubble} arrow={arrow} /></span>}
    </span>
  );
}
