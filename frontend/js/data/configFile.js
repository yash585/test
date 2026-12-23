/* Plant configuration file (config.toml): build, parse and download. */
(function () {
  const A = window.Arcade;
  const { validatePlc, validateSensor } = Arcade.data.validation;

  /**
   * Plant configuration file (config.toml). One file holds every PLC of the plant and its sensor mappings, so the whole
   * plant can be set up again on another system by uploading it. The layout is a placeholder shared with the web app's
   * Files page (same keys and naming); the collector's real schema is unconfirmed.
   */

  const MAX_CONFIG_BYTES = 256 * 1024;

  const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'unnamed';

  /** Naming convention: `<plant>.config.toml`. */
  const plantConfigFileName = (plant) => `${slug(plant.name)}.config.toml`;

  /** Naming base for per-PLC files, such as the readings CSV: `<plant>__<plc>.config.toml`. */
  const configFileName = (plant, plc) => `${slug(plant.name)}__${slug(plc.name)}.config.toml`;

  const q = (value) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  const unq = (value) => value.replace(/\\(["\\])/g, '$1');

  function buildPlantConfig(plant) {
    const lines = ['# Arcade plant configuration (placeholder format)', `# Plant: ${plant.name}`, '', '[site]', `name = ${q(plant.name)}`];
    for (const plc of plant.plcs) {
      lines.push('', '[[plcs]]', `id = ${q(plc.id)}`, `name = ${q(plc.name)}`, `type = ${q(plc.type)}`);
      if (plc.ipAddress) lines.push(`ip_address = ${q(plc.ipAddress)}`);
      for (const s of plc.sensors) lines.push('', '[[plcs.sensors]]', `name = ${q(s.name)}`, `type = ${q(s.type)}`, `address = ${q(s.memoryAddress)}`);
    }
    return `${lines.join('\n')}\n`;
  }

  class ConfigError extends Error {}

  /**
   * Reads the placeholder layout: `[[plcs]]` with id/name/type/ip_address, each followed by `[[plcs.sensors]]` with name/type/address.
   * The older single-PLC layout (`[plc]` and `[[sensors]]`) is still accepted. Throws ConfigError with a readable message.
   */
  function parseConfig(fileName, text) {
    if (!fileName.toLowerCase().endsWith('.toml')) throw new ConfigError('Choose a .toml file.');
    if (!text.trim()) throw new ConfigError('The file is empty.');
    if (new Blob([text]).size > MAX_CONFIG_BYTES) throw new ConfigError('The file is larger than 256 KB.');

    const plcs = [];
    let target = null;
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      const header = /^\[\[?\s*([A-Za-z0-9_.-]+)\s*\]\]?$/.exec(line);
      if (header) {
        const array = line.startsWith('[[');
        const name = header[1];
        target = null;
        if (name === 'plcs' && array) { const plc = { pairs: {}, sensors: [] }; plcs.push(plc); target = plc.pairs; }
        else if (name === 'plc' && !array) { const plc = { pairs: {}, sensors: [] }; plcs.push(plc); target = plc.pairs; }
        else if ((name === 'plcs.sensors' || name === 'sensors') && array) {
          const plc = plcs[plcs.length - 1];
          if (!plc) throw new ConfigError(`Line ${i + 1}: a sensor must come after its PLC.`);
          const sensor = {}; plc.sensors.push(sensor); target = sensor;
        }
        continue;
      }
      const pair = /^([A-Za-z0-9_-]+)\s*=\s*(.+?)\s*(?:#.*)?$/.exec(line);
      if (!pair) throw new ConfigError(`Line ${i + 1} is not valid TOML.`);
      const string = /^"((?:[^"\\]|\\.)*)"$/.exec(pair[2]) ?? /^'([^']*)'$/.exec(pair[2]);
      if (target) target[pair[1]] = string ? unq(string[1]) : pair[2];
    }

    if (plcs.length === 0) throw new ConfigError('The file has no PLCs.');
    const ids = new Set ();
    const out = plcs.map((entry, n) => {
      const plc = { id: entry.pairs.id ?? '', name: entry.pairs.name ?? '', type: entry.pairs.type ?? '', ipAddress: entry.pairs.ip_address ?? '' };
      const problem = Object.values(validatePlc(plc))[0];
      if (problem) throw new ConfigError(`PLC ${n + 1}: ${problem}`);
      const key = plc.id.trim().toLowerCase();
      if (ids.has(key)) throw new ConfigError(`PLC ID ${plc.id.trim()} appears more than once in the file.`);
      ids.add(key);
      const sensors = entry.sensors.map((s, i) => {
        const sensor = { name: s.name ?? '', type: s.type ?? '', memoryAddress: s.address ?? s.memory_address ?? '' };
        if (Object.keys(validateSensor(sensor)).length) throw new ConfigError(`Sensor ${i + 1} of PLC ${plc.id.trim()} needs a name, type and address.`);
        return sensor;
      });
      return { plc, sensors };
    });
    return { plcs: out };
  }

  function downloadConfig(fileName, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/toml;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  A.data.configFile = { MAX_CONFIG_BYTES, plantConfigFileName, configFileName, buildPlantConfig, ConfigError, parseConfig, downloadConfig };
})();
