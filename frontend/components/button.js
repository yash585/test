/*
 * Button. variant: primary | destructive | outline | secondary-destructive | tertiary. size: md | lg.
 * `children` is an HTML string (escape text first). `attrs` adds any extra attributes (aria-*, data-*).
 * Primary and destructive buttons carry a hover glow that follows the pointer (handled once, below).
 */
(function () {
  const A = window.Arcade;
  const { cx, attrs } = A.util;
  const TONE = { primary: 'on-fill', destructive: 'on-fill', outline: 'primary', tertiary: 'primary', 'secondary-destructive': 'error' };

  function Button(o) {
    const { variant = 'primary', size = 'md', icon, iconPosition, loading, disabled, htmlType = 'button', className, children, attrs: extra } = o || {};
    const hasLabel = children !== undefined && children !== null && children !== false && children !== '';
    const position = iconPosition || (icon ? (hasLabel ? 'leading' : 'only') : 'none');
    const glow = variant === 'primary' || variant === 'destructive';
    const iconEl = icon ? A.icons.Icon(icon, { size: 18 }) : '';
    const classes = cx('ui-btn', `ui-btn--${variant}`, `ui-btn--${size}`, position === 'only' && 'ui-btn--icon-only', loading && 'ui-btn--loading', className);
    return `<button${attrs({ type: htmlType, disabled: disabled || loading, 'aria-busy': loading ? 'true' : null, class: classes })}${attrs(extra)}>`
      + (glow ? '<span class="ui-btn__glow" aria-hidden="true"></span>' : '')
      + (loading ? A.components.LoadingIcon(TONE[variant]) : '')
      + (!loading && position !== 'trailing' ? iconEl : '')
      + (position !== 'only' && hasLabel ? `<span class="${cx('ui-btn__label', size === 'lg' ? 'ui-text-body-large-label' : 'ui-text-body-label')}">${children}</span>` : '')
      + (!loading && position === 'trailing' ? iconEl : '')
      + '</button>';
  }

  document.addEventListener('mousemove', (e) => {
    const btn = e.target.closest && e.target.closest('.ui-btn--primary, .ui-btn--destructive');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--ui-gx', `${e.clientX - r.left}px`);
    btn.style.setProperty('--ui-gy', `${e.clientY - r.top}px`);
  });

  A.components.Button = Button;
})();
