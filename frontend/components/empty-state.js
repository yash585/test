/*
 * EmptyState: illustration, title, description and optional actions. size: page | page-mobile | card | inline.
 * Only the two illustrations this app needs are included (exported from the design system's `empty-illustration` set;
 * the colours are re-mapped to theme tokens in empty-state.css). Add more scenarios to ILLUSTRATIONS as needed.
 */
(function () {
  const A = window.Arcade;
  const { cx } = A.util;

  const ILLUSTRATIONS = {
    'no-data': '<circle cx="80" cy="82" r="68" fill="#F5F7FF"/><circle opacity="0.9" cx="80" cy="82" r="74.5" stroke="#B9C7FF"/><circle opacity="0.45" cx="80" cy="82" r="78.5" stroke="#B9C7FF"/><circle opacity="0.5" cx="21" cy="41" r="3" fill="#4268FF"/><circle opacity="0.6" cx="140" cy="44" r="2" fill="#4268FF"/><circle opacity="0.35" cx="138" cy="122" r="4" fill="#4268FF"/><circle opacity="0.4" cx="28.5" cy="126.5" r="2.5" fill="#4268FF"/><rect opacity="0.6" x="50.75" y="26.75" width="74.5" height="90.5" rx="11.25" fill="white" stroke="#E5E7EB" stroke-width="1.5"/><rect x="34.75" y="40.75" width="74.5" height="90.5" rx="11.25" fill="white" stroke="#E5E7EB" stroke-width="1.5"/><rect opacity="0.55" x="46" y="58" width="36" height="6" rx="3" fill="#4268FF"/><rect x="46" y="72" width="52" height="6" rx="3" fill="#E5E7EB"/><rect x="46" y="86" width="44" height="6" rx="3" fill="#E5E7EB"/><rect x="46" y="100" width="30" height="6" rx="3" fill="#E5E7EB"/><circle cx="116" cy="118" r="20.5" fill="#4268FF" stroke="white" stroke-width="3"/><rect x="106" y="120" width="4" height="20" rx="2" transform="rotate(-90 106 120)" fill="white"/><rect x="114" y="108" width="4" height="20" rx="2" fill="white"/>',
    'all-caught-up': '<circle cx="80" cy="82" r="68" fill="#F0FDF4"/><circle opacity="0.9" cx="80" cy="82" r="74.5" stroke="#B9F8CF"/><circle opacity="0.45" cx="80" cy="82" r="78.5" stroke="#B9F8CF"/><circle opacity="0.5" cx="21" cy="41" r="3" fill="#00A63E"/><circle opacity="0.6" cx="140" cy="44" r="2" fill="#00A63E"/><circle opacity="0.35" cx="138" cy="122" r="4" fill="#00A63E"/><circle opacity="0.4" cx="28.5" cy="126.5" r="2.5" fill="#00A63E"/><rect x="32.75" y="52.75" width="94.5" height="78.5" rx="15.25" fill="white" stroke="#E5E7EB" stroke-width="1.5"/><rect opacity="0.55" x="48" y="106" width="64" height="6" rx="3" fill="#00A63E"/><rect x="48" y="120" width="44" height="6" rx="3" fill="#E5E7EB"/><circle cx="80" cy="80" r="24.5" fill="#00A63E" stroke="white" stroke-width="3"/><rect x="64.4645" y="81" width="5" height="17.7279" rx="2.5" transform="rotate(-45 64.4645 81)" fill="white"/><rect x="77.2076" y="93.5293" width="5" height="29.0832" rx="2.5" transform="rotate(-138.366 77.2076 93.5293)" fill="white"/><rect opacity="0.6" x="24.5" y="39.5" width="3" height="15" rx="1.5" transform="rotate(-90 24.5 39.5)" fill="#00A63E"/><rect opacity="0.6" x="30.5" y="30.5" width="3" height="15" rx="1.5" fill="#00A63E"/><rect opacity="0.5" x="124.25" y="57.25" width="2.5" height="11.5" rx="1.25" transform="rotate(-90 124.25 57.25)" fill="#00A63E"/><rect opacity="0.5" x="128.75" y="50.25" width="2.5" height="11.5" rx="1.25" fill="#00A63E"/>',
  };

  const ILL = { page: 160, 'page-mobile': 128, card: 112, inline: 64 };
  const TITLE = { page: 'ui-text-heading-h3-page-title', 'page-mobile': 'ui-text-heading-h4-section-title', card: 'ui-text-heading-h5-item-title', inline: 'ui-text-heading-h6-compact-title' };

  function EmptyIllustration(scenario, size) {
    return `<svg class="ui-ill" style="overflow: hidden;" width="${size}" height="${size}" viewBox="0 0 160 160" fill="none" role="img" aria-label="${scenario.replace(/-/g, ' ')}">${ILLUSTRATIONS[scenario]}</svg>`;
  }

  /** `title`, `description`, `primary` and `secondary` are HTML strings. */
  function EmptyState({ size = 'page', scenario = 'no-data', title = 'Nothing here yet', description = 'When something is added, it will show up here.', primary, secondary, className }) {
    const inline = size === 'inline';
    return `<div class="${cx('ui-empty', `ui-empty--${size}`, className)}">`
      + EmptyIllustration(scenario, ILL[size])
      + `<div class="ui-empty__text"><h3 class="${TITLE[size]}">${title}</h3><p class="${cx(inline ? 'ui-text-caption-paragraph' : 'ui-text-body-paragraph', 'ui-empty__desc')}">${description}</p></div>`
      + (primary || secondary ? `<div class="ui-empty__actions">${primary || ''}${secondary || ''}</div>` : '')
      + '</div>';
  }

  A.components.EmptyState = EmptyState;
})();
