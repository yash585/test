import { useEffect } from 'react';

/** Sets the browser tab title to "<page> · ArcadeOT" while the page is shown. */
export function usePageTitle(page: string | null) {
  useEffect(() => { if (page) document.title = `${page} · ArcadeOT`; }, [page]);
}
