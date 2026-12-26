import { useState, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Checkbox } from './Checkbox';
import { Radio } from './Radio';
import { Avatar } from '../data-display/Avatar';
import './Menu.css';

export interface MenuItem {
  value: string;
  label: ReactNode;
  icon?: string;
  /** Secondary line — used by `profile` menus (e.g. e-mail). */
  description?: ReactNode;
  /** Avatar image URL or initials for `profile` menus. */
  avatar?: { src?: string; initials?: string };
  disabled?: boolean;
  destructive?: boolean;
}

export type MenuType = 'list' | 'radio' | 'checkbox-search' | 'profile' | 'options-action';

export interface MenuProps {
  /** design system `menu` type (calendar / time menus are separate components: Calendar, TimePicker). */
  type?: MenuType;
  items: MenuItem[];
  /** Controlled selection (single value, or list for checkbox menus). */
  value?: string | string[];
  onChange?: (value: string) => void;
  /** `options-action`: pinned action row, e.g. "Add new". */
  action?: { label: ReactNode; icon?: string; onClick?: () => void };
  searchPlaceholder?: string;
  /** Renders a divider before these item values (design system `divider`). */
  dividerBefore?: string[];
  className?: string;
  width?: number | string;
}

/** design system `menu`: radius 16, 1px border, padding 8, gap 4; items 44px (56px for profile), radius 8, padding 0/12. */
export function Menu({ type = 'list', items, value, onChange, action, searchPlaceholder = 'Search', dividerBefore = [], className, width }: MenuProps) {
  const [query, setQuery] = useState('');
  const selected = Array.isArray(value) ? value : value !== undefined ? [value] : [];
  const visible = type === 'checkbox-search' ? items.filter((i) => String(i.label).toLowerCase().includes(query.toLowerCase())) : items;
  return (
    <div className={cx('ui-menu', className)} role={type === 'checkbox-search' ? 'listbox' : 'menu'} style={{ width }}>
      {type === 'checkbox-search' && (
        <div className="ui-menu__search">
          <Icon name="search" size={18} />
          <input className="ui-menu__search-input ui-text-body-large" placeholder={searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      )}
      {visible.map((item) => {
        const isSel = selected.includes(item.value);
        const row = (
          <>
            {type === 'radio' && <Radio readOnly checked={isSel} disabled={item.disabled} tabIndex={-1} />}
            {type === 'checkbox-search' && <Checkbox readOnly checked={isSel} disabled={item.disabled} tabIndex={-1} />}
            {type === 'profile' && <Avatar size="lg" type={item.avatar?.src ? 'image' : 'initials'} src={item.avatar?.src} initials={item.avatar?.initials} />}
            {type === 'list' && item.icon && <Icon name={item.icon} size={18} />}
            <span className="ui-menu__text">
              <span className={cx(type === 'profile' || (type !== 'list' && isSel) ? 'ui-text-body-large-label' : 'ui-text-body-large', 'ui-menu__label')}>{item.label}</span>
              {item.description && <span className="ui-text-caption-default ui-menu__desc">{item.description}</span>}
            </span>
          </>
        );
        return (
          <div key={item.value}>
            {dividerBefore.includes(item.value) && <div className="ui-menu__divider" role="separator" />}
            <button
              type="button"
              role={type === 'radio' ? 'menuitemradio' : type === 'checkbox-search' ? 'option' : 'menuitem'}
              aria-checked={type === 'radio' || type === 'checkbox-search' ? isSel : undefined}
              disabled={item.disabled}
              className={cx('ui-menu__item', type === 'profile' && 'is-profile', isSel && type !== 'radio' && type !== 'checkbox-search' && 'is-selected', item.destructive && 'is-destructive', type === 'profile' && isSel && 'is-selected')}
              onClick={() => onChange?.(item.value)}
            >{row}</button>
          </div>
        );
      })}
      {type === 'options-action' && action && (
        <button type="button" className="ui-menu__item is-action" onClick={action.onClick}>
          {action.icon && <Icon name={action.icon} size={18} />}
          <span className="ui-text-body-large-label ui-menu__label">{action.label}</span>
        </button>
      )}
    </div>
  );
}
