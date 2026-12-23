/* Readings CSV export. */
(function () {
  const A = window.Arcade;
  const { configFileName } = Arcade.data.configFile;

  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;

  /** Quoted CSV (RFC 4180 style). */
  const toCsv = (headers, rows) => [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');

  /** Every stored reading of every sensor on the PLC, oldest first within each sensor. */
  function plcReadingsCsv(plc) {
    const rows = plc.sensors.flatMap((s) => [...s.readings].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
      .map((r) => [s.name, s.type, s.memoryAddress, r.recordedAt, r.value]));
    return toCsv(['Sensor', 'Type', 'Memory address', 'Recorded at (ISO)', 'Value'], rows);
  }

  /** `<plant>__<plc>.readings.csv`, named like the PLC's config file. */
  const readingsFileName = (plant, plc) => configFileName(plant, plc).replace('.config.toml', '.readings.csv');

  function downloadFile(name, text, type = 'text/csv;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  A.data.csv = { toCsv, plcReadingsCsv, readingsFileName, downloadFile };
})();
