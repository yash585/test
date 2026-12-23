/* AlertList: read-only list of alerts (severity icon, title, source and time, severity badge), or an empty state. */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;

  const SEVERITY = {
    critical: { label: 'Critical', color: 'error', icon: 'octagon-alert' },
    warning: { label: 'Warning', color: 'warning', icon: 'triangle-alert' },
    info: { label: 'Info', color: 'primary', icon: 'info' },
  };

  function AlertList({ alerts, emptyDescription = 'Everything is running normally.' }) {
    if (!alerts.length) return A.components.EmptyState({ size: 'card', scenario: 'all-caught-up', title: 'No alerts', description: esc(emptyDescription) });
    return '<ul class="alert-list">' + alerts.map((a) => {
      const sev = SEVERITY[a.severity];
      return `<li class="alert-row alert-row--${a.severity}">`
        + `<span class="alert-row__icon">${A.icons.Icon(sev.icon, { size: 18 })}</span>`
        + `<span class="alert-row__copy"><strong>${esc(a.title)}</strong><small>${esc(a.source)} · ${esc(a.time)}</small></span>`
        + A.components.Badge({ size: 'sm', color: sev.color, children: sev.label })
        + '</li>';
    }).join('') + '</ul>';
  }

  A.components.AlertList = AlertList;
})();
