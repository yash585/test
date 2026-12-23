/*
 * AppShell: turns the `data-component` placeholders in a screen's HTML into the real navbar and sidebar for the
 * signed-in plant, and keeps the sidebar's alert count and the navbar's Live / Offline badge in step with the data.
 *   <div data-component="navbar"></div>
 *   <div data-component="sidebar" data-tab="overview"></div>
 */
(function () {
  const A = window.Arcade;
  const { isLive } = A.data.format;
  const { COMPANY_NAME } = A.data.fixtures;

  /** A plant is Live when at least one of its PLCs is Live, otherwise Offline. */
  const plantIsLive = (plant) => plant.plcs.some((p) => isLive(p.status));

  const badge = (offline) => A.components.Badge({ size: 'sm', color: offline ? 'error' : 'success', dot: true, children: offline ? 'Offline' : 'Live' });

  /**
   * `options.plant` / `options.siteId` override the live data (the sign-in preview has none).
   * Viewing needs no login: `siteId` is null until the website login is done.
   */
  function mount(options) {
    const o = options || {};
    const plant = o.plant || A.data.store.getPlant();
    const login = A.data.store.getLogin();
    const siteId = o.siteId || (login ? login.siteId : null);
    let tab = null;
    let shownOffline = !plantIsLive(plant);
    let shownAlerts = A.data.alerts.buildAlerts(plant).length;
    A.util.$$('[data-component]').forEach((el) => {
      const name = el.getAttribute('data-component');
      if (name === 'navbar') {
        const next = A.util.replaceWith(el, A.components.Navbar.render({ companyName: COMPANY_NAME, siteName: plant.name, siteId, offline: shownOffline }));
        A.components.Navbar.init(next);
      } else if (name === 'sidebar') {
        tab = el.getAttribute('data-tab');
        A.util.replaceWith(el, A.components.Sidebar({ tab, alertCount: shownAlerts }));
      }
    });

    if (o.plant) return; // static preview: nothing to keep current
    A.data.store.onChange(() => {
      const now = A.data.store.getPlant();
      const offline = !plantIsLive(now);
      const alerts = A.data.alerts.buildAlerts(now).length;
      const badgeEl = document.querySelector('.topbar-brand .ui-badge');
      if (offline !== shownOffline && badgeEl) { shownOffline = offline; A.util.replaceWith(badgeEl, badge(offline)); }
      const sidebarEl = document.querySelector('.sidebar');
      if (alerts !== shownAlerts && sidebarEl) { shownAlerts = alerts; A.util.replaceWith(sidebarEl, A.components.Sidebar({ tab, alertCount: alerts })); }
    });
  }

  A.components.AppShell = { mount, plantIsLive };
})();
