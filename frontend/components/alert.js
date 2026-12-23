/* Alert: inline message with a tone icon. type: default | info | success | warning | error. `title` and `message` are HTML. */
(function () {
  const A = window.Arcade;
  const { cx } = A.util;

  function Alert({ type = 'default', placement = 'inline', title, message, className }) {
    const role = type === 'error' || type === 'warning' ? 'alert' : 'status';
    return `<div role="${role}" class="${cx('ui-alert', `ui-alert--${type}`, `ui-alert--${placement}`, className)}">`
      + A.components.FeaturedIcon({ tone: type, icon: A.components.TONE_ICON[type], size: 32, variant: 'badge' })
      + '<div class="ui-alert__content">'
      + `<span class="ui-text-heading-h6-compact-title">${title}</span>`
      + (message ? `<span class="ui-text-body-paragraph">${message}</span>` : '')
      + '</div></div>';
  }

  A.components.Alert = Alert;
})();
