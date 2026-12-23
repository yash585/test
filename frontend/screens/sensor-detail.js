/* Sensor detail: type, memory address, last reading and an interactive reading chart (screens/sensor-detail.html?plc=&sensor=). Updates live. */
(function () {
  const A = window.Arcade;
  if (!A.data.store.requireLogin()) return;
  const { esc } = A.util;
  const { formatValue } = A.data.format;

  const UNIT = { Temperature: '°C', Pressure: 'bar', Flow: 'm³/h', Humidity: '%', Current: 'A', Speed: 'm/min', Duration: 's' };
  const unitOf = (s) => s.unit || UNIT[s.type] || '';

  const find = () => {
    const p = A.data.store.getPlant().plcs.find((c) => c.key === A.nav.param('plc'));
    return { plc: p, sensor: p && p.sensors.find((s) => s.key === A.nav.param('sensor')) };
  };
  const { plc, sensor } = find();
  if (!plc || !sensor) { A.nav.go(plc ? 'sensors' : 'equipments', plc ? { plc: plc.key } : undefined); return; }

  const detail = (label, value, attr) => `<div class="details__item"><dt class="ui-text-caption-default ui-td__muted">${label}</dt><dd><span class="ui-text-body-label"${attr ? ` ${attr}` : ''}>${esc(value)}</span></dd></div>`;
  const lastText = (s) => (s.latestValue === null || s.latestValue === undefined ? formatValue(null) : `${formatValue(s.latestValue)} ${unitOf(s)}`.trim());

  const chartPanel = (s) => '<section class="panel" aria-labelledby="chart-title" data-chart-panel><div class="panel__head">'
    + `<h2 id="chart-title" class="ui-text-heading-h4-section-title">${esc(s.name)} readings</h2>`
    + A.components.ChartLegend({ keyType: 'line', items: [{ label: s.name }] })
    + '</div>' + A.components.ReadingChart.render() + '</section>';
  const emptyPanel = () => '<section class="empty-panel" aria-label="Readings">'
    + A.components.EmptyState({ size: 'card', scenario: 'no-data', title: 'No readings yet', description: 'Readings will appear here once this sensor reports.' })
    + '</section>';
  const mountChart = (root, s) => {
    const block = root.querySelector('[data-reading-chart]');
    if (block) A.components.ReadingChart.mount(block, { readings: s.readings, name: s.name, unit: unitOf(s) });
  };

  A.components.AppShell.mount();
  const main = document.getElementById('screen');
  main.innerHTML = '<div class="screen">'
    + A.components.ScreenHeader({ backLabel: 'Back to sensors', title: sensor.name, context: [esc(`PLC ${plc.name}`), esc(`PLC ID ${plc.id}`)] })
    + '<section class="panel" aria-label="Sensor details"><dl class="details">'
    + detail('Sensor type', sensor.type) + detail('Memory address', sensor.memoryAddress) + detail('Last reading', lastText(sensor), 'data-last-reading')
    + '</dl></section>'
    + (sensor.readings.length === 0 ? emptyPanel() : chartPanel(sensor))
    + '</div>';

  mountChart(main, sensor);
  main.addEventListener('click', (e) => { if (e.target.closest('[data-back]')) A.nav.go('sensors', { plc: plc.key }); });
  main.querySelector('h1').focus();

  // live: refresh the last reading, and redraw the chart unless the person is looking at it (hover, focus or panned back)
  A.data.store.onChange(() => {
    const now = find().sensor;
    if (!now) return;
    const last = main.querySelector('[data-last-reading]');
    if (last) last.textContent = lastText(now);

    const panel = main.querySelector('[data-chart-panel]');
    if (!panel) {
      if (now.readings.length === 0) return;
      const empty = main.querySelector('.empty-panel');
      if (empty) { const next = A.util.replaceWith(empty, chartPanel(now)); mountChart(next, now); }
      return;
    }
    const block = panel.querySelector('[data-reading-chart]');
    if (!block || block.matches(':hover') || block.contains(document.activeElement) || block.querySelector('[data-jump-latest]')) return;
    mountChart(A.util.replaceWith(block, A.components.ReadingChart.render()).parentNode, now);
  });
})();
