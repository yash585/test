/*
 * Loads the shared scripts in order, then the screen script. Each page only needs:
 *   <script src="../js/core/bootstrap.js" data-screen="overview"></script>
 * Scripts are plain classic scripts (no modules), so the prototype also works when index.html is opened straight from disk.
 * To add a component, create components/<name>.js (+ .css) and add it to the lists below and to the page's <link> tags.
 */
(function () {
  const self = document.currentScript;
  // absolute URL of the prototype root, worked out from where this file was loaded (works over http and file://)
  const root = self.src.split('?')[0].replace(/\/js\/core\/bootstrap\.js$/, '');
  if (window.Arcade && window.Arcade.root !== undefined) return; // already bootstrapped
  window.Arcade = window.Arcade || {};
  window.Arcade.root = root;

  const files = [
    'js/core/util.js', 'js/core/icons.js', 'js/core/theme.js', 'js/core/nav.js',
    // data
    'js/data/fixtures.js', 'js/data/format.js', 'js/data/alerts.js', 'js/data/validation.js', 'js/data/configFile.js', 'js/data/csv.js', 'js/data/store.js',
    // design-system components
    'components/loading-icon.js', 'components/button.js', 'components/field.js', 'components/badge.js', 'components/trend-indicator.js',
    'components/kpi-card.js', 'components/avatar.js', 'components/empty-state.js', 'components/featured-icon.js', 'components/alert.js',
    'components/dropzone.js', 'components/file-item.js', 'components/toast.js', 'components/charts.js', 'components/table.js',
    'components/accordion.js', 'components/modal.js',
    // app components
    'components/brand.js', 'components/account-menu.js', 'components/navbar-search.js', 'components/navbar.js', 'components/sidebar.js',
    'components/page-heading.js', 'components/screen-header.js', 'components/reading-chart.js', 'components/auth-layout.js', 'components/alert-list.js',
    'components/plc-dialog.js', 'components/app-shell.js', 'components/overview-summary.js',
  ];
  const screen = self.getAttribute('data-screen');

  function load(file) {
    const el = document.createElement('script');
    el.src = `${root}/${file}`;
    el.async = false; // keep execution order
    document.body.appendChild(el);
    return el;
  }

  // The screen script runs only after the shared scripts AND the first load of the plant from the desktop service,
  // so screens can keep calling Arcade.data.store.getPlant() synchronously.
  function startScreen() {
    if (!screen) return;
    const run = () => load(screen === 'signin' ? 'screens/signin.js' : `screens/${screen}.js`);
    const store = window.Arcade.data.store;
    if (screen === 'preview' || screen === 'dashboard-preview' || !store) { run(); return; } // the sign-in art uses fixtures only
    store.init({ live: screen !== 'signin' }).then(run, run);
  }

  const loaded = files.map(load);
  loaded[loaded.length - 1].addEventListener('load', startScreen);
})();
