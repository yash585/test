/*
 * Modal dialog: scrim + panel with a featured icon, title, description, a body slot and Cancel / primary actions.
 *
 *   const dialog = Arcade.components.Modal.open({
 *     icon: 'cpu', title: 'Add PLC', description: '…', submitLabel: 'Add PLC', width: 480,
 *     body: () => '<form>…</form>',      // HTML for the body slot; called again by dialog.refresh()
 *     onRender: (bodyEl) => {},          // re-wire controls after every (re)render
 *     onSubmit: () => {},                // primary action
 *   });
 *   dialog.busy = true; dialog.error = 'Could not save'; dialog.refresh();
 *   dialog.close();
 *
 * While busy, Escape, the close button and the scrim are ignored and the buttons are disabled / loading.
 * Focus moves into the dialog, Tab stays inside it, and focus returns to the opener on close.
 */
(function () {
  const A = window.Arcade;
  const { cx, esc, uid } = A.util;
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([hidden]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const EXIT_MS = 140;

  function open(o) {
    const tone = o.destructive ? 'error' : (o.tone || 'info');
    const id = uid('dialog');
    const dialog = { busy: false, error: null, errorTitle: o.errorTitle || 'Could not save' };
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;

    const actions = () => {
      const Button = A.components.Button;
      return Button({ variant: 'outline', disabled: dialog.busy, children: esc(o.cancelLabel || 'Cancel'), attrs: { 'data-modal-cancel': true } })
        + Button({ variant: o.destructive ? 'destructive' : 'primary', loading: dialog.busy, children: esc(o.submitLabel), attrs: { 'data-modal-submit': true } });
    };
    const body = () => `<div class="dialog-body">${dialog.error ? A.components.Alert({ type: 'error', title: esc(dialog.errorTitle), message: esc(dialog.error) }) : ''}${o.body ? o.body() : ''}</div>`;

    const scrim = document.createElement('div');
    scrim.className = 'ui-modal-scrim';
    scrim.setAttribute('data-state', 'closed');
    scrim.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1" class="${cx('ui-modal', `ui-modal--${tone}`)}" style="width: ${o.width || 480}px;" data-state="closed" aria-labelledby="${id}-title"${o.description ? ` aria-describedby="${id}-desc"` : ''}>`
      + A.components.Rings(A.components.MODAL_RINGS)
      + A.components.FeaturedIcon({ tone, icon: o.icon || (o.destructive ? 'trash-2' : undefined), size: 44 })
      + `<div class="ui-modal__text"><h2 class="ui-text-heading-h3-page-title" id="${id}-title">${esc(o.title)}</h2>${o.description ? `<p class="ui-text-body-default ui-modal__desc" id="${id}-desc">${esc(o.description)}</p>` : ''}</div>`
      + body()
      + `<div class="ui-modal__actions">${actions()}</div>`
      + `<button type="button" class="ui-modal__close" aria-label="Close">${A.icons.Icon('x', { size: 18 })}</button>`
      + '</div>';
    const panel = scrim.firstElementChild;

    const guardedClose = () => { if (!dialog.busy) dialog.close(); };

    dialog.el = panel;
    dialog.refresh = () => {
      const current = panel.querySelector('.dialog-body');
      const holder = document.createElement('template');
      holder.innerHTML = body();
      current.replaceWith(holder.content.firstElementChild);
      panel.querySelector('.ui-modal__actions').innerHTML = actions();
      if (o.onRender) o.onRender(panel.querySelector('.dialog-body'));
      // a disabled primary button drops focus; keep it inside the dialog while busy
      if (dialog.busy && !panel.contains(document.activeElement)) panel.focus();
    };
    dialog.close = () => {
      document.removeEventListener('keydown', onKeyDown);
      scrim.setAttribute('data-state', 'closed');
      panel.setAttribute('data-state', 'closed');
      setTimeout(() => {
        scrim.remove();
        document.body.style.overflow = overflow;
        if (opener && opener.focus) opener.focus();
        if (o.onClose) o.onClose();
      }, EXIT_MS);
    };

    function onKeyDown(e) {
      if (e.key === 'Escape') { guardedClose(); return; }
      if (e.key !== 'Tab') return;
      const items = Array.from(panel.querySelectorAll(FOCUSABLE));
      if (items.length === 0) { e.preventDefault(); panel.focus(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = panel.contains(active) && active !== panel;
      if (e.shiftKey && (!inside || active === first)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (!inside || active === last)) { e.preventDefault(); first.focus(); }
    }

    panel.addEventListener('click', (e) => {
      if (e.target.closest('.ui-modal__close')) guardedClose();
      else if (e.target.closest('[data-modal-cancel]')) guardedClose();
      else if (e.target.closest('[data-modal-submit]')) { if (o.onSubmit) o.onSubmit(); }
    });
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim) guardedClose(); });
    document.addEventListener('keydown', onKeyDown);

    document.body.appendChild(scrim);
    document.body.style.overflow = 'hidden';
    if (o.onRender) o.onRender(panel.querySelector('.dialog-body'));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scrim.setAttribute('data-state', 'open');
      panel.setAttribute('data-state', 'open');
    }));
    panel.focus();
    requestAnimationFrame(() => {
      const target = panel.querySelector('.dialog-body ' + FOCUSABLE.split(',').join(', .dialog-body '));
      (target || panel).focus();
    });
    return dialog;
  }

  A.components.Modal = { open };
})();
