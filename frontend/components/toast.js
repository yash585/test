/*
 * Toast: short confirmation message in the bottom-right region. Toast.show({ type, title, message }) adds one and
 * removes it after 5 seconds. The region (.ui-toast-region) is created on first use if the page does not have one.
 */
(function () {
  const A = window.Arcade;
  const { cx, esc } = A.util;
  const EXIT_MS = 140;

  /** type: default | success | info | warning | error. `title` and `message` are HTML. */
  function Toast({ type = 'default', title, message }) {
    return `<div role="${type === 'error' ? 'alert' : 'status'}" class="${cx('ui-toast', `ui-toast--${type}`)}">`
      + A.components.Rings(A.components.TOAST_RINGS)
      + A.components.FeaturedIcon({ tone: type, size: 40 })
      + '<div class="ui-toast__content">'
      + `<span class="ui-text-body-label">${title}</span>`
      + (message ? `<span class="ui-text-body-default ui-toast__message">${message}</span>` : '')
      + '</div>'
      + `<button type="button" class="ui-toast__close" aria-label="Dismiss">${A.icons.Icon('x')}</button>`
      + '</div>';
  }

  function region() {
    let el = document.querySelector('.ui-toast-region');
    if (!el) {
      el = document.createElement('div');
      el.className = 'ui-toast-region';
      el.setAttribute('aria-live', 'polite');
      (document.getElementById('root') || document.body).appendChild(el);
    }
    return el;
  }

  /** Shows a toast. Text is escaped. */
  function show({ type = 'default', title, message, duration = 5000 }) {
    const wrap = document.createElement('div');
    wrap.className = 'ui-toast-wrap';
    wrap.setAttribute('data-state', 'closed');
    wrap.innerHTML = Toast({ type, title: esc(title), message: message ? esc(message) : '' });
    region().appendChild(wrap);
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.setAttribute('data-state', 'open')));
    let timer = 0;
    const close = () => {
      clearTimeout(timer);
      wrap.setAttribute('data-state', 'closed');
      setTimeout(() => wrap.remove(), EXIT_MS);
    };
    wrap.querySelector('.ui-toast__close').addEventListener('click', close);
    if (duration) timer = setTimeout(close, duration);
    return close;
  }

  A.components.Toast = { render: Toast, show };
})();
