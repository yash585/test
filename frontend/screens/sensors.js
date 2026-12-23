/* Sensors: one PLC's sensor list (screens/sensors.html?plc=<key>). Rows open the sensor; Back returns to the PLC list. Values update live. */
(function () {
  const A = window.Arcade;
  if (!A.data.store.requireLogin()) return;
  const { esc, count } = A.util;
  const { TextCell, CountSuffix, DataTable, Button, EmptyState, ScreenHeader } = A.components;
  const { plcReadingsCsv, readingsFileName, downloadFile } = A.data.csv;
  const { DASH, formatValue, formatTimestamp } = A.data.format;

  const plcKey = A.nav.param('plc');
  const current = () => A.data.store.getPlant().plcs.find((c) => c.key === plcKey);

  const plant = A.data.store.getPlant();
  const plc = current();
  if (!plc) { A.nav.go('equipments'); return; }

  const COLUMNS = [
    { key: 'name', header: 'Sensor name', cell: (s) => TextCell(s.name, true) },
    { key: 'type', header: 'Sensor type', cell: (s) => TextCell(s.type) },
    { key: 'address', header: 'Memory address', cell: (s) => TextCell(s.memoryAddress) },
    { key: 'value', header: 'Latest value', cell: (s) => TextCell(s.latestValue === null || s.latestValue === undefined ? DASH : `${formatValue(s.latestValue)} ${s.unit || ''}`.trim(), true) },
    { key: 'updated', header: 'Last updated', cell: (s) => TextCell(formatTimestamp(s.lastResponse)) },
  ];

  const table = (p) => DataTable({
    heading: `<h2 class="ui-text-heading-h4-section-title">Sensors${CountSuffix(p.sensors.length)}</h2>`,
    caption: `Sensors on ${p.name}. Select a row to see its details and history.`,
    columns: COLUMNS,
    rows: p.sensors,
    clickable: true,
  });
  const open = (sensor) => A.nav.go('sensor-detail', { plc: plc.key, sensor: sensor.key });

  const hasSensors = plc.sensors.length > 0;
  const context = [`<span>PLC ID ${esc(plc.id)}</span>`, esc(plc.type)].concat(plc.ipAddress ? [esc(`IP ${plc.ipAddress}`)] : []);

  A.components.AppShell.mount();
  const main = document.getElementById('screen');
  main.innerHTML = '<div class="screen">'
    + ScreenHeader({
      backLabel: 'Back to PLCs',
      title: plc.name,
      context,
      actions: hasSensors ? Button({ variant: 'outline', icon: 'download', children: 'Download CSV', attrs: { 'data-download-csv': true } }) : undefined,
    })
    + (hasSensors
      ? table(plc)
      : '<section class="empty-panel" aria-label="Sensors">'
        + EmptyState({ scenario: 'no-data', title: 'No sensors yet', description: 'Sensors are added with a config file. Upload one that lists this PLC\'s sensors from Add PLC.' })
        + '</section>')
    + '</div>';

  DataTable.bind(main, plc.sensors, open);
  main.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) A.nav.go('equipments');
    else if (e.target.closest('[data-download-csv]')) {
      const latest = current() || plc;
      const name = readingsFileName(plant, latest);
      downloadFile(name, plcReadingsCsv(latest));
      A.components.Toast.show({ type: 'success', title: 'CSV downloaded', message: `${name} has the stored readings of ${latest.name}'s sensors.` });
    }
  });
  main.querySelector('h1').focus();

  // live values: redraw only the table, and keep keyboard focus on the same row
  A.data.store.onChange(() => {
    const now = current();
    const old = main.querySelector('.data-table');
    if (!now || !old || now.sensors.length === 0) return;
    const row = document.activeElement && document.activeElement.closest ? document.activeElement.closest('tr[data-row]') : null;
    const index = row ? row.getAttribute('data-row') : null;
    A.util.replaceWith(old, table(now));
    DataTable.bind(main, now.sensors, open);
    if (index !== null) { const next = main.querySelector(`tr[data-row="${index}"]`); if (next) next.focus(); }
  });
})();
