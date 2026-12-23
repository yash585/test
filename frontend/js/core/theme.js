/*
 * Light / dark mode, stored on <html data-mode> and in localStorage ("arcade-theme").
 * The inline script in each page's <head> applies the saved or system choice before first paint.
 * Every `[data-theme-toggle]` button (navbar, sign-in) flips it; the sign-in art preview is told through postMessage.
 */
(function () {
  const A = window.Arcade;
  const KEY = 'arcade-theme';

  const get = () => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light');

  function syncToggles() {
    const dark = get() === 'dark';
    A.util.$$('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      const svg = btn.querySelector('svg');
      if (svg) svg.outerHTML = A.icons.Icon(dark ? 'sun' : 'moon', { size: 18 });
    });
  }

  function set(mode) {
    document.documentElement.dataset.mode = mode;
    try { localStorage.setItem(KEY, mode); } catch (e) { /* storage unavailable */ }
    syncToggles();
    A.util.$$('iframe.auth-preview__frame').forEach((f) => { if (f.contentWindow) f.contentWindow.postMessage({ arcadeMode: mode }, '*'); });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-theme-toggle]')) set(get() === 'dark' ? 'light' : 'dark');
  });

  /** The embedded dashboard preview follows the parent's mode. */
  window.addEventListener('message', (e) => {
    if (e.data && e.data.arcadeMode) document.documentElement.dataset.mode = e.data.arcadeMode;
  });

  A.theme = { get, set };
})();
