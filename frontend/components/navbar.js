/*
 * Navbar (top bar): arcade mark, divider, company name and a Live / Offline badge on the left; the search in the centre;
 * date and time, a divider, the light/dark toggle and the avatar account menu on the right.
 * A login belongs to one plant, so there is no plant selector.
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;

  const DATE = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
  const TIME = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  /** "Saturday, Dec 5, 2026: 10:30AM" */
  const formatNow = (d) => `${DATE.format(d)}: ${TIME.format(d).replace(/\s/g, '')}`;

  function Navbar({ companyName, siteName, siteId, offline }) {
    const dark = A.theme.get() === 'dark';
    const now = new Date();
    return '<header class="topbar topbar--search">'
      + '<div class="topbar-brand">'
      + A.components.Brand()
      + '<span class="topbar-divider" aria-hidden="true"></span>'
      + `<span class="topbar-company" title="${esc(companyName)}">${esc(companyName)}</span>`
      + A.components.Badge({ size: 'sm', color: offline ? 'error' : 'success', dot: true, children: offline ? 'Offline' : 'Live' })
      + '</div>'
      + A.components.NavbarSearch.render()
      + '<div class="topbar-actions">'
      + `<time class="topbar-clock" datetime="${now.toISOString()}" data-clock>${formatNow(now)}</time>`
      + '<span class="topbar-divider topbar-clock-divider" aria-hidden="true"></span>'
      + A.components.Button({ variant: 'tertiary', icon: dark ? 'sun' : 'moon', iconPosition: 'only', className: 'icon-button', attrs: { 'aria-label': dark ? 'Switch to light mode' : 'Switch to dark mode', 'data-theme-toggle': true } })
      + A.components.AccountMenu({ name: siteName, detail: siteId ? `Site ID ${siteId}` : 'Not signed in to arcadesolutions.in', signedIn: !!siteId })
      + '</div></header>';
  }

  /** Starts the clock and wires the search inside a freshly mounted navbar. */
  function init(root) {
    const search = root.querySelector('[data-search]');
    if (search) A.components.NavbarSearch.init(search);
    const clock = root.querySelector('[data-clock]');
    if (clock) {
      setInterval(() => {
        const now = new Date();
        clock.textContent = formatNow(now);
        clock.setAttribute('datetime', now.toISOString());
      }, 15000);
    }
  }

  A.components.Navbar = { render: Navbar, init, formatNow };
})();
