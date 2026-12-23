/*
 * OverviewSummary: everything on the Overview screen under the page heading: three KPI cards, the plant details panel and the
 * alerts from the last 24 hours. Shared by screens/overview.html and the sign-in dashboard preview.
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;
  const { isLive } = A.data.format;
  const { plantIsLive } = A.components.AppShell;

  /** Counts for one plant. Live means the controller responded with current readings; every other state is Offline. */
  function plantStats(plant) {
    const sensors = plant.plcs.flatMap((p) => p.sensors);
    const live = plant.plcs.filter((p) => isLive(p.status)).length;
    const liveSensors = sensors.filter((x) => isLive(x.status)).length;
    return { plcs: plant.plcs.length, live, offline: plant.plcs.length - live, sensors: sensors.length, liveSensors, offlineSensors: sensors.length - liveSensors };
  }

  /** `alerts` are the alerts from the last 24 hours. */
  function OverviewSummary(plant, alerts) {
    const s = plantStats(plant);
    const live = plantIsLive(plant);
    const { KpiCard, Badge, Button, AlertList } = A.components;
    return `<section class="metric-grid metric-grid--3" aria-label="${esc(`Summary for ${plant.name}`)}">`
      + KpiCard({ className: 'metric-card', label: 'PLCs live', value: `${s.live} / ${s.plcs}`, icon: 'cpu',
        trend: s.plcs && !s.offline ? { direction: 'up', delta: 'All', note: 'live' } : { direction: 'flat', delta: String(s.offline), note: 'offline' } })
      + KpiCard({ className: 'metric-card', label: 'Sensors live', value: `${s.liveSensors} / ${s.sensors}`, icon: 'radio', trend: { direction: 'flat', delta: String(s.offlineSensors), note: 'offline' } })
      + KpiCard({ className: 'metric-card', label: 'PLCs offline', value: String(s.offline), icon: 'triangle-alert', trend: { direction: 'flat', delta: String(s.plcs), note: s.plcs === 1 ? 'PLC in total' : 'PLCs in total' } })
      + '</section>'
      + '<section class="panel page-panel" aria-label="Plant details">'
      + `<div class="panel-heading"><div><h2>Plant details</h2><p>${esc(plant.name)}</p></div></div>`
      + '<dl class="detail-list plant-details">'
      + `<div><dt>Status</dt><dd>${Badge({ size: 'sm', color: live ? 'success' : 'error', dot: true, children: live ? 'Live' : 'Offline' })}</dd></div>`
      + `<div><dt>Location</dt><dd>${esc(plant.location)}</dd></div>`
      + `<div><dt>Plant phone</dt><dd>${esc(plant.phone)}</dd></div>`
      + `<div><dt>PLCs</dt><dd>${s.plcs}</dd></div>`
      + `<div><dt>Sensors</dt><dd>${s.sensors}</dd></div>`
      + '</dl></section>'
      + '<section class="panel page-panel recent-alerts" aria-labelledby="recent-alerts-title">'
      + `<div class="panel-heading recent-alerts__heading"><div><h2 id="recent-alerts-title">Alerts in the last 24 hours</h2><p>${esc(alerts.length ? `${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'} from ${plant.name}` : plant.name)}</p></div>`
      + Button({ variant: 'outline', children: 'View all alerts', attrs: { 'data-view-alerts': true } }) + '</div>'
      + AlertList({ alerts, emptyDescription: 'No alerts in the last 24 hours. Everything is running normally.' })
      + '</section>';
  }

  A.components.OverviewSummary = OverviewSummary;
})();
