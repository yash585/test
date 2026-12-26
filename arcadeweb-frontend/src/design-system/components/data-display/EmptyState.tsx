import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { illustrationMarkup, type EmptyScenario } from './emptyIllustrations';
import './EmptyState.css';

export type { EmptyScenario } from './emptyIllustrations';
export { EMPTY_SCENARIOS } from './emptyIllustrations';

/** design system illustration frame sizes per empty-state `size`. */
const ILL: Record<EmptyStateSize, number> = { page: 160, 'page-mobile': 128, card: 112, inline: 64 };
export type EmptyStateSize = 'page' | 'page-mobile' | 'card' | 'inline';
/** design system title style per size: page h3 · page-mobile h4 · card h5 · inline h6. */
const TITLE: Record<EmptyStateSize, string> = { page: 'ui-text-heading-h3-page-title', 'page-mobile': 'ui-text-heading-h4-section-title', card: 'ui-text-heading-h5-item-title', inline: 'ui-text-heading-h6-compact-title' };

/** design system `empty-illustration` — 25 scenarios, scales with the instance size. */
export function EmptyIllustration({ scenario = 'no-data', size = 160, className }: { scenario?: EmptyScenario; size?: number; className?: string }) {
  return (
    <svg
      className={cx('ui-ill', className)}
      style={{ overflow: 'hidden' }}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      role="img"
      aria-label={scenario.replace(/-/g, ' ')}
      dangerouslySetInnerHTML={{ __html: illustrationMarkup(scenario) }}
    />
  );
}

export interface EmptyStateProps {
  size?: EmptyStateSize;
  scenario?: EmptyScenario;
  title?: ReactNode;
  description?: ReactNode;
  /** design system `show-illustration` */
  showIllustration?: boolean;
  /** Primary / secondary action slots (design system `show-primary` / `show-secondary`). */
  primary?: ReactNode;
  secondary?: ReactNode;
  className?: string;
}

/**
 * design system `empty-state`: page 520×396 (pad 48/24, gap 24), page-mobile 342 (32/16, 20), card 360 (32/24, 20), inline 240 (16/16, 12).
 * Text: page/mobile/card title = h3, description = body/paragraph; inline title = h6, description = caption/paragraph.
 */
export function EmptyState({
  size = 'page', scenario = 'no-data', title = 'Nothing here yet', description = 'When something is added, it will show up here.',
  showIllustration = true, primary, secondary, className,
}: EmptyStateProps) {
  const inline = size === 'inline';
  return (
    <div className={cx('ui-empty', `ui-empty--${size}`, className)}>
      {showIllustration && <EmptyIllustration scenario={scenario} size={ILL[size]} />}
      <div className="ui-empty__text">
        <h3 className={TITLE[size]}>{title}</h3>
        <p className={cx(inline ? 'ui-text-caption-paragraph' : 'ui-text-body-paragraph', 'ui-empty__desc')}>{description}</p>
      </div>
      {(primary || secondary) && <div className="ui-empty__actions">{primary}{secondary}</div>}
    </div>
  );
}
