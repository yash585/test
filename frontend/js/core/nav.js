/*
 * Page navigation. Each screen is its own HTML file; this maps screen names to paths and builds links.
 * `Arcade.root` is the absolute URL of the prototype folder, set by js/core/bootstrap.js.
 */
(function () {
  const A = window.Arcade;
  const ROUTES = {
    signin: 'index.html',
    overview: 'screens/overview.html',
    equipments: 'screens/equipments.html',
    sensors: 'screens/sensors.html',
    'sensor-detail': 'screens/sensor-detail.html',
    alerts: 'screens/alerts.html',
    help: 'screens/help.html',
    preview: 'screens/dashboard-preview.html',
  };

  function href(name, params) {
    const query = params ? '?' + Object.keys(params).map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&') : '';
    return `${A.root}/${ROUTES[name]}${query}`;
  }

  A.nav = {
    href,
    go(name, params) { window.location.href = href(name, params); },
    param(name) { return new URLSearchParams(window.location.search).get(name); },
  };
})();
