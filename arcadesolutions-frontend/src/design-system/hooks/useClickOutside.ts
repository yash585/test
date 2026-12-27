import { useEffect, type RefObject } from 'react';

/** Calls `handler` on pointer-down outside `ref` and on Escape. */
export function useDismiss(ref: RefObject<HTMLElement | null>, active: boolean, handler: () => void) {
  useEffect(() => {
    if (!active) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) handler(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handler(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [ref, active, handler]);
}
