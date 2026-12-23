/*
 * AuthLayout: the 40/60 sign-in shell. Form on the left (brand, theme toggle, `children`), brand art panel on the right
 * with a scaled, non-interactive preview of the dashboard (screens/dashboard-preview.html) in an iframe.
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;

  /** Width the embedded dashboard is laid out at before being scaled down to fit the frame. */
  const DESIGN_WIDTH = 1440;

  function AuthLayout({ titleId, art, children }) {
    const dark = A.theme.get() === 'dark';
    return '<main class="auth-split"><section class="auth-form-pane">'
      + '<div class="auth-form-top">'
      + A.components.Brand()
      + `<div class="auth-form-top__actions">${A.components.Button({ variant: 'tertiary', icon: dark ? 'sun' : 'moon', iconPosition: 'only', className: 'icon-button', attrs: { 'aria-label': dark ? 'Switch to light mode' : 'Switch to dark mode', 'data-theme-toggle': true } })}</div>`
      + '</div>'
      + `<div class="auth-form-body" aria-labelledby="${titleId}" role="region">${children}</div>`
      + '</section>'
      + `<aside class="auth-art"><div class="auth-art__copy"><h2>${esc(art.title)}</h2><p>${esc(art.text)}</p></div>`
      + `<div class="auth-preview" aria-hidden="true"><div class="auth-preview__window"><iframe class="auth-preview__frame" src="${A.nav.href('preview')}" title="" tabindex="-1" scrolling="no" loading="eager"></iframe></div></div>`
      + '</aside></main>';
  }

  /** Scales the preview iframe to the width of its window and keeps it in the current light/dark mode. */
  function init(root) {
    const box = root.querySelector('.auth-preview__window');
    const frame = root.querySelector('.auth-preview__frame');
    if (!box || !frame) return;
    const fit = () => { frame.style.transform = `scale(${box.clientWidth / DESIGN_WIDTH})`; };
    fit();
    new ResizeObserver(fit).observe(box);
    frame.addEventListener('load', () => frame.contentWindow.postMessage({ arcadeMode: A.theme.get() }, '*'));
  }

  A.components.AuthLayout = { render: AuthLayout, init };
})();
