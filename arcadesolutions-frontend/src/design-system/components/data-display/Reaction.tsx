import { cx } from '../../utils/cx';
import './Reaction.css';

/** design system `reaction` types and their glyphs. */
const EMOJI = { 'thumbs-up': '👍', heart: '❤️', celebration: '🎉', eyes: '👀', pray: '🙏' } as const;
export type ReactionType = keyof typeof EMOJI;

export interface ReactionProps { type?: ReactionType; selected?: boolean; onClick?: () => void; className?: string }

/** design system `reaction`: 20×20 emoji chip, radius 99, body/default glyph; per-type raw-hex fills (thumbs-up #fff0c4, heart #ffc4c4, celebration #f3c4ff, eyes #fedcc3, pray #e2ffc4). */
export function Reaction({ type = 'thumbs-up', selected, onClick, className }: ReactionProps) {
  return <button type="button" aria-label={type.replace('-', ' ')} aria-pressed={selected} className={cx('ui-reaction', `ui-reaction--${type}`, selected && 'is-selected', className)} onClick={onClick}><span className="ui-text-body-default">{EMOJI[type]}</span></button>;
}
