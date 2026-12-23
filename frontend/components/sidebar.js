/* Sidebar: fixed 240px navigation. Overview, Equipments and Alerts on top, Help & support pinned to the bottom. */
(function () {
  const A = window.Arcade;

  const MAIN = [
    { tab: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { tab: 'equipments', label: 'Equipments', icon: 'cpu' },
    { tab: 'alerts', label: 'Alerts', icon: 'bell' },
  ];
  const BOTTOM = [{ tab: 'help', label: 'Help & support', icon: 'circle-help' }];

  function Sidebar({ tab, alertCount }) {
    const item = (i) => A.components.Button({
      variant: 'tertiary', icon: i.icon, iconPosition: 'leading', className: `nav-item${tab === i.tab ? ' is-active' : ''}`,
      attrs: { 'aria-current': tab === i.tab ? 'page' : null, 'data-nav': i.tab },
      children: i.label + (i.tab === 'alerts' && alertCount > 0 ? A.components.BadgeCount({ count: alertCount, color: 'neutral', className: 'nav-count' }) : ''),
    });
    return '<aside class="sidebar">'
      + `<nav class="side-nav" aria-label="Main navigation">${MAIN.map(item).join('')}</nav>`
      + `<nav class="sidebar-bottom" aria-label="Support">${BOTTOM.map(item).join('')}</nav>`
      + '</aside>';
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-nav]');
    if (btn && !btn.classList.contains('is-active')) A.nav.go(btn.dataset.nav);
  });

  A.components.Sidebar = Sidebar;
})();
