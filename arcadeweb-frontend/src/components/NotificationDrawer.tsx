import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, EmptyState, Icon, NotificationItem, Tabs } from '@ds/index';
import { usePresence } from '../design-system/hooks/usePresence';
import './overlays.css';

export interface AppNotification {
  id: string;
  message: string;
  time: string;
  unread: boolean;
  tone: 'info' | 'success' | 'warning' | 'error';
  icon: string;
}

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onRead: (id: string) => void;
  onMarkAllRead: () => void;
  onViewAll: () => void;
}

/** Right-hand drawer: slides in over a dimmed page, closes with Esc, the close button or a click outside. */
export function NotificationDrawer({ open, onClose, notifications, onRead, onMarkAllRead, onViewAll }: NotificationDrawerProps) {
  const { mounted, state } = usePresence(open, 220);
  const [tab, setTab] = useState('all');
  const close = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const unread = notifications.filter((n) => n.unread);
  const visible = tab === 'unread' ? unread : notifications;

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setTab('all');
    const t = window.setTimeout(() => close.current?.focus(), 0);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); document.removeEventListener('keydown', onKey); returnFocus.current?.focus?.(); };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="overlay-scrim drawer-scrim" data-state={state} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Notifications">
        <header className="drawer__header">
          <div className="drawer__title">
            <h2 className="ui-text-heading-h4-section-title">Notifications</h2>
            <p className="ui-text-body-default">{unread.length ? `${unread.length} unread` : 'Everything is read'}</p>
          </div>
          <Button variant="tertiary" className="drawer__action" disabled={!unread.length} onClick={onMarkAllRead}>Mark all read</Button>
          <button ref={close} type="button" className="drawer__close" aria-label="Close notifications" onClick={onClose}>
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="drawer__tabs">
          <Tabs aria-label="Filter notifications" value={tab} onChange={setTab} items={[{ value: 'all', label: 'All', count: notifications.length }, { value: 'unread', label: 'Unread', count: unread.length }]} />
        </div>
        <div className="drawer__body">
          {visible.length ? (
            <ul className="drawer__list">
              {visible.map((n, i) => (
                <li key={n.id} style={{ '--i': Math.min(i, 8) } as React.CSSProperties}>
                  <NotificationItem type="system" icon={n.icon} tone={n.tone} unread={n.unread} message={n.message} time={n.time} onClick={() => onRead(n.id)} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="drawer__empty"><EmptyState size="card" scenario="all-caught-up" title="You’re all caught up" description="New alerts and updates will show up here." /></div>
          )}
        </div>
        <footer className="drawer__footer">
          <Button variant="outline" className="drawer__view" onClick={() => { onClose(); onViewAll(); }}>View all alerts</Button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
