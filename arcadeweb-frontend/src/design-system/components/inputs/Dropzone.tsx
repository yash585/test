import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import { Icon } from '../../icons/Icon';
import './Dropzone.css';

export interface DropzoneProps {
  /** design system `size`: default | compact */
  size?: 'default' | 'compact';
  /** design system `state=error` */
  error?: boolean;
  disabled?: boolean;
  title?: ReactNode;
  supportText?: ReactNode;
  linkText?: ReactNode;
  accept?: string;
  multiple?: boolean;
  onFiles?: (files: File[]) => void;
  className?: string;
}

/** design system `dropzone`: radius 16, states default | while dropping | error | disabled. */
export function Dropzone({
  size = 'default', error, disabled, title = 'Click to upload or drag and drop', supportText = 'Max 5MB • Drag & drop your files or,', linkText = 'Browse', accept, multiple = true, onFiles, className,
}: DropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const handle = (files: FileList | null) => { if (files?.length) onFiles?.(Array.from(files)); };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDropping(false); if (!disabled) handle(e.dataTransfer.files); };
  return (
    <div
      className={cx('ui-dropzone', `ui-dropzone--${size}`, dropping && 'is-dropping', error && 'is-error', disabled && 'is-disabled', className)}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDropping(true); }}
      onDragLeave={() => setDropping(false)}
      onDrop={onDrop}
    >
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => handle(e.target.files)} />
      <Icon name={error ? 'circle-alert' : 'upload'} size={18} />
      <div className="ui-dropzone__text">
        <span className={cx(size === 'compact' ? 'ui-text-body-label' : 'ui-text-body-large-label', 'ui-dropzone__title')}>{title}</span>
        <span className="ui-text-caption-default ui-dropzone__support">
          {supportText}
          <button type="button" className="ui-dropzone__link" disabled={disabled} onClick={() => input.current?.click()}>{linkText}</button>
        </span>
      </div>
    </div>
  );
}
