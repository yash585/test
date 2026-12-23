/*
 * Data layer for the dashboard. It talks to the ArcadeOT desktop service (app.py, FastAPI on 127.0.0.1:8000), which also
 * serves these files, so every request is same-origin:
 *   REST       /api/*   plant, status, website login, config preview / import / export
 *   WebSocket  /ws      live sensor readings and PLC status, pushed by the service as the PLCs are read
 *
 * Viewing the plant needs NO login. Signing in (the Site ID and password from the web portal) only connects this PC to
 * arcadesolutions.in and allows changing the PLC configuration.
 *
 * The plant is loaded once before a screen script runs (js/core/bootstrap.js calls init()), so screens keep using the
 * synchronous getPlant(). Live events update that same object in place and call the onChange() listeners.
 */
(function () {
  const A = window.Arcade;

  const WS_URL = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;
  const MAX_READINGS = 500; // readings kept per sensor in the browser (the service keeps far more)

  class ApiError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }

  const EMPTY_PLANT = { id: '', name: 'ArcadeOT', location: '—', phone: '—', plcs: [] };
  let plant = EMPTY_PLANT;
  let status = { authenticated: false, username: null, stale_after: 30, offline_after: 300 };
  let serviceUp = true;
  let plcIndex = new Map();
  let sensorIndex = new Map();

  // ---- HTTP ----------------------------------------------------------------------------------------------------
  async function request(path, { method = 'GET', json, text } = {}) {
    const init = { method, headers: {} };
    if (json !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(json); }
    if (text !== undefined) { init.headers['Content-Type'] = 'text/plain;charset=utf-8'; init.body = text; }
    let res;
    try {
      res = await fetch(path, init);
    } catch (e) {
      serviceUp = false;
      throw new ApiError('Cannot reach the ArcadeOT service. Check that it is running.', 0);
    }
    serviceUp = true;
    if (!res.ok) {
      let detail = '';
      try { const body = await res.json(); detail = typeof body.detail === 'string' ? body.detail : ''; } catch (e) { /* not JSON */ }
      throw new ApiError(detail || `The request failed (${res.status}).`, res.status);
    }
    return (res.headers.get('content-type') || '').includes('json') ? res.json() : res.text();
  }

  // ---- change notifications (batched, so a burst of readings re-renders a screen once) ----------------------
  const listeners = new Set();
  let timer = null;
  function emit() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    }, 250);
  }
  /** Runs `fn` whenever readings, PLC status or the plant change. Returns a function that stops listening. */
  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  // ---- loading ------------------------------------------------------------------------------------------------
  function index() {
    plcIndex = new Map(); sensorIndex = new Map();
    plant.plcs.forEach((p) => { plcIndex.set(p.key, p); p.sensors.forEach((s) => sensorIndex.set(s.key, { plc: p, sensor: s })); });
  }
  async function loadPlant() { plant = await request(`/api/plant?readings=${MAX_READINGS}`); index(); }
  async function loadStatus() { status = await request('/api/status'); }

  let reloading = null;
  function reload() {
    if (reloading) return reloading;
    reloading = loadPlant().then(emit, () => {}).finally(() => { reloading = null; });
    return reloading;
  }

  // ---- live events ---------------------------------------------------------------------------------------------
  function setPlcStatus(plc, next, lastResponse) {
    plc.status = next;
    if (lastResponse) plc.lastResponse = lastResponse;
    plc.sensors.forEach((s) => {
      if (s.lastResponse) s.status = next;
      if (next === 'no-response') s.latestValue = null; // an unavailable controller shows no current value
    });
  }

  function apply(ev) {
    if (ev.type === 'reading') {
      const hit = sensorIndex.get(ev.sensor_id);
      if (!hit) { reload(); return; } // a sensor we do not know yet (added elsewhere)
      const { plc, sensor } = hit;
      sensor.latestValue = ev.value; sensor.status = 'connected'; sensor.lastResponse = ev.timestamp;
      sensor.readings.push({ id: `${sensor.key}-${ev.timestamp}`, recordedAt: ev.timestamp, value: ev.value });
      if (sensor.readings.length > MAX_READINGS) sensor.readings.splice(0, sensor.readings.length - MAX_READINGS);
      plc.status = 'connected'; plc.lastResponse = ev.timestamp;
      emit();
    } else if (ev.type === 'plc_status') {
      const plc = plcIndex.get(ev.plc_id);
      if (!plc) { reload(); return; }
      setPlcStatus(plc, ev.status, ev.last_response);
      emit();
    } else if (ev.type === 'plant_changed') {
      reload();
    }
  }

  let socket = null;
  let retryMs = 1000;
  let seenHello = false;
  function connectLive() {
    try { socket = new WebSocket(WS_URL); } catch (e) { retryLater(); return; }
    socket.onopen = () => { retryMs = 1000; };
    socket.onmessage = (m) => {
      let ev;
      try { ev = JSON.parse(m.data); } catch (e) { return; }
      if (ev.type === 'hello') { if (seenHello) reload(); seenHello = true; return; } // after a reconnect, catch up on what was missed
      apply(ev);
    };
    socket.onclose = () => { socket = null; retryLater(); };
    socket.onerror = () => { try { socket.close(); } catch (e) { /* already closed */ } };
  }
  function retryLater() { setTimeout(connectLive, retryMs); retryMs = Math.min(retryMs * 2, 15000); }

  /** If the service stops sending (for example the PLC link died), age the PLC status the same way the service does. */
  function ageStatuses() {
    const now = Date.now();
    let changed = false;
    plant.plcs.forEach((plc) => {
      if ((plc.status !== 'connected' && plc.status !== 'stale') || !plc.lastResponse) return;
      const age = (now - Date.parse(plc.lastResponse)) / 1000;
      const next = age <= status.stale_after ? 'connected' : age <= status.offline_after ? 'stale' : 'no-response';
      if (next !== plc.status) { setPlcStatus(plc, next); changed = true; }
    });
    if (changed) emit();
  }

  /** Loads status and plant, then (optionally) opens the live connection. Never rejects: screens render with what they have. */
  async function init({ live = true } = {}) {
    await Promise.all([loadStatus().catch(() => {}), loadPlant().catch(() => {})]);
    if (live) { connectLive(); setInterval(ageStatuses, 5000); }
  }

  // ---- website login (optional) -------------------------------------------------------------------------------
  /** `{ siteId }` when signed in to the website, otherwise null. */
  const getLogin = () => (status.authenticated ? { siteId: status.username } : null);
  const isSignedIn = () => status.authenticated;
  /** Kept for the screens: viewing never needs a login, so this is always true. */
  const requireLogin = () => true;

  async function signIn(siteId, password) {
    await request('/api/auth/login', { method: 'POST', json: { username: siteId, password } });
    await loadStatus();
  }

  async function signOut() {
    try { await request('/api/auth/logout', { method: 'POST' }); } catch (e) { /* signing out locally is still fine */ }
    await loadStatus().catch(() => {});
  }

  // ---- plant ---------------------------------------------------------------------------------------------------
  const getPlant = () => plant;
  const isServiceUp = () => serviceUp;

  /** Asks the service to validate a config.toml and count what it holds: { plcs, sensors }. Throws ApiError with a readable message. */
  const previewConfig = (text) => request('/api/config/preview', { method: 'POST', text });

  /** Adds every PLC and sensor of a config.toml (needs the website login). Resolves with { plcs, sensors }. */
  async function importConfig(text) {
    const counts = await request('/api/config/import', { method: 'POST', text });
    await loadPlant();
    emit();
    return counts;
  }

  /** The whole plant as config.toml text. */
  const exportConfig = () => request('/api/config/export');

  A.data.store = { ApiError, init, onChange, getLogin, isSignedIn, requireLogin, getPlant, isServiceUp, signIn, signOut, previewConfig, importConfig, exportConfig };
})();
