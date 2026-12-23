/*
 * Sign-in (index.html): the Site ID and password the web portal generates when a site is created. No people, roles or
 * registration. Optional: it connects this PC to arcadesolutions.in; the dashboard can be viewed without it.
 * The service (app.py) checks the credentials with the website and keeps the session in the OS keyring.
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;
  const store = A.data.store;

  if (store.getLogin()) { A.nav.go('overview'); return; }

  const state = { siteId: '', password: '', show: false, errors: {}, formError: null, busy: false };

  function formHtml() {
    const { Input, Button, Icon, Alert } = Object.assign({}, A.components, { Icon: A.icons.Icon });
    return (state.formError ? Alert({ type: 'error', placement: 'inline', className: 'auth-error', title: esc(state.formError) }) : '')
      + Input({
        id: 'signin-site-id', label: 'Site ID', required: true, disabled: state.busy,
        status: state.errors.siteId ? 'error' : 'default', hint: state.errors.siteId ? esc(state.errors.siteId) : undefined,
        input: { autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', placeholder: 'e.g. elecdesign-nashik-plant-k7m4', value: state.siteId },
      })
      + Input({
        id: 'signin-password', label: 'Password', required: true, disabled: state.busy,
        status: state.errors.password ? 'error' : 'default', hint: state.errors.password ? esc(state.errors.password) : undefined,
        input: { autocomplete: 'current-password', placeholder: 'Enter your password', type: state.show ? 'text' : 'password', value: state.password },
        trailingAddon: Button({
          variant: 'tertiary', icon: state.show ? 'eye-off' : 'eye', iconPosition: 'only', className: 'password-toggle', disabled: state.busy,
          attrs: { 'aria-label': state.show ? 'Hide password' : 'Show password', 'aria-pressed': state.show ? 'true' : 'false', 'data-toggle-password': true },
        }),
      })
      + Button({ htmlType: 'submit', size: 'lg', loading: state.busy, className: 'auth-submit', children: `Sign in ${Icon('arrow-right', { size: 18 })}` });
  }

  const root = document.getElementById('root');
  root.innerHTML = A.components.AuthLayout.render({
    titleId: 'signin-title',
    art: { title: 'Every PLC and sensor, set up once.', text: 'Configure your plant, its PLC connections and sensor mappings for the collector, then keep each PLC’s config file safe.' },
    children: '<h1 id="signin-title">Welcome back</h1>'
      + '<p class="auth-intro">Sign in with the Site ID and password from the web portal to send this plant’s readings to arcadesolutions.in. You can also view the dashboard without signing in.</p>'
      + '<form novalidate></form>'
      + `<p class="auth-footnote"><a href="${A.nav.href('overview')}">View the dashboard without signing in</a></p>`,
  });
  A.components.AuthLayout.init(root);
  const form = root.querySelector('form');

  /** Re-renders the form and keeps focus and the caret where they were. */
  function render() {
    const active = document.activeElement;
    const id = active && form.contains(active) ? active.id || active.className : null;
    const caret = active && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
    form.innerHTML = formHtml();
    if (!id) return;
    const next = form.querySelector(`#${CSS.escape(id)}`) || form.querySelector(`.${CSS.escape(id.split(' ').pop())}`);
    if (next && !next.disabled) {
      next.focus();
      if (caret && typeof next.setSelectionRange === 'function') { try { next.setSelectionRange(caret[0], caret[1]); } catch (e) { /* not a text input */ } }
    }
  }

  form.addEventListener('input', (e) => {
    if (e.target.id === 'signin-site-id') { state.siteId = e.target.value; if (state.errors.siteId) { state.errors.siteId = undefined; render(); } }
    else if (e.target.id === 'signin-password') { state.password = e.target.value; if (state.errors.password) { state.errors.password = undefined; render(); } }
  });

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-toggle-password]')) { state.show = !state.show; render(); }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busy) return;
    const found = {};
    const siteId = state.siteId.trim();
    if (!siteId) found.siteId = 'Enter your Site ID.';
    if (!state.password) found.password = 'Enter your password.';
    state.errors = found;
    state.formError = null;
    if (found.siteId || found.password) {
      render();
      requestAnimationFrame(() => { const bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); });
      return;
    }
    state.busy = true;
    render();
    try {
      await store.signIn(siteId, state.password);
      A.nav.go('overview');
    } catch (err) {
      state.formError = err instanceof store.ApiError ? err.message : 'Something went wrong. Try again.';
      state.busy = false;
      render();
    }
  });

  render();
})();
