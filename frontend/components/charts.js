/* Chart pieces used by the sensor screen: the legend above the chart and the tooltip chip over it. */
(function () {
  const A = window.Arcade;
  const { cx, esc } = A.util;
  const SERIES = ['var(--ui-chart-1)', 'var(--ui-chart-2)', 'var(--ui-chart-3)', 'var(--ui-chart-4)', 'var(--ui-chart-5)', 'var(--ui-chart-6)'];

  /** keyType: dot | line | compare. items: [{ label, color? }] (label is plain text). */
  function ChartLegend({ items, keyType = 'dot' }) {
    return '<div class="ui-legend">' + items.map((it, i) => (
      `<span class="ui-legend__item"><span class="${cx('ui-legend__swatch', keyType !== 'dot' && 'is-line', (it.dashed || (keyType === 'compare' && i > 0)) && 'is-dashed')}" style="--c: ${it.color || SERIES[i % SERIES.length]};"></span>`
      + `<span class="ui-text-caption-default">${esc(it.label)}</span></span>`
    )).join('') + '</div>';
  }

  /** title is plain text; rows: [{ label, value, color? }] (plain text). */
  function ChartTooltip({ title, rows }) {
    return `<div class="ui-chart-tip" role="tooltip"><span class="ui-text-caption-strong">${esc(title)}</span>`
      + rows.map((r, i) => (
        `<div class="ui-chart-tip__row"><span class="ui-chart-tip__dot" style="background: ${r.color || SERIES[i % 3]};"></span>`
        + `<span class="ui-text-caption-default ui-chart-tip__label">${esc(r.label)}</span><span class="ui-text-caption-strong">${esc(r.value)}</span></div>`
      )).join('') + '</div>';
  }

  A.components.ChartLegend = ChartLegend;
  A.components.ChartTooltip = ChartTooltip;
})();
