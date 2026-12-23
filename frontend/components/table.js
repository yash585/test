/*
 * Table pieces: the cell text styles and the "(03)" count beside a heading, plus DataTable, the full table
 * (heading row, optional actions, scroll region, whole-row navigation).
 */
(function () {
  const A = window.Arcade;
  const { cx, esc } = A.util;

  /** Plain text cell. Pass strong for the emphasised (foreground) style. Text is escaped. */
  const TextCell = (text, strong) => `<span class="ui-text-body-default${strong ? '' : ' ui-td__muted'}">${esc(text)}</span>`;

  /** "(03)" count that sits beside a table heading. */
  const CountSuffix = (n) => `<span class="ui-text-heading-h4-section-title ui-td__muted"> (${String(n).padStart(2, '0')})</span>`;

  /**
   * columns: [{ key, header (plain text), cell(row) -> HTML, className? }]
   * `heading` and `actions` are HTML. Rows with `onOpen` carry data-row="<index>" so screens can handle clicks:
   * DataTable.bind(root, rows, onOpen).
   */
  function DataTable({ heading, actions, caption, columns, rows, clickable }) {
    return '<div class="ui-table data-table">'
      + `<div class="ui-table__heading"><div class="ui-table__title">${heading}</div>${actions ? `<div class="ui-table__actions">${actions}</div>` : ''}</div>`
      + `<div class="ui-table__scroll" role="region" aria-label="${esc(caption)}, scrollable" tabindex="0">`
      + '<table class="ui-table__el">'
      + `<caption class="ui-sr-only">${esc(caption)}</caption>`
      + '<thead><tr>'
      + columns.map((c) => `<th scope="col" class="${cx('ui-th ui-text-body-label', c.className)}"><span class="ui-th__inner">${esc(c.header)}</span></th>`).join('')
      + '</tr></thead><tbody>'
      + rows.map((row, i) => `<tr class="${cx('ui-tr', clickable && 'is-clickable')}"${clickable ? ` tabindex="0" data-row="${i}"` : ''}>`
        + columns.map((c) => `<td class="${cx('ui-td', c.className)}">${c.cell(row)}</td>`).join('') + '</tr>').join('')
      + '</tbody></table></div></div>';
  }

  /** Makes rows open on click, Enter or Space. */
  DataTable.bind = function (root, rows, onOpen) {
    const open = (tr) => { const row = rows[Number(tr.getAttribute('data-row'))]; if (row) onOpen(row); };
    root.querySelectorAll('tr[data-row]').forEach((tr) => {
      tr.addEventListener('click', () => open(tr));
      tr.addEventListener('keydown', (e) => {
        if (e.target !== tr) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(tr); }
      });
    });
  };

  A.components.TextCell = TextCell;
  A.components.CountSuffix = CountSuffix;
  A.components.DataTable = DataTable;
})();
