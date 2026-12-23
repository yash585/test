/* Badge (24/28px chip with optional dot), BadgeCount (20px pill) and StatusDot. */
(function () {
  const A = window.Arcade;
  const { cx } = A.util;

  /** color: neutral | primary | success | warning | error | blue | purple. size: sm | md. */
  function Badge({ size = 'md', color = 'neutral', dot, icon, dropdown, children, className }) {
    return `<span class="${cx('ui-badge', `ui-badge--${size}`, `ui-badge--${color}`, size === 'sm' ? 'ui-text-caption-label' : 'ui-text-body-label', className)}">`
      + (dot ? '<span class="ui-badge__dot"></span>' : '')
      + (icon ? A.icons.Icon(icon, { size: 18 }) : '')
      + `<span>${children}</span>`
      + (dropdown ? A.icons.Icon('chevron-down', { size: 18 }) : '')
      + '</span>';
  }

  /** color: neutral | primary | error. */
  function BadgeCount({ type = 'number', color = 'primary', count = 0, className }) {
    return type === 'dot'
      ? `<span class="${cx('ui-badge-count-dot', `ui-badge-count--${color}`, className)}"></span>`
      : `<span class="${cx('ui-badge-count', `ui-badge-count--${color}`, 'ui-text-caption-label', className)}">${count}</span>`;
  }

  function StatusDot({ color = 'green', size = 'md', className }) {
    return `<span class="${cx('ui-status-dot', `ui-status-dot--${color}`, `ui-status-dot--${size}`, className)}"></span>`;
  }

  A.components.Badge = Badge;
  A.components.BadgeCount = BadgeCount;
  A.components.StatusDot = StatusDot;
})();
