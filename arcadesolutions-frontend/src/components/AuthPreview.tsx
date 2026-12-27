import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../theme';

/** Width the embedded dashboard is laid out at before being scaled down to fit the frame. */
const DESIGN_WIDTH = 1440;

/**
 * Product mockup for the sign-in art panel: the real dashboard (`?preview=dashboard`) in a scaled, non-interactive iframe.
 * Follows the current light/dark mode. Decorative, so it is hidden from assistive tech and keyboard focus.
 */
export function AuthPreview({ theme }: { theme: ThemeMode }) {
  const windowRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const box = windowRef.current;
    const frame = frameRef.current;
    if (!box || !frame) return;
    const fit = () => { frame.style.transform = `scale(${box.clientWidth / DESIGN_WIDTH})`; };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const apply = () => {
      const root = frameRef.current?.contentDocument?.documentElement;
      if (root) root.dataset.mode = theme;
    };
    apply();
    const frame = frameRef.current;
    frame?.addEventListener('load', apply);
    return () => frame?.removeEventListener('load', apply);
  }, [theme]);

  return (
    <div className="auth-preview" aria-hidden="true">
      <div className="auth-preview__window" ref={windowRef}>
        <iframe ref={frameRef} className="auth-preview__frame" src="/?preview=dashboard" title="" tabIndex={-1} scrolling="no" loading="eager" />
      </div>
    </div>
  );
}
