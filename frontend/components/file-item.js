/* FileItem: a chosen file with its size and a state icon. state: uploading | complete | error. `name` and `meta` are HTML. */
(function () {
  const A = window.Arcade;
  const { cx } = A.util;

  function FileItem({ state = 'complete', name, meta, className, removeLabel }) {
    return `<div class="${cx('ui-file', `is-${state}`, className)}">`
      + `<div class="ui-file__tile">${A.icons.Icon('file-text')}</div>`
      + '<div class="ui-file__body"><div class="ui-file__text">'
      + `<span class="ui-text-body-label ui-file__name">${name}</span>`
      + (meta ? `<span class="ui-text-caption-default ui-file__meta">${meta}</span>` : '')
      + '</div></div>'
      + (state === 'uploading' ? `<button type="button" class="ui-file__action" aria-label="Cancel upload"${removeLabel ? ' data-file-remove' : ''}>${A.icons.Icon('x')}</button>` : '')
      + (state === 'complete' ? `<span class="ui-file__done">${A.icons.Icon('circle-check')}</span>` : '')
      + (state === 'error' ? `<button type="button" class="ui-file__action" aria-label="Retry upload">${A.icons.Icon('rotate-cw')}</button>` : '')
      + '</div>';
  }

  A.components.FileItem = FileItem;
})();
