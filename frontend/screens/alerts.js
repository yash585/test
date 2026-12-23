/* Alerts: read-only list of every current alert, most serious first. Updates live. */
(function () {
  const A = window.Arcade;
  if (!A.data.store.requireLogin()) return;

  A.components.AppShell.mount();
  const screen = document.getElementById('screen');

  function render() {
    screen.innerHTML = A.components.PageHeading({ title: 'Alerts', subtitle: 'Problems and notices from your PLCs and sensors.' })
      + A.components.AlertList({ alerts: A.data.alerts.buildAlerts(A.data.store.getPlant()) });
  }

  render();
  A.data.store.onChange(render);
})();
