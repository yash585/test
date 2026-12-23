/*
 * AccountMenu: avatar-only button that opens a menu with the plant name, Site ID and Sign out.
 * Escape and outside clicks close it (Escape returns focus to the button); arrow keys move between items.
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;

  const initialsOf = (name) => name.trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');

  function popover(name, detail, signedIn) {
    return '<div class="menu-popover account-popover" role="menu">'
      + `<div class="account-popover__head">${A.components.Avatar({ size: 'lg', initials: initialsOf(name) })}<span><strong>${esc(name)}</strong><small>${esc(detail)}</small></span></div>`
      + '<hr>'
      + `<button type="button" role="menuitem" data-sign-out><span><strong>${signedIn ? 'Sign out' : 'Sign in'}</strong></span>${A.icons.Icon(signedIn ? 'log-out' : 'arrow-right', { size: 18 })}</button>`
      + '</div>';
  }

  function AccountMenu({ name, detail, signedIn }) {
    return `<div class="popover-wrap" data-account-menu data-name="${esc(name)}" data-detail="${esc(detail)}" data-signed-in="${signedIn ? '1' : '0'}">`
      + `<button type="button" class="account-button" aria-label="Account menu" aria-haspopup="menu" aria-expanded="false" data-account-toggle>${A.components.Avatar({ size: 'md', initials: initialsOf(name) })}</button>`
      + '</div>';
  }

  function setOpen(root, open) {
    const button = root.querySelector('[data-account-toggle]');
    const existing = root.querySelector('.account-popover');
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && !existing) {
      button.insertAdjacentHTML('afterend', popover(root.dataset.name, root.dataset.detail, root.dataset.signedIn === '1'));
      const first = root.querySelector('[role="menuitem"]');
      if (first) first.focus();
    } else if (!open && existing) {
      existing.remove();
    }
  }

  document.addEventListener('click', (e) => {
    const root = e.target.closest && e.target.closest('[data-account-menu]');
    if (e.target.closest && e.target.closest('[data-sign-out]')) {
      // "Sign out" when signed in to the website, otherwise the same button reads "Sign in" and opens the sign-in page
      if (root && root.dataset.signedIn === '1') A.data.store.signOut().then(() => A.nav.go('signin'));
      else A.nav.go('signin');
      return;
    }
    if (root && e.target.closest('[data-account-toggle]')) { setOpen(root, !root.querySelector('.account-popover')); return; }
  });

  document.addEventListener('mousedown', (e) => {
    A.util.$$('[data-account-menu]').forEach((root) => { if (!root.contains(e.target)) setOpen(root, false); });
  });

  document.addEventListener('keydown', (e) => {
    const root = e.target.closest && e.target.closest('[data-account-menu]');
    if (!root) return;
    const open = !!root.querySelector('.account-popover');
    if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(root, false); root.querySelector('[data-account-toggle]').focus(); return; }
    if (!open) return;
    const items = A.util.$$('[role="menuitem"]', root);
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Tab') setOpen(root, false);
  });

  A.components.AccountMenu = AccountMenu;
})();
