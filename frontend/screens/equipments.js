/* Equipments: the plant's PLC list. Rows open that PLC's sensors; Add PLC takes a config file; the header downloads one. */
(function () {
  const A = window.Arcade;
  if (!A.data.store.requireLogin()) return;
  const { esc, count } = A.util;
  const { TextCell, CountSuffix, DataTable, Button, EmptyState } = A.components;
  const { DASH } = A.data.format;
  const { plantConfigFileName, downloadConfig } = A.data.configFile;

  const COLUMNS = [
    { key: 'id', header: 'PLC ID', cell: (p) => TextCell(p.id, true) },
    { key: 'name', header: 'PLC name', cell: (p) => TextCell(p.name, true) },
    { key: 'type', header: 'PLC type', cell: (p) => TextCell(p.type) },
    { key: 'ip', header: 'IP address', cell: (p) => TextCell(p.ipAddress || DASH) },
  ];

  const screen = document.getElementById('screen');

  function render(focusHeading) {
    const plant = A.data.store.getPlant();
    const heading = A.components.PageHeading({
      title: 'Equipments',
      subtitle: `PLCs and sensor mappings for ${plant.name}.`,
      actions: Button({ variant: 'outline', icon: 'download', disabled: plant.plcs.length === 0, children: 'Download config file', attrs: { 'data-download-config': true } }),
    });
    let body;
    if (plant.plcs.length === 0) {
      body = '<section class="empty-panel" aria-label="PLCs">'
        + EmptyState({
          scenario: 'no-data',
          title: 'Configure the first PLC',
          description: esc(`The collector needs a PLC before it can map sensors for ${plant.name}. Upload a config file to add its PLCs and sensors.`),
          primary: Button({ icon: 'plus', children: 'Add PLC', attrs: { 'data-add-plc': true } }),
        }) + '</section>';
    } else {
      body = DataTable({
        heading: `<h2 class="screen-heading ui-text-heading-h4-section-title">PLCs${CountSuffix(plant.plcs.length)}</h2>`,
        actions: Button({ icon: 'plus', children: 'Add PLC', attrs: { 'data-add-plc': true } }),
        caption: `PLCs in ${plant.name}. Select a row to open its sensors.`,
        columns: COLUMNS,
        rows: plant.plcs,
        clickable: true,
      });
    }
    screen.innerHTML = heading + body;
    DataTable.bind(screen, plant.plcs, (plc) => A.nav.go('sensors', { plc: plc.key }));
    if (focusHeading) screen.querySelector('h1').focus();
  }

  screen.addEventListener('click', (e) => {
    if (e.target.closest('[data-add-plc]')) {
      const first = A.data.store.getPlant().plcs.length === 0;
      A.components.PlcDialog.open({ onAdded: () => render(first) });
    } else if (e.target.closest('[data-download-config]')) {
      const plant = A.data.store.getPlant();
      const name = plantConfigFileName(plant);
      A.data.store.exportConfig().then((text) => { // the service writes the real config.toml layout
        downloadConfig(name, text);
        const sensors = plant.plcs.reduce((n, p) => n + p.sensors.length, 0);
        A.components.Toast.show({ type: 'success', title: 'Config file downloaded', message: `${name} holds ${count(plant.plcs.length, 'PLC', 'PLCs')} and ${count(sensors, 'sensor', 'sensors')}. Upload it when adding a PLC to set the plant up again.` });
      }).catch((err) => A.components.Toast.show({ type: 'error', title: 'Could not download the config file', message: err.message }));
    }
  });

  A.components.AppShell.mount();
  render(false);

  // PLCs added from another window show up here too (readings alone do not change this screen)
  let shownPlcs = A.data.store.getPlant().plcs.length;
  A.data.store.onChange(() => {
    const n = A.data.store.getPlant().plcs.length;
    if (n !== shownPlcs && !document.querySelector('.ui-modal-scrim')) { shownPlcs = n; render(false); }
  });
})();
