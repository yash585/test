import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './Avatar.css';

export type AvatarType = 'image' | 'initials' | 'person' | 'company';
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type AvatarStatusValue = 'online' | 'away' | 'busy' | 'offline';

/** design system sizes: xs 20, sm 24, md 32, lg 40, xl 48, 2xl 64. Status dot: 8, 8, 10, 12, 12, 16. */
const PX: Record<AvatarSize, number> = { xs: 20, sm: 24, md: 32, lg: 40, xl: 48, '2xl': 64 };
const STATUS_PX: Record<AvatarSize, number> = { xs: 8, sm: 8, md: 10, lg: 12, xl: 12, '2xl': 16 };
/** Initials text style per size (design system). */
const INITIALS_CLASS: Record<AvatarSize, string> = {
  xs: 'ui-text-micro-strong', sm: 'ui-text-micro-strong', md: 'ui-text-caption-strong',
  lg: 'ui-text-heading-h5-item-title', xl: 'ui-text-heading-h4-section-title', '2xl': 'ui-text-heading-h2-modal-title',
};

export interface AvatarProps {
  type?: AvatarType;
  size?: AvatarSize;
  /** design system `shape`: circle (radius 9999) | rounded (radius 8). */
  shape?: 'circle' | 'rounded';
  src?: string;
  alt?: string;
  initials?: string;
  /** design system `show-status` + `avatar-status` status. */
  status?: AvatarStatusValue;
  className?: string;
  style?: CSSProperties;
}

/** Status dot — design system `avatar-status` (12×12, 2px outside white stroke). */
export function AvatarStatus({ status, size = 12 }: { status: AvatarStatusValue; size?: number }) {
  return <span className={cx('ui-avatar-status', `is-${status}`)} style={{ width: size, height: size }} role="img" aria-label={status} />;
}

function Illustration({ type, px }: { type: 'person' | 'company'; px: number }) {
  if (type === 'person') {
    // design system md(32): Head 14 @ (9,3), Shoulders 26 @ (3,19) — scaled from that ratio
    return (
      <svg width={px} height={px} viewBox="0 0 32 32" aria-hidden>
        <circle cx={16} cy={10} r={7} className="ui-avatar__ill" />
        <circle cx={16} cy={32} r={13} className="ui-avatar__ill" />
      </svg>
    );
  }
  // design system md(32): Tower 12×29 @ (8,7), Side 8×22 @ (18,15), 11 windows 2×2
  const win: [number, number][] = [[10.31,10.31],[15.1,10.31],[10.31,14.73],[15.1,14.73],[10.31,19.15],[15.1,19.15],[10.31,23.57],[15.1,23.57],[20.99,17.68],[20.99,22.1],[20.99,26.52]];
  return (
    <svg width={px} height={px} viewBox="0 0 32 32" aria-hidden>
      <rect x={8.1} y={6.63} width={11.785} height={29.463} rx={1.105} className="ui-avatar__ill" />
      <rect x={18.41} y={14.73} width={8.102} height={22.097} rx={1.105} className="ui-avatar__ill" />
      {win.map(([x, y], i) => <rect key={i} x={x} y={y} width={2.21} height={2.21} rx={0.368} className="ui-avatar__window" />)}
    </svg>
  );
}

export function Avatar({ type = 'image', size = 'md', shape = 'circle', src, alt = '', initials = 'AM', status, className, style }: AvatarProps) {
  const px = PX[size];
  let body: ReactNode = null;
  if (type === 'image') body = src ? <img src={src} alt={alt} className="ui-avatar__img" /> : null;
  else if (type === 'initials') body = <span className={cx(INITIALS_CLASS[size], 'ui-avatar__initials')}>{initials}</span>;
  else body = <Illustration type={type} px={px} />;
  return (
    <span className={cx('ui-avatar', `ui-avatar--${type}`, `ui-avatar--${size}`, shape === 'rounded' && 'is-rounded', className)} style={{ width: px, height: px, ...style }}>
      {body}
      {status && <span className="ui-avatar__status"><AvatarStatus status={status} size={STATUS_PX[size]} /></span>}
    </span>
  );
}

export interface AvatarGroupProps {
  items: { src?: string; initials?: string; alt?: string; type?: AvatarType }[];
  size?: 'sm' | 'md' | 'lg';
  /** design system `count`: how many avatars to show (2–4). */
  max?: number;
  /** design system `show-overflow`: renders "+N" for the rest. */
  showOverflow?: boolean;
  className?: string;
}

/** design system `avatar-group`: overlap −8 (sm, md) / −12 (lg), 2px white stroke. */
export function AvatarGroup({ items, size = 'md', max = 3, showOverflow, className }: AvatarGroupProps) {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <span className={cx('ui-avatar-group', `ui-avatar-group--${size}`, className)}>
      {shown.map((a, i) => <Avatar key={i} size={size} type={a.type ?? (a.src ? 'image' : 'initials')} src={a.src} alt={a.alt} initials={a.initials} className="ui-avatar-group__item" />)}
      {showOverflow && rest > 0 && <Avatar size={size} type="initials" initials={`+${rest}`} className="ui-avatar-group__item ui-avatar-group__overflow" />}
    </span>
  );
}

export interface AvatarUserProps {
  /** design system `avatar-user` size: sm | md | lg */
  size?: 'sm' | 'md' | 'lg';
  name: ReactNode;
  subtitle?: ReactNode;
  avatar?: Omit<AvatarProps, 'size'>;
  className?: string;
}

/** design system `avatar-user` (System page): avatar + name + subtitle. */
export function AvatarUser({ size = 'md', name, subtitle, avatar, className }: AvatarUserProps) {
  return (
    <span className={cx('ui-avatar-user', `ui-avatar-user--${size}`, className)}>
      <Avatar size={size} {...avatar} />
      <span className="ui-avatar-user__info">
        <span className={size === 'lg' ? 'ui-text-body-large-label' : 'ui-text-body-label'}>{name}</span>
        {subtitle && <span className={cx('ui-avatar-user__sub', size === 'lg' ? 'ui-text-body-default' : 'ui-text-caption-default')}>{subtitle}</span>}
      </span>
    </span>
  );
}
