/*
 * NavbarSearch: centred search over the plant's PLCs and sensors (name, type, ID, address).
 * Picking a result opens that PLC's sensors or the sensor's details.
 */
(function () {
  const A = window.Arcade;
  const { esc, uid } = A.util;
  const MAX_HITS = 8;

  function NavbarSearch() {
    const listId = uid('search-results');
    return `<div class="topbar-search" role="search" data-search data-list-id="${listId}">`
      + A.components.Input({
        leadingIcon: 'search',
        input: { type: 'search', placeholder: 'Search PLCs and sensors', 'aria-label': 'Search PLCs and sensors', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': listId, value: '' },
      })
      + '</div>';
  }

  function findHits(plant, query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const match = (...fields) => fields.some((f) => f && f.toLowerCase().includes(q));
    const out = [];
    for (const plc of plant.plcs) {
      if (match(plc.name, plc.id, plc.type, plc.ipAddress)) out.push({ id: plc.key, label: plc.name, detail: `PLC · ${plc.id}`, icon: 'cpu', go: () => A.nav.go('sensors', { plc: plc.key }) });
      for (const s of plc.sensors) {
        if (match(s.name, s.type, s.memoryAddress)) out.push({ id: s.key, label: s.name, detail: `Sensor · ${plc.name}`, icon: 'radio', go: () => A.nav.go('sensor-detail', { plc: plc.key, sensor: s.key }) });
      }
    }
    return out.slice(0, MAX_HITS);
  }

  function init(root) {
    const input = root.querySelector('input');
    const listId = root.dataset.listId;
    let open = false;
    let active = 0;
    let hits = [];

    const render = () => {
      const query = input.value;
      const showList = open && query.trim() !== '';
      input.setAttribute('aria-expanded', showList ? 'true' : 'false');
      if (showList && hits[active]) input.setAttribute('aria-activedescendant', `${listId}-${hits[active].id}`);
      else input.removeAttribute('aria-activedescendant');
      let list = root.querySelector('.topbar-search__results');
      if (!showList) { if (list) list.remove(); return; }
      if (!list) {
        root.insertAdjacentHTML('beforeend', `<ul id="${listId}" role="listbox" aria-label="Search results" class="topbar-search__results"></ul>`);
        list = root.querySelector('.topbar-search__results');
      }
      list.innerHTML = (hits.length === 0 ? `<li class="topbar-search__empty" role="presentation">No PLCs or sensors match "${esc(query.trim())}".</li>` : '')
        + hits.map((h, i) => `<li id="${listId}-${h.id}" role="option" aria-selected="${i === active}" class="topbar-search__hit${i === active ? ' is-active' : ''}" data-hit="${i}">`
          + `${A.icons.Icon(h.icon, { size: 16 })}<span class="topbar-search__label">${esc(h.label)}</span><span class="topbar-search__detail">${esc(h.detail)}</span></li>`).join('');
    };

    const choose = (hit) => { open = false; input.value = ''; hit.go(); };

    input.addEventListener('input', () => { hits = findHits(A.data.store.getPlant(), input.value); open = true; active = 0; render(); });
    input.addEventListener('focus', () => { open = true; render(); });
    input.addEventListener('keydown', (e) => {
      const showList = open && input.value.trim() !== '';
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); open = true; active = (active + 1) % hits.length; render(); }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); active = (active - 1 + hits.length) % hits.length; render(); }
      else if (e.key === 'Enter' && showList && hits[active]) { e.preventDefault(); choose(hits[active]); }
      else if (e.key === 'Escape') { if (showList) { e.preventDefault(); open = false; render(); } else { input.value = ''; } }
    });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { open = false; render(); } });
    root.addEventListener('mousedown', (e) => { if (e.target.closest('.topbar-search__hit')) e.preventDefault(); });
    root.addEventListener('mouseover', (e) => {
      const li = e.target.closest('.topbar-search__hit');
      if (li && Number(li.dataset.hit) !== active) { active = Number(li.dataset.hit); render(); }
    });
    root.addEventListener('click', (e) => {
      const li = e.target.closest('.topbar-search__hit');
      if (li) choose(hits[Number(li.dataset.hit)]);
    });
  }

  A.components.NavbarSearch = { render: NavbarSearch, init };
})();
