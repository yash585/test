/* Avatar with initials. size: xs | sm | md | lg | xl | 2xl. */
(function () {
  const A = window.Arcade;
  const { cx, esc } = A.util;
  const PX = { xs: 20, sm: 24, md: 32, lg: 40, xl: 48, '2xl': 64 };
  const INITIALS_CLASS = {
    xs: 'ui-text-micro-strong', sm: 'ui-text-micro-strong', md: 'ui-text-caption-strong',
    lg: 'ui-text-heading-h5-item-title', xl: 'ui-text-heading-h4-section-title', '2xl': 'ui-text-heading-h2-modal-title',
  };

  function Avatar({ size = 'md', initials = 'AM', className }) {
    const px = PX[size];
    return `<span class="${cx('ui-avatar', 'ui-avatar--initials', `ui-avatar--${size}`, className)}" style="width: ${px}px; height: ${px}px;">`
      + `<span class="${cx(INITIALS_CLASS[size], 'ui-avatar__initials')}">${esc(initials)}</span></span>`;
  }

  A.components.Avatar = Avatar;
})();
