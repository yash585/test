/* KpiCard: label, big value and a trend line. This build uses the accent-bar style. */
(function () {
  const A = window.Arcade;
  const { cx } = A.util;

  function KpiCard({ label, value, icon, trend, className }) {
    return `<div class="${cx('ui-kpi', 'ui-kpi--accent', className)}">`
      + '<span class="ui-kpi__accent" aria-hidden="true"></span>'
      + '<div class="ui-kpi__content">'
      + `<div class="ui-kpi__header">${icon ? A.icons.Icon(icon, { size: 18 }) : ''}<span class="ui-text-body-label ui-kpi__label">${label}</span></div>`
      + `<span class="ui-text-metric-kpi ui-kpi__value">${value}</span>`
      + (trend ? A.components.TrendIndicator(trend) : '')
      + '</div></div>';
  }

  A.components.KpiCard = KpiCard;
})();
