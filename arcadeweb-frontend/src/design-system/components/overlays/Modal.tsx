import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Button } from '../actions/Button';
import { FeaturedIcon, MODAL_RINGS, Rings, TONE_ICON, type FeaturedTone } from '../feedback/FeaturedIcon';
import { Radio } from '../inputs/Radio';
import { usePresence } from '../../hooks/usePresence';
import './Modal.css';

export type ModalTone = FeaturedTone | 'destructive';

export interface ModalAction { label: ReactNode; onClick?: () => void; loading?: boolean; disabled?: boolean }

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** design system modal `type`: success | info | warning | destructive | error | form | progress … → drives icon + primary button colour. */
  tone?: ModalTone;
  icon?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Body slot between text and actions (form fields, options, progress …). */
  children?: ReactNode;
  primary?: ModalAction;
  secondary?: ModalAction;
  /** Modal width in px. design system: 400 default, 480 for forms. */
  width?: number;
  /** Render inline instead of in a portal with a scrim (for documentation). */
  inline?: boolean;
  className?: string;
}

/** design system `modal` (System page): padding 24, gap 24, radius 24, shadow 0 16 40 @12%, 44px featured icon, title = heading/h3, 32px close. */
export function Modal({ open, onClose, tone = 'info', icon, title, description, children, primary, secondary, width = 400, inline, className }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || inline) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus(); };
  }, [open, onClose, inline]);
  const { mounted, state } = usePresence(open, 140);
  if (!mounted && !inline) return null;
  if (inline && !open) return null;
  const t: FeaturedTone = tone === 'destructive' ? 'error' : tone;
  const ico = icon ?? (tone === 'destructive' ? 'trash-2' : TONE_ICON[t]);
  const surface = (
    <div ref={panel} role="dialog" aria-modal="true" tabIndex={-1} className={cx('ui-modal', `ui-modal--${t}`, className)} style={{ width }} data-state={inline ? 'open' : state}>
      <Rings {...MODAL_RINGS} />
      <FeaturedIcon tone={t} icon={ico} size={44} />
      <div className="ui-modal__text">
        <h2 className="ui-text-heading-h3-page-title">{title}</h2>
        {description && <p className="ui-text-body-default ui-modal__desc">{description}</p>}
      </div>
      {children}
      {(primary || secondary) && (
        <div className="ui-modal__actions">
          {secondary && <Button variant="outline" onClick={secondary.onClick} disabled={secondary.disabled} loading={secondary.loading}>{secondary.label}</Button>}
          {primary && <Button variant={tone === 'destructive' ? 'destructive' : 'primary'} onClick={primary.onClick} disabled={primary.disabled} loading={primary.loading}>{primary.label}</Button>}
        </div>
      )}
      <button type="button" className="ui-modal__close" aria-label="Close" onClick={onClose}><Icon name="x" size={18} /></button>
    </div>
  );
  if (inline) return surface;
  return createPortal(<div className="ui-modal-scrim" data-state={state} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>{surface}</div>, document.body);
}

/** design system `modal-row`: label + value, emphasis default | total. */
export function ModalRow({ label, value, emphasis = 'default' }: { label: ReactNode; value: ReactNode; emphasis?: 'default' | 'total' }) {
  return (
    <div className={cx('ui-modal-row', emphasis === 'total' && 'is-total')}>
      <span className={emphasis === 'total' ? 'ui-text-body-label' : 'ui-text-body-default ui-modal-row__label'}>{label}</span>
      <span className={emphasis === 'total' ? 'ui-text-body-large-label' : 'ui-text-body-label'}>{value}</span>
    </div>
  );
}

/** design system `modal-option`: selectable radio card, radius 8, selected = info-subtle fill + primary border. */
export function ModalOption({ label, meta, selected, onSelect, name }: { label: ReactNode; meta?: ReactNode; selected?: boolean; onSelect?: () => void; name?: string }) {
  return (
    <label className={cx('ui-modal-option', selected && 'is-selected')}>
      <Radio name={name} checked={!!selected} onChange={onSelect} />
      <span className="ui-modal-option__text">
        <span className="ui-text-body-label">{label}</span>
        {meta && <span className="ui-text-caption-default ui-modal-option__meta">{meta}</span>}
      </span>
    </label>
  );
}
