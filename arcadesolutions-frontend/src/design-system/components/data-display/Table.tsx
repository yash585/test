import { isValidElement, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { Avatar, type AvatarProps } from './Avatar';
import { Badge, type BadgeProps } from './Badge';
import { Checkbox } from '../inputs/Checkbox';
import { StarRating } from './StarRating';
import './Table.css';

/* ---- cell types (design system `table-cell` `type`) ------------------------------------------------ */
export type TableCellContent =
  | { type: 'text'; text: ReactNode }
  | { type: 'text-strong'; text: ReactNode }
  | { type: 'text-double'; text: ReactNode; sub: ReactNode }
  | { type: 'link-text'; text: ReactNode; href?: string }
  | { type: 'cta'; text: ReactNode; onClick?: () => void }
  | { type: 'profile'; name: ReactNode; avatar?: Omit<AvatarProps, 'size'> }
  | { type: 'profile-email'; name: ReactNode; email: ReactNode; avatar?: Omit<AvatarProps, 'size'> }
  | { type: 'file'; name: ReactNode; size?: ReactNode }
  | { type: 'icon-leading'; icon: string; text: ReactNode }
  | { type: 'chip'; label: ReactNode; color?: BadgeProps['color'] }
  | { type: 'rating'; value: number };

export function TableCellView({ cell }: { cell: TableCellContent }) {
  switch (cell.type) {
    case 'text': return <span className="ui-text-body-default ui-td__muted">{cell.text}</span>;
    case 'text-strong': return <span className="ui-text-body-default">{cell.text}</span>;
    case 'text-double': return <span className="ui-td__stack"><span className="ui-text-body-label">{cell.text}</span><span className="ui-text-caption-default ui-td__muted">{cell.sub}</span></span>;
    case 'link-text': return <a className="ui-text-body-label ui-td__link" href={cell.href ?? '#'}>{cell.text}</a>;
    case 'cta': return <button type="button" className="ui-text-body-label ui-td__cta" onClick={cell.onClick}>{cell.text}<Icon name="arrow-right" /></button>;
    case 'profile': return <span className="ui-td__row"><Avatar size="md" {...(cell.avatar ?? { type: 'person' })} /><span className="ui-text-body-label">{cell.name}</span></span>;
    case 'profile-email': return <span className="ui-td__row"><Avatar size="md" {...(cell.avatar ?? { type: 'person' })} /><span className="ui-td__stack"><span className="ui-text-body-label">{cell.name}</span><span className="ui-text-caption-default ui-td__muted">{cell.email}</span></span></span>;
    case 'file': return <span className="ui-td__row"><Icon name="file-text" size={18} /><span className="ui-td__stack"><span className="ui-text-body-label">{cell.name}</span>{cell.size && <span className="ui-text-caption-default ui-td__muted">{cell.size}</span>}</span></span>;
    case 'icon-leading': return <span className="ui-td__row"><span className="ui-td__muted"><Icon name={cell.icon} size={18} /></span><span className="ui-text-body-default ui-td__muted">{cell.text}</span></span>;
    case 'chip': return <Badge size="sm" color={cell.color ?? 'success'}>{cell.label}</Badge>;
    case 'rating': return <StarRating value={cell.value} />;
  }
}

export interface TableColumn<T> {
  key: string;
  /** design system `table-header-cell` content */
  header: ReactNode;
  /** Render cell — return a ReactNode or a typed `TableCellContent` */
  cell: (row: T, index: number) => ReactNode | TableCellContent;
  width?: number | string;
  align?: 'left' | 'right' | 'center';
  /** design system `icon-trailing` header (e.g. sort icon). Lucide name. */
  headerIcon?: string;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  /** design system `heading-row`: title (h4) + count + actions. */
  title?: ReactNode;
  count?: number;
  actions?: ReactNode;
  /** design system `table-header-cell` type=checkbox */
  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (keys: string[]) => void;
  className?: string;
}

// a React element also has a string `type` (e.g. 'span'), so it must be excluded before treating the value as a typed cell
const isTyped = (v: unknown): v is TableCellContent => typeof v === 'object' && v !== null && !isValidElement(v) && 'type' in (v as object) && typeof (v as { type: unknown }).type === 'string';

/** design system `table`: heading-row (54px) + header cells (gray-50, 54px) + body cells (54px, padding 12/16). */
export function Table<T>({ columns, rows, rowKey, title, count, actions, selectable, selected = [], onSelectedChange, className }: TableProps<T>) {
  const keys = rows.map(rowKey);
  const all = keys.length > 0 && keys.every((k) => selected.includes(k));
  const some = keys.some((k) => selected.includes(k));
  const toggle = (k: string) => onSelectedChange?.(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]);
  return (
    <div className={cx('ui-table', className)}>
      {(title || actions) && (
        <div className="ui-table__heading">
          <div className="ui-table__title">
            {title && <span className="ui-text-heading-h4-section-title">{title}</span>}
            {count !== undefined && <span className="ui-text-heading-h4-section-title ui-td__muted">({String(count).padStart(2, '0')})</span>}
          </div>
          {actions && <div className="ui-table__actions">{actions}</div>}
        </div>
      )}
      <div className="ui-table__scroll">
        <table className="ui-table__el">
          <thead>
            <tr>
              {selectable && <th className="ui-th ui-th--check"><Checkbox aria-label="Select all" checked={all} indeterminate={!all && some} onChange={() => onSelectedChange?.(all ? [] : keys)} /></th>}
              {columns.map((c) => (
                <th key={c.key} className="ui-th ui-text-body-label" style={{ width: c.width, textAlign: c.align }}>
                  <span className="ui-th__inner">{c.header}{c.headerIcon && <Icon name={c.headerIcon} />}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={keys[i]} className={cx('ui-tr', selected.includes(keys[i]) && 'is-selected')}>
                {selectable && <td className="ui-td ui-td--check"><Checkbox aria-label="Select row" checked={selected.includes(keys[i])} onChange={() => toggle(keys[i])} /></td>}
                {columns.map((c) => {
                  const v = c.cell(row, i);
                  return <td key={c.key} className="ui-td" style={{ textAlign: c.align }}>{isTyped(v) ? <TableCellView cell={v} /> : v}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
