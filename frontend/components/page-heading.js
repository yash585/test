/* PageHeading: title, subtitle and optional actions at the top of every section page. `actions` is HTML. */
(function () {
  const { esc } = window.Arcade.util;

  function PageHeading({ title, subtitle, actions }) {
    return '<div class="page-heading">'
      + `<div><h1 tabindex="-1" class="screen-heading">${esc(title)}</h1>${subtitle ? `<p class="heading-subtitle">${esc(subtitle)}</p>` : ''}</div>`
      + (actions ? `<div class="heading-controls">${actions}</div>` : '')
      + '</div>';
  }

  window.Arcade.components.PageHeading = PageHeading;
})();
