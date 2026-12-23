/*
 * AccordionCard: a header button (title, flipping chevron) over an animated panel. One card open at a time in a group;
 * toggling is wired once for every `.acc-card` on the page.
 */
(function () {
  const A = window.Arcade;
  const { uid } = A.util;

  /** `title` is plain text already escaped by the caller; `children` is HTML. */
  function AccordionCard({ title, children, open }) {
    const id = uid('acc');
    return `<div class="acc-card${open ? ' is-open' : ''}">`
      + `<button type="button" class="acc-trigger" id="${id}-h" aria-expanded="${open ? 'true' : 'false'}" aria-controls="${id}-p">`
      + `<span class="acc-title">${title}</span>${A.icons.Icon('chevron-down', { size: 18, className: 'acc-chevron' })}</button>`
      + `<div class="acc-panel" id="${id}-p" role="region" aria-labelledby="${id}-h"><div class="acc-panel__inner"><div class="acc-content">${children}</div></div></div>`
      + '</div>';
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest && e.target.closest('.acc-trigger');
    if (!trigger) return;
    const card = trigger.closest('.acc-card');
    const wasOpen = card.classList.contains('is-open');
    const list = card.parentElement;
    list.querySelectorAll('.acc-card.is-open').forEach((c) => {
      c.classList.remove('is-open');
      c.querySelector('.acc-trigger').setAttribute('aria-expanded', 'false');
    });
    if (!wasOpen) {
      card.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });

  A.components.AccordionCard = AccordionCard;
})();
