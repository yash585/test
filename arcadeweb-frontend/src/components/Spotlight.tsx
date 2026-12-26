import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@ds/index';
import { usePresence } from '../design-system/hooks/usePresence';
import './overlays.css';

export interface SpotlightItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: string;
  onSelect: () => void;
}

interface SpotlightProps {
  open: boolean;
  onClose: () => void;
  items: SpotlightItem[];
}

/** Centered command palette: opened from the navbar or with Cmd/Ctrl + K. Arrow keys move, Enter selects, Esc closes. */
export function Spotlight({ open, onClose, items }: SpotlightProps) {
  const { mounted, state } = usePresence(open, 160);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((item) => `${item.label} ${item.hint ?? ''} ${item.group}`.toLowerCase().includes(q)) : items;
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setIndex(0);
    const t = window.setTimeout(() => input.current?.focus(), 0);
    return () => { window.clearTimeout(t); returnFocus.current?.focus?.(); };
  }, [open]);

  useEffect(() => { setIndex(0); }, [query]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [index, results]);

  if (!mounted) return null;

  const choose = (item: SpotlightItem | undefined) => { if (!item) return; onClose(); item.onSelect(); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => (results.length ? (i + 1) % results.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[index]); }
    else if (e.key === 'Tab') { e.preventDefault(); input.current?.focus(); }
  };

  let flat = -1;
  const groups = results.reduce<{ name: string; items: { item: SpotlightItem; i: number }[] }[]>((acc, item) => {
    flat += 1;
    const g = acc.find((x) => x.name === item.group) ?? (acc.push({ name: item.group, items: [] }), acc[acc.length - 1]);
    g.items.push({ item, i: flat });
    return acc;
  }, []);

  return createPortal(
    <div className="overlay-scrim spotlight-scrim" data-state={state} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="spotlight" role="dialog" aria-modal="true" aria-label="Search" onKeyDown={onKeyDown}>
        <div className="spotlight__search">
          <Icon name="search" size={18} />
          <input
            ref={input}
            className="ui-text-body-large"
            role="combobox"
            aria-expanded="true"
            aria-controls="spotlight-results"
            aria-activedescendant={results[index] ? `spotlight-${results[index].id}` : undefined}
            placeholder="Search pages, sites and readings"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="ui-text-caption-label">ESC</kbd>
        </div>
        <div className="spotlight__results" id="spotlight-results" role="listbox" ref={list}>
          {groups.map((group) => (
            <div key={group.name} role="group" aria-label={group.name}>
              <p className="ui-text-overline-section-label spotlight__group">{group.name}</p>
              {group.items.map(({ item, i }) => (
                <button
                  key={item.id}
                  id={`spotlight-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={i === index}
                  className="spotlight__item"
                  style={{ '--i': Math.min(i, 8) } as React.CSSProperties}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => choose(item)}
                >
                  <Icon name={item.icon} size={18} />
                  <span className="ui-text-body-default spotlight__label">{item.label}</span>
                  {item.hint && <span className="ui-text-body-default spotlight__hint">{item.hint}</span>}
                </button>
              ))}
            </div>
          ))}
          {!results.length && <p className="ui-text-body-default spotlight__empty">No results for “{query}”</p>}
        </div>
        <div className="spotlight__footer ui-text-caption-default">
          <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
