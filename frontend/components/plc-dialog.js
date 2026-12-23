/*
 * PlcDialog: "Add PLC". Adding a PLC takes only a config file (.toml, up to 256 KB): choosing one shows how many PLCs and
 * sensors it holds, and Add PLC adds all of them (Offline until the first status check, no readings).
 * The file is the collector's own config.toml; the desktop service validates it and does the import (needs the website login).
 */
(function () {
  const A = window.Arcade;
  const { esc, count } = A.util;
  const { MAX_CONFIG_BYTES, ConfigError } = A.data.configFile;

  const formatSize = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

  /** Opens the dialog. `onAdded` runs after the PLCs are stored (the screen re-renders there). */
  function open({ onAdded }) {
    let file = null; // { name, size, text, plcs, sensors }  (plcs / sensors are counts)
    let fileError = '';
    let dialog;

    const body = () => {
      return '<form novalidate class="dialog-fields">'
        + (file
          ? A.components.FileItem({ name: esc(file.name), meta: esc(`${formatSize(file.size)} · ${count(file.plcs, 'PLC', 'PLCs')} and ${count(file.sensors, 'sensor', 'sensors')} will be added`) })
          : A.components.Dropzone({ size: 'compact', multiple: false, accept: '.toml', error: !!fileError, title: 'Drop a .toml file here', supportText: fileError || 'Max 256 KB • or ', linkText: 'Browse', disabled: dialog && dialog.busy }))
        + '<button type="submit" class="ui-sr-only" tabindex="-1" aria-hidden="true">Save</button></form>';
    };

    const pick = async (files) => {
      const chosen = files[0];
      dialog.error = null;
      try {
        if (!chosen.name.toLowerCase().endsWith('.toml')) throw new ConfigError('Choose a .toml file.');
        if (chosen.size > MAX_CONFIG_BYTES) throw new ConfigError('The file is larger than 256 KB.');
        const text = await chosen.text();
        const found = await A.data.store.previewConfig(text);
        file = { name: chosen.name, size: chosen.size, text, plcs: found.plcs, sensors: found.sensors };
        fileError = '';
      } catch (err) {
        file = null;
        fileError = err instanceof ConfigError || err instanceof A.data.store.ApiError ? err.message : 'The file could not be read.';
      }
      dialog.refresh();
    };

    const submit = async () => {
      if (dialog.busy) return;
      if (!file) { fileError = 'Upload a config file to continue.'; dialog.refresh(); return; }
      dialog.busy = true;
      dialog.error = null;
      dialog.refresh();
      try {
        await A.data.store.importConfig(file.text);
        const sensors = file.sensors;
        const plcs = file.plcs;
        dialog.busy = false;
        dialog.close();
        A.components.Toast.show({
          type: 'success',
          title: plcs === 1 ? 'PLC added' : 'PLCs added',
          message: `${count(plcs, 'PLC', 'PLCs')} and ${count(sensors, 'sensor', 'sensors')} were added from the config file. They are Offline until the first status check.`,
        });
        onAdded();
      } catch (err) {
        dialog.error = err instanceof A.data.store.ApiError ? err.message : 'Something went wrong. Try again.';
        dialog.busy = false;
        dialog.refresh();
      }
    };

    dialog = A.components.Modal.open({
      icon: 'cpu',
      title: 'Add PLC',
      description: 'Upload the config file to add its PLCs and their sensors.',
      submitLabel: 'Add PLC',
      errorTitle: 'Could not add the PLC',
      body,
      onRender: (bodyEl) => {
        A.components.Dropzone.bind(bodyEl, { onFiles: pick });
        const form = bodyEl.querySelector('form');
        form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
      },
      onSubmit: submit,
    });
    return dialog;
  }

  A.components.PlcDialog = { open };
})();
