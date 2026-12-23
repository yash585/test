/* TrendIndicator: arrow icon + delta + note. direction: up | down | flat. */
(function () {
  const A = window.Arcade;
  const ICON = { up: 'trending-up', down: 'trending-down', flat: 'minus' };

  function TrendIndicator({ direction = 'up', delta = '12%', note = 'vs last month', showNote = true, className }) {
    return `<span class="${A.util.cx('ui-trend', `is-${direction}`, className)}">`
      + `<span class="ui-trend__delta">${A.icons.Icon(ICON[direction])}<span class="ui-text-body-label">${delta}</span></span>`
      + (showNote ? `<span class="ui-text-body-default ui-trend__note">${note}</span>` : '')
      + '</span>';
  }

  A.components.TrendIndicator = TrendIndicator;
})();
