/*
 * ReadingChart: interactive line chart drawn as inline SVG from a sensor's readings.
 * Shows 24 readings at a time. Drag sideways, hold Shift and scroll (or swipe sideways on a trackpad) or use the arrow
 * keys to move back through older readings. Hover, touch or the arrow keys put a guide line and a point on a reading and
 * show a chip with its date, time and value. The value axis fits all readings so it stays put while panning.
 *
 *   container.innerHTML = ReadingChart.render();
 *   ReadingChart.mount(container.querySelector('[data-reading-chart]'), { readings, name, unit });
 */
(function () {
  const A = window.Arcade;
  const { esc } = A.util;
  const { formatChartLabel } = A.data.format;

  const H = 280;
  const ML = 52;
  const MR = 16;
  const MT = 16;
  const MB = 34;
  const TICKS = 5;
  const VISIBLE = 24; // readings in view at once
  const LABEL_EVERY = 3;
  const fullTime = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

  /** Axis range that fits the values with a little headroom, on equal steps (1, 2, 2.5 or 5 times a power of ten). */
  function niceRange(values) {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const span = hi - lo || Math.abs(hi) * 0.1 || 1;
    const p = 10 ** Math.floor(Math.log10(span / (TICKS - 1)));
    for (const m of [1, 2, 2.5, 5, 10, 20, 25, 50, 100]) {
      const step = m * p;
      const min = Math.floor((lo - span * 0.1) / step) * step;
      if (min + (TICKS - 1) * step >= hi + span * 0.05) return { min, max: min + (TICKS - 1) * step, step };
    }
    return { min: lo, max: hi, step: span / (TICKS - 1) };
  }

  const render = () => '<div class="reading-chart-block" data-reading-chart></div>';

  function mount(block, { readings, name, unit = '' }) {
    const data = [...readings].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
    const n = data.length;
    const visible = Math.min(VISIBLE, n);
    const maxStart = Math.max(0, n - visible);
    const range = n ? niceRange(data.map((r) => r.value)) : { min: 0, max: 1, step: 0.25 };
    let width = 800;
    let start = maxStart; // index (fractional while dragging) of the first reading in view
    let active = null;
    let dragging = false;
    let drag = null;

    block.innerHTML = `<div class="reading-chart" tabindex="0" role="group" aria-label="${esc(name)} chart. Left and right arrow keys read each value and move through older readings."></div>`
      + (n > visible ? '<div class="reading-chart__hint ui-text-caption-default"></div>' : '');
    const wrap = block.querySelector('.reading-chart');
    const hint = block.querySelector('.reading-chart__hint');

    const clamp = (v) => Math.min(maxStart, Math.max(0, v));
    const plotW = () => width - ML - MR;
    const plotH = H - MT - MB;
    const spacing = () => (visible > 1 ? plotW() / (visible - 1) : plotW());
    const x = (i) => ML + (i - start) * spacing();
    const y = (v) => MT + plotH * (1 - (v - range.min) / (range.max - range.min));
    const valueText = (v) => `${Math.round(v * 100) / 100}${unit ? ` ${unit}` : ''}`;
    const indexAt = (clientX) => {
      const box = wrap.getBoundingClientRect();
      if (n === 0) return null;
      return Math.min(n - 1, Math.max(0, Math.round(start + (clientX - box.left - ML) / spacing())));
    };

    function draw() {
      const lo = Math.max(0, Math.floor(start) - 1);
      const hi = Math.min(n - 1, Math.ceil(start + visible - 1) + 1);
      const inView = data.slice(lo, hi + 1);
      const line = inView.map((r, k) => `${k ? 'L' : 'M'}${x(lo + k).toFixed(1)},${y(r.value).toFixed(1)}`).join(' ');
      const area = inView.length ? `${line} L${x(hi).toFixed(1)},${MT + plotH} L${x(lo).toFixed(1)},${MT + plotH} Z` : '';
      const decimals = range.step < 1 ? (range.step < 0.1 ? 2 : 1) : 0;
      const point = active === null ? null : data[active];
      const px = active === null ? 0 : x(active);
      const py = point ? y(point.value) : 0;
      const placed = point && px >= ML - 1 && px <= width - MR + 1;
      const place = `${px < 110 ? 'is-left' : px > width - 110 ? 'is-right' : ''} ${py < 96 ? 'is-below' : ''}`;

      const ticks = Array.from({ length: TICKS }, (_, i) => {
        const v = range.min + range.step * i;
        return `<g><line x1="${ML}" x2="${width - MR}" y1="${y(v)}" y2="${y(v)}" class="ui-chart__grid"></line>`
          + `<text x="${ML - 10}" y="${y(v) + 4}" text-anchor="end" class="ui-chart__tick ui-text-caption-default">${Number(v.toFixed(decimals))}</text></g>`;
      }).join('');
      const labels = inView.map((r, k) => ((lo + k) % LABEL_EVERY === 0
        ? `<text x="${x(lo + k)}" y="${H - 10}" text-anchor="middle" class="ui-chart__tick ui-text-caption-default">${esc(formatChartLabel(r.recordedAt, false))}</text>` : '')).join('');

      wrap.className = `reading-chart ${dragging ? 'is-dragging' : ''}`;
      wrap.innerHTML = `<svg width="${width}" height="${H}" viewBox="0 0 ${width} ${H}" aria-hidden="true">`
        + '<defs><linearGradient id="reading-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--ui-chart-1)" stop-opacity="0.22"></stop><stop offset="100%" stop-color="var(--ui-chart-1)" stop-opacity="0"></stop></linearGradient>'
        + `<clipPath id="reading-plot"><rect x="${ML}" y="0" width="${plotW()}" height="${H}"></rect></clipPath></defs>`
        + ticks
        + `<g clip-path="url(#reading-plot)">${labels}<path d="${area}" fill="url(#reading-fill)"></path>`
        + `<path d="${line}" fill="none" stroke="var(--ui-chart-1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>`
        + (point && placed ? `<line x1="${px}" x2="${px}" y1="${MT}" y2="${MT + plotH}" class="reading-chart__guide"></line>` : '')
        + '</g>'
        + (point && placed ? `<circle cx="${px}" cy="${py}" r="5" fill="var(--ui-chart-1)" stroke="var(--ui-background)" stroke-width="2"></circle>` : '')
        + '</svg>'
        + (point && placed ? `<div class="reading-chart__tip ${place}" style="left: ${px}px; top: ${py}px;">${A.components.ChartTooltip({ title: fullTime.format(new Date(point.recordedAt)), rows: [{ label: name, value: valueText(point.value), color: 'var(--ui-chart-1)' }] })}</div>` : '');

      if (hint) {
        const atLatest = start >= maxStart - 0.5;
        hint.innerHTML = '<span>Drag the chart, or hold Shift and scroll, to see earlier readings.</span>'
          + (atLatest ? '' : A.components.Button({ variant: 'tertiary', icon: 'arrow-right-to-line', children: 'Jump to latest', attrs: { 'data-jump-latest': true } }));
      }
    }

    const setStart = (v) => { start = typeof v === 'function' ? v(start) : v; draw(); };
    const setActive = (v) => { active = v; draw(); };

    wrap.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { x: e.clientX, start };
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('pointermove', (e) => {
      if (drag) {
        const dx = e.clientX - drag.x;
        if (!dragging && Math.abs(dx) > 3) { dragging = true; active = null; }
        setStart(clamp(drag.start - dx / spacing()));
        return;
      }
      setActive(indexAt(e.clientX));
    });
    const up = (e) => {
      if (drag) { wrap.releasePointerCapture(e.pointerId); drag = null; dragging = false; setActive(indexAt(e.clientX)); }
    };
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('pointerleave', () => { if (!drag) setActive(null); });
    wrap.addEventListener('focus', () => { if (active === null) setActive(Math.min(n - 1, Math.round(start + visible - 1))); });
    wrap.addEventListener('blur', () => setActive(null));
    wrap.addEventListener('keydown', (e) => {
      const at = active === null ? Math.min(n - 1, Math.round(start + visible - 1)) : active;
      const next = e.key === 'ArrowLeft' ? at - 1 : e.key === 'ArrowRight' ? at + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
      if (next === null) { if (e.key === 'Escape') setActive(null); return; }
      e.preventDefault();
      const idx = Math.min(n - 1, Math.max(0, next));
      active = idx;
      // keep the chosen reading in view
      start = idx < start ? clamp(idx) : idx > start + visible - 1 ? clamp(idx - visible + 1) : start;
      draw();
    });
    // Shift + wheel (or a sideways trackpad swipe) pans; a plain wheel still scrolls the page.
    wrap.addEventListener('wheel', (e) => {
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!e.shiftKey && !sideways) return;
      e.preventDefault();
      active = null;
      setStart(clamp(start + (sideways ? e.deltaX : e.deltaY) / spacing()));
    }, { passive: false });
    block.addEventListener('click', (e) => { if (e.target.closest('[data-jump-latest]')) setStart(maxStart); });

    const measure = () => { width = Math.max(320, wrap.clientWidth); draw(); };
    draw();
    measure();
    new ResizeObserver(measure).observe(wrap);
  }

  A.components.ReadingChart = { render, mount };
})();
