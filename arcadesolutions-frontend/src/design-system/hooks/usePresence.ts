import { useEffect, useState } from 'react';

/**
 * Keeps an element mounted long enough to play its exit transition.
 * `state` flips to "open" one frame after mounting so CSS can transition from the "closed" styles
 * (entering) and back to them (exiting). Exits are shorter than enters by design.
 */
export function usePresence(open: boolean, exitMs = 120) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<'open' | 'closed'>(open ? 'open' : 'closed');
  useEffect(() => {
    if (open) {
      setMounted(true);
      let b = 0;
      const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setState('open')); });
      return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
    }
    setState('closed');
    const t = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(t);
  }, [open, exitMs]);
  return { mounted, state };
}
