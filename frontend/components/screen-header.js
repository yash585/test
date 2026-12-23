/*
 * ScreenHeader: Back control, page heading and concise context for the sensor list and sensor detail screens.
 * `context` is a list of HTML strings shown under the heading, separated by dots. `actions` is HTML.
 * The Back button carries data-back so the screen can handle the click.
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;

  function ScreenHeader({ backLabel, title, context, actions }) {
    return '<header class="screen-header">'
      + A.components.Button({ variant: 'tertiary', icon: 'arrow-left', className: 'screen-header__back', children: esc(backLabel), attrs: { 'data-back': true } })
      + `<div class="screen-header__title"><h1 tabindex="-1" class="screen-heading ui-text-heading-h3-page-title" title="${esc(title)}">${esc(title)}</h1></div>`
      + `<p class="screen-context ui-text-body-default">${context.map((item, i) => `<span>${i > 0 ? '<span aria-hidden="true" class="screen-context__dot"> · </span>' : ''}${item}</span>`).join('')}</p>`
      + (actions ? `<div class="screen-header__actions">${actions}</div>` : '')
      + '</header>';
  }

  A.components.ScreenHeader = ScreenHeader;
})();
