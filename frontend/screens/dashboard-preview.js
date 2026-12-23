/*
 * Dashboard preview: the signed-in Overview on its own, with no session. The sign-in screen embeds this page (scaled down,
 * non-interactive) as its product mockup.
 */
(function () {
  const A = window.Arcade;
  const { buildFixturePlants, DEMO_ACCOUNT } = A.data.fixtures;
  const { buildAlerts, alertsLast24h } = A.data.alerts;

  const plant = buildFixturePlants(Date.now())[0];
  A.components.AppShell.mount({ plant, siteId: DEMO_ACCOUNT.siteId });
  document.getElementById('screen').innerHTML = A.components.PageHeading({ title: 'Overview', subtitle: `${plant.name} · ${plant.location}` })
    + A.components.OverviewSummary(plant, alertsLast24h(buildAlerts(plant)));
})();
