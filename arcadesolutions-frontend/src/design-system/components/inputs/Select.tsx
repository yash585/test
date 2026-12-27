import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { useDismiss } from '../../hooks/useClickOutside';
import { usePresence } from '../../hooks/usePresence';
import { Icon } from '../../icons/Icon';
import { Field, type FieldState, type FieldStatus } from './Field';
import { Menu, type MenuItem } from './Menu';
import { Tag } from '../data-display/Tag';
import './Select.css';

export type SelectType = 'single' | 'multi' | 'search';

export interface SelectProps {
  /** design system `type`: single | multi | search */
  type?: SelectType;
  options: MenuItem[];
  value?: string | string[];
  defaultValue?: string | string[];
  onChange?: (value: string | string[]) => void;
  label?: ReactNode;
  placeholder?: string;
  hint?: ReactNode;
  optional?: boolean;
  required?: boolean;
  disabled?: boolean;
  status?: FieldStatus;
  /** Force a visual state (docs). Select adds `empty` (search with no results). */
  state?: FieldState | 'empty';
  /** design system `show-leading-icon` / `leading-icon` (Lucide name) — single only. */
  leadingIcon?: string;
  /** design system `empty-title` / `empty-text` for the search "empty" state. */
  emptyTitle?: ReactNode;
  emptyText?: ReactNode;
  className?: string;
}

/**
 * design system `select`.
 * single: field padding 10/16, hug height (40) · multi: padding 4/12 with 26px tags, wrapping · search: fixed 40px, padding 0/16,
 * 20px search icon + clear (x) when filled. The menu opens 2px below the field (design system menu `y=64` in an 82px component).
 */
export function Select({
  type = 'single', options, value, defaultValue, onChange, label, placeholder = 'Select option', hint, optional, required, disabled, status = 'default', state,
  leadingIcon, emptyTitle = 'No results found', emptyText = 'Check the spelling or try a different term.', className,
}: SelectProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState<string | string[]>(defaultValue ?? (type === 'multi' ? [] : ''));
  const [query, setQuery] = useState('');
  const current = value !== undefined ? value : inner;
  const selected = Array.isArray(current) ? current : current ? [current] : [];
  useDismiss(root, open, () => { setOpen(false); setQuery(''); });

  const effStatus: FieldStatus = state === 'success' || state === 'warning' || state === 'error' ? state : status;
  const isDisabled = disabled || state === 'disabled';
  const isOpen = open || state === 'open' || state === 'empty';
  const { mounted, state: pstate } = usePresence(isOpen && !isDisabled, 120);
  // keep the popover inside the viewport: when the trigger sits near the right edge the menu opens right-aligned instead of overflowing the page
  const [alignEnd, setAlignEnd] = useState(false);
  useLayoutEffect(() => {
    if (!mounted || !root.current) return;
    const r = root.current.getBoundingClientRect();
    setAlignEnd(r.left + Math.max(r.width, 240) > document.documentElement.clientWidth - 8);
  }, [mounted]);

  const commit = (v: string | string[]) => { setInner(v); onChange?.(v); };
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label;
  const pick = (v: string) => {
    if (type === 'multi') commit(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
    else { commit(v); setOpen(false); setQuery(''); }
  };
  const filtered = type === 'search' ? options.filter((o) => String(o.label).toLowerCase().includes(query.toLowerCase())) : options;
  const hasAvatars = options.some((o) => o.avatar);
  const menuType = type === 'multi' ? 'checkbox-search' : hasAvatars ? 'profile' : 'list';
  const showEmpty = state === 'empty' || (isOpen && filtered.length === 0);

  const boxCls = cx(
    'ui-field__box ui-select__box', `ui-select__box--${type}`, effStatus !== 'default' && `is-${effStatus}`, isOpen && 'is-open',
    state === 'focus' && 'is-focus', state === 'hover' && 'is-hover', isDisabled && 'is-disabled',
  );
  const chevron = <span className={cx('ui-field__addon ui-select__chevron', isOpen && 'is-open')}><Icon name="chevron-down" /></span>;

  return (
    <div className={cx('ui-select', className)} ref={root}>
      <Field label={label} htmlFor={uid} optional={optional} required={required} disabled={isDisabled} hint={hint} status={effStatus} className={type === 'single' ? undefined : 'ui-field--center'}>
        <div className="ui-select__anchor">
          {type === 'single' && (
            <div className={boxCls} onClick={() => !isDisabled && setOpen((o) => !o)}>
              {leadingIcon && <span className="ui-field__addon"><Icon name={leadingIcon} /></span>}
              <button id={uid} type="button" disabled={isDisabled} className="ui-select__trigger ui-text-body-large" aria-haspopup="listbox" aria-expanded={isOpen}>
                {selected.length === 0 ? <span className="ui-select__placeholder">{placeholder}</span> : <span className="ui-select__value">{labelOf(selected[0])}</span>}
              </button>
              {chevron}
            </div>
          )}
          {type === 'multi' && (
            <div className={boxCls} onClick={() => !isDisabled && setOpen((o) => !o)}>
              <div className="ui-select__tags">
                {selected.length === 0 && <button id={uid} type="button" disabled={isDisabled} className="ui-select__trigger ui-select__placeholder ui-text-body-large" aria-haspopup="listbox" aria-expanded={isOpen}>{placeholder}</button>}
                {selected.map((v) => <Tag key={v} disabled={isDisabled} onRemove={() => commit(selected.filter((x) => x !== v))}>{labelOf(v)}</Tag>)}
              </div>
              {chevron}
            </div>
          )}
          {type === 'search' && (
            <div className={boxCls} onClick={() => { if (!isDisabled) { setOpen(true); input.current?.focus(); } }}>
              <span className="ui-field__addon"><Icon name="search" size={18} /></span>
              <input
                id={uid} ref={input} className="ui-text-body-large ui-field__control" disabled={isDisabled} role="combobox" aria-expanded={isOpen} aria-autocomplete="list"
                placeholder={placeholder} value={open ? query : selected.length ? String(labelOf(selected[0]) ?? '') : ''}
                onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              />
              {selected.length > 0 && !isDisabled && (
                <button type="button" className="ui-select__clear ui-field__addon" aria-label="Clear" onClick={(e) => { e.stopPropagation(); commit(''); setQuery(''); }}><Icon name="x" /></button>
              )}
              {chevron}
            </div>
          )}
          {mounted && !isDisabled && (
            showEmpty ? (
              <div className={cx('ui-select__popover ui-select__empty', alignEnd && 'is-end')} data-state={pstate}>
                <span className="ui-text-body-label">{emptyTitle}</span>
                <span className="ui-text-caption-default ui-select__empty-text">{emptyText}</span>
              </div>
            ) : (
              <div className={cx('ui-select__popover', alignEnd && 'is-end')} data-state={pstate}>
                <Menu type={menuType} items={filtered} value={selected} onChange={pick} width="100%" />
              </div>
            )
          )}
        </div>
      </Field>
    </div>
  );
}
