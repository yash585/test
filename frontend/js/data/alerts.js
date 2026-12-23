/* Alerts are derived from each PLC's status. Read-only. */
(function () {
  const A = window.Arcade;

  /** An alert is { id, severity: 'critical' | 'warning' | 'info', title, source, time, at } (same shape as the web app's AlertItem). */
  const rank = { critical: 0, warning: 1, info: 2 };

  function ago(iso, now) {
    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
    return `${Math.round(hours / 24)} days ago`;
  }

  /**
   * Alerts are read-only and derived from the plant's current PLC status, so they follow refreshes, edits and deletes.
   * No response -> critical, stale -> warning, never checked -> info. Live PLCs raise nothing.
   */
  function buildAlerts(plant, now = Date.now()) {
    const items = [];
    for (const plc of plant.plcs) {
      const source = `${plant.name} · ${plc.name}`;
      const at = plc.lastResponse ? new Date(plc.lastResponse).getTime() : 0;
      const time = plc.lastResponse ? `Last response ${ago(plc.lastResponse, now)}` : 'No response recorded yet';
      if (plc.status === 'no-response') items.push({ id: `${plc.key}-no-response`, severity: 'critical', title: 'PLC not responding', source, time, at });
      else if (plc.status === 'stale') items.push({ id: `${plc.key}-stale`, severity: 'warning', title: 'PLC reporting late', source, time, at });
      else if (plc.status === 'not-checked' && plc.sensors.length > 0) items.push({ id: `${plc.key}-unchecked`, severity: 'info', title: 'Waiting for first status check', source, time, at });
    }
    return items.sort((a, b) => rank[a.severity] - rank[b.severity] || b.at - a.at);
  }

  const DAY = 24 * 60 * 60_000;

  /** Alerts from the last 24 hours. An alert for a PLC that has never responded has no time and is ongoing, so it is kept. */
  const alertsLast24h = (alerts, now = Date.now()) => alerts.filter((a) => a.at === 0 || now - a.at <= DAY);

  A.data.alerts = { buildAlerts, alertsLast24h };
})();
