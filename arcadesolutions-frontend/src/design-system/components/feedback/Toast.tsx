import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePresence } from '../../hooks/usePresence';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Avatar, type AvatarProps } from '../data-display/Avatar';
import { ProgressBar } from '../data-display/ProgressBar';
import { FeaturedIcon, Rings, TOAST_RINGS, TONE_ICON, type FeaturedTone } from './FeaturedIcon';
import './Toast.css';

export interface ToastProps {
  /** design system `type`: default | success | info | warning | error | progress | person */
  type?: FeaturedTone | 'progress' | 'person';
  title: ReactNode;
  message?: ReactNode;
  icon?: string;
  /** `progress` type — 0–100. */
  progress?: number;
  /** `person` type — avatar shown instead of the featured icon. */
  avatar?: Omit<AvatarProps, 'size'>;
  actions?: ReactNode;
  onClose?: () => void;
  className?: string;
}

/** design system `toast` (System page): 360px (370 mobile), padding 16, gap 12, radius 16, shadow 0 12 24 −4 @10%, 40px featured icon. */
export function Toast({ type = 'default', title, message, icon, progress, avatar, actions, onClose, className }: ToastProps) {
  const tone: FeaturedTone = type === 'progress' ? 'info' : type === 'person' ? 'default' : type;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={cx('ui-toast', `ui-toast--${tone}`, className)}>
      <Rings {...TOAST_RINGS} />
      {type === 'person' ? <Avatar size="lg" {...(avatar ?? { type: 'person' })} /> : <FeaturedIcon tone={tone} size={40} icon={icon ?? (type === 'progress' ? 'upload' : TONE_ICON[tone])} />}
      <div className="ui-toast__content">
        <span className="ui-text-body-label">{title}</span>
        {message && <span className="ui-text-body-default ui-toast__message">{message}</span>}
        {type === 'progress' && <div className="ui-toast__progress"><ProgressBar value={progress ?? 0} /></div>}
        {actions && <div className="ui-toast__actions">{actions}</div>}
      </div>
      {onClose && <button type="button" className="ui-toast__close" aria-label="Dismiss" onClick={onClose}><Icon name="x" /></button>}
    </div>
  );
}

/* ---- imperative API -------------------------------------------------------------------------- */
type ToastInput = Omit<ToastProps, 'onClose'> & { duration?: number };
interface Item extends ToastInput { id: number }
const Ctx = createContext<{ show: (t: ToastInput) => number; dismiss: (id: number) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const show = useCallback((t: ToastInput) => { const id = ++seq.current; setItems((l) => [...l, { ...t, id }]); return id; }, []);
  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="ui-toast-region" aria-live="polite">
        {items.map((t) => <AutoToast key={t.id} item={t} onDone={() => dismiss(t.id)} />)}
      </div>
    </Ctx.Provider>
  );
}

const EXIT_MS = 140;

function AutoToast({ item, onDone }: { item: Item; onDone: () => void }) {
  const { duration = 5000, id: _id, ...props } = item;
  const [open, setOpen] = useState(true);
  const { state } = usePresence(open, EXIT_MS);
  const close = useCallback(() => { setOpen(false); setTimeout(onDone, EXIT_MS); }, [onDone]);
  useEffect(() => {
    if (!duration || item.type === 'progress') return;
    // pause the timer while the tab is hidden (nobody is there to read it)
    let remaining = duration; let started = Date.now(); let t = setTimeout(close, remaining);
    const vis = () => {
      if (document.hidden) { clearTimeout(t); remaining -= Date.now() - started; }
      else { started = Date.now(); t = setTimeout(close, Math.max(remaining, 800)); }
    };
    document.addEventListener('visibilitychange', vis);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', vis); };
  }, [duration, item.type, close]);
  return <div className="ui-toast-wrap" data-state={state}><Toast {...props} onClose={close} /></div>;
}

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast must be used inside <ToastProvider>');
  return c;
}
