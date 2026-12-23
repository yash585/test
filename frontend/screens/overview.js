/* Overview: KPI cards, plant details and the alerts from the last 24 hours. Updates live as readings arrive. */
(function () {
  const A = window.Arcade;
  if (!A.data.store.requireLogin()) return;
  const { buildAlerts, alertsLast24h } = A.data.alerts;

  A.components.AppShell.mount();
  const screen = document.getElementById('screen');

  function render() {
    const plant = A.data.store.getPlant();
    screen.innerHTML = A.components.PageHeading({ title: 'Overview', subtitle: `${plant.name} · ${plant.location}` })
      + A.components.OverviewSummary(plant, alertsLast24h(buildAlerts(plant)));
  }

  screen.addEventListener('click', (e) => { if (e.target.closest('[data-view-alerts]')) A.nav.go('alerts'); });
  render();
  A.data.store.onChange(render);
})();
