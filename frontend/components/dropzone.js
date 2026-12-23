/*
 * Dropzone: dashed upload target. size: default | compact. `error` and `disabled` set the matching states.
 * Behaviour (drag over, drop, Browse) is wired by screens through Dropzone.bind(root, { onFiles }).
 */
(function () {
  const A = window.Arcade;
  const { cx, attrs, esc } = A.util;

  function Dropzone({ size = 'default', error, disabled, title = 'Click to upload or drag and drop', supportText = 'Max 5MB • Drag & drop your files or,', linkText = 'Browse', accept, multiple = true, className }) {
    return `<div class="${cx('ui-dropzone', `ui-dropzone--${size}`, error && 'is-error', disabled && 'is-disabled', className)}" data-dropzone>`
      + `<input type="file" hidden${attrs({ accept, multiple, disabled })}>`
      + A.icons.Icon(error ? 'circle-alert' : 'upload', { size: 18 })
      + '<div class="ui-dropzone__text">'
      + `<span class="${cx(size === 'compact' ? 'ui-text-body-label' : 'ui-text-body-large-label', 'ui-dropzone__title')}">${esc(title)}</span>`
      + `<span class="ui-text-caption-default ui-dropzone__support">${esc(supportText)}<button type="button" class="ui-dropzone__link"${attrs({ disabled })}>${esc(linkText)}</button></span>`
      + '</div></div>';
  }

  /** Wires every dropzone inside `root`. onFiles receives an array of File objects. */
  Dropzone.bind = function (root, { onFiles }) {
    A.util.$$('[data-dropzone]', root).forEach((zone) => {
      const input = zone.querySelector('input[type="file"]');
      const disabled = zone.classList.contains('is-disabled');
      const handle = (files) => { if (files && files.length) onFiles(Array.from(files)); };
      zone.addEventListener('dragover', (e) => { e.preventDefault(); if (!disabled) zone.classList.add('is-dropping'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('is-dropping'));
      zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('is-dropping'); if (!disabled) handle(e.dataTransfer.files); });
      zone.querySelector('.ui-dropzone__link').addEventListener('click', () => input.click());
      input.addEventListener('change', () => handle(input.files));
    });
  };

  A.components.Dropzone = Dropzone;
})();
