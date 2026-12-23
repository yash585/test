/* FeaturedIcon (tinted circle or white badge with a tone border) and the decorative Rings behind it. */
(function () {
  const A = window.Arcade;
  const { cx } = A.util;

  /** Default glyph per tone. */
  const TONE_ICON = { default: 'bell', success: 'circle-check', info: 'info', warning: 'triangle-alert', error: 'circle-x' };
  const TOAST_RINGS = { sizes: [196, 145, 102, 65], opacities: [0.03, 0.06, 0.1, 0.16] };
  const MODAL_RINGS = { sizes: [216, 160, 112, 72], opacities: [0.03, 0.06, 0.1, 0.16] };

  function Rings({ sizes, opacities }) {
    return '<span class="ui-rings" aria-hidden="true">'
      + sizes.map((s, i) => `<span class="ui-rings__ring" style="width: ${s}px; height: ${s}px; opacity: ${opacities[i]};"></span>`).join('')
      + '</span>';
  }

  /** tone: default | success | info | warning | error. variant: tinted | badge. */
  function FeaturedIcon({ tone = 'info', icon, size = 40, variant = 'tinted', className }) {
    return `<span class="${cx('ui-featured', `ui-featured--${tone}`, variant === 'badge' && 'is-badge', className)}" style="width: ${size}px; height: ${size}px;">${A.icons.Icon(icon || TONE_ICON[tone], { size: 18 })}</span>`;
  }

  A.components.FeaturedIcon = FeaturedIcon;
  A.components.Rings = Rings;
  A.components.TONE_ICON = TONE_ICON;
  A.components.TOAST_RINGS = TOAST_RINGS;
  A.components.MODAL_RINGS = MODAL_RINGS;
})();
