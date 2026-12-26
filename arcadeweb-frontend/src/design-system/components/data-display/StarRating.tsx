import { useId, useState } from 'react';
import { cx } from '../../utils/cx';
import './StarRating.css';

/** Exact design system star outline (type full | half | empty) — path exported from the `star` component set. */
const STAR_PATH = 'M9.44071 15.5436C9.16931 15.3792 8.829 15.3792 8.55761 15.5437L4.39532 18.0665C3.75017 18.4575 2.95263 17.8789 3.12406 17.1443L4.22755 12.4153C4.29924 12.1081 4.19529 11.7864 3.95739 11.5792L0.293637 8.38862C-0.273874 7.8944 0.031211 6.96092 0.781053 6.89724L5.60934 6.48723C5.92375 6.46053 6.19766 6.26223 6.3212 5.97188L8.21605 1.5184C8.51015 0.827199 9.48985 0.827199 9.78395 1.5184L11.6788 5.97188C11.8023 6.26224 12.0762 6.46053 12.3907 6.48723L17.2189 6.89724C17.9688 6.96092 18.2739 7.8944 17.7064 8.38862L14.0426 11.5792C13.8047 11.7864 13.7008 12.1081 13.7725 12.4153L14.876 17.1446C15.0474 17.8792 14.25 18.4578 13.6048 18.0668L9.44071 15.5436Z';

/** design system `star`: type = full | half | empty. 18×18 by default; scales for the 32px input stars. */
export function Star({ type = 'full', size = 18 }: { type?: 'full' | 'half' | 'empty'; size?: number }) {
  const id = useId();
  return (
    <svg className="ui-star" width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden>
      <defs>
        <clipPath id={`c${id}`}><rect width="18" height="18" /></clipPath>
        <mask id={`m${id}`} style={{ maskType: 'alpha' }} maskUnits="userSpaceOnUse" x="0" y="1" width="18" height="18"><path d={STAR_PATH} fill="#000" /></mask>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <path d={STAR_PATH} className={type === 'full' ? 'ui-star__fg' : 'ui-star__bg'} />
        {type === 'half' && <g mask={`url(#m${id})`}><rect y="1" width="9" height="17.1907" className="ui-star__fg" /></g>}
      </g>
    </svg>
  );
}

export interface StarRatingProps {
  /** 0–5 in 0.5 steps (design system `value`) */
  value: number;
  /** design system `show-score` / `score` */
  showScore?: boolean;
  score?: string;
  /** design system `show-count` / `count` */
  showCount?: boolean;
  count?: string;
  className?: string;
}

/** design system `star-rating` (read-only): 5 stars, gap 4, optional score (body/label) and count (body/default, muted). */
export function StarRating({ value, showScore, score = value.toFixed(1), showCount, count = '(128)', className }: StarRatingProps) {
  return (
    <span className={cx('ui-rating', className)} role="img" aria-label={`${value} out of 5`}>
      <span className="ui-rating__stars">
        {[1, 2, 3, 4, 5].map((i) => <Star key={i} type={value >= i ? 'full' : value >= i - 0.5 ? 'half' : 'empty'} />)}
      </span>
      {showScore && <span className="ui-text-body-label ui-rating__score">{score}</span>}
      {showCount && <span className="ui-text-body-default ui-rating__count">{count}</span>}
    </span>
  );
}

export interface StarRatingInputProps {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

/** design system `star-rating-input` (System page): 5 slots of 44×44 with 32px stars; states default / hover / disabled. */
export function StarRatingInput({ value, defaultValue = 0, onChange, disabled, label, className }: StarRatingInputProps) {
  const [inner, setInner] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const v = value ?? inner;
  const shown = hover ?? v;
  return (
    <div className={cx('ui-rating-input', disabled && 'is-disabled', hover !== null && 'is-hover', className)} role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(null)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={v === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} disabled={disabled} className="ui-rating-input__slot"
          onMouseEnter={() => setHover(i)} onClick={() => { setInner(i); onChange?.(i); }}>
          <Star type={shown >= i ? 'full' : 'empty'} size={32} />
        </button>
      ))}
      {label && <span className="ui-text-body-label ui-rating-input__label">{label}</span>}
    </div>
  );
}
