/* LoadingIcon: 18x8 pill with a dot travelling between two positions. tone: primary | on-fill | error. */
(function () {
  const { cx } = window.Arcade.util;

  function LoadingIcon(tone) {
    return `<span class="${cx('ui-loading-icon', `ui-loading-icon--${tone || 'primary'}`)}" role="status" aria-label="Loading"><span class="ui-loading-icon__dot"></span></span>`;
  }

  window.Arcade.components.LoadingIcon = LoadingIcon;
})();
