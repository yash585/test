import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import { ProgressBar } from '../data-display/ProgressBar';
import './FileItem.css';

export interface FileItemProps {
  /** design system `state`: uploading | complete | error */
  state?: 'uploading' | 'complete' | 'error';
  name: ReactNode;
  meta?: ReactNode;
  /** 0–100, shown while uploading. */
  progress?: number;
  onRemove?: () => void;
  onRetry?: () => void;
  className?: string;
}

/** design system `file-item` (System page): 72px row, radius 12, 40px file tile. */
export function FileItem({ state = 'complete', name, meta, progress = 0, onRemove, onRetry, className }: FileItemProps) {
  return (
    <div className={cx('ui-file', `is-${state}`, className)}>
      <div className="ui-file__tile"><Icon name="file-text" /></div>
      <div className="ui-file__body">
        <div className="ui-file__text">
          <span className="ui-text-body-label ui-file__name">{name}</span>
          {meta && <span className="ui-text-caption-default ui-file__meta">{meta}</span>}
        </div>
        {state === 'uploading' && <ProgressBar value={progress} />}
      </div>
      {state === 'uploading' && <button type="button" className="ui-file__action" aria-label="Cancel upload" onClick={onRemove}><Icon name="x" /></button>}
      {state === 'complete' && <span className="ui-file__done"><Icon name="circle-check" /></span>}
      {state === 'error' && <button type="button" className="ui-file__action" aria-label="Retry upload" onClick={onRetry}><Icon name="rotate-cw" /></button>}
    </div>
  );
}
