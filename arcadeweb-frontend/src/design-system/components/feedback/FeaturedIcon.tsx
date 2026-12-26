import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './FeaturedIcon.css';

export type FeaturedTone = 'default' | 'success' | 'info' | 'warning' | 'error';

/** Default Lucide glyph per tone, as used in design system toast / alert / modal variants. */
export const TONE_ICON: Record<FeaturedTone, string> = {
  default: 'bell', success: 'circle-check', info: 'info', warning: 'triangle-alert', error: 'circle-x',
};

/** Concentric "decor" rings behind a featured icon (design system `decor`). Sizes from toast: 65/102/145/196; modal: 72/112/160/216. */
export function Rings({ sizes, opacities }: { sizes: number[]; opacities: number[] }) {
  return (
    <span className="ui-rings" aria-hidden>
      {sizes.map((s, i) => <span key={s} className="ui-rings__ring" style={{ width: s, height: s, opacity: opacities[i] }} />)}
    </span>
  );
}
export const TOAST_RINGS = { sizes: [196, 145, 102, 65], opacities: [0.03, 0.06, 0.1, 0.16] };
export const MODAL_RINGS = { sizes: [216, 160, 112, 72], opacities: [0.03, 0.06, 0.1, 0.16] };

export interface FeaturedIconProps {
  tone?: FeaturedTone;
  /** Lucide icon name; defaults to the tone glyph. */
  icon?: string;
  /** Circle diameter. Toast 40, Modal 44, Alert badge 32. */
  size?: number;
  /** Alert-style white badge with a tone border instead of a tinted fill. */
  variant?: 'tinted' | 'badge';
  className?: string;
}

export function FeaturedIcon({ tone = 'info', icon, size = 40, variant = 'tinted', className }: FeaturedIconProps) {
  return (
    <span className={cx('ui-featured', `ui-featured--${tone}`, variant === 'badge' && 'is-badge', className)} style={{ width: size, height: size }}>
      <Icon name={icon ?? TONE_ICON[tone]} size={18} />
    </span>
  );
}
