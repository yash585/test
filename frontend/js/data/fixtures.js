/* Fixture data for the demo: one site login and the plants behind it. Fictional values only. */
(function () {
  const A = window.Arcade;

  /** Fictional site credentials, shown under the sign-in form (the web portal generates these when a site is created). Checked only by the in-browser demo store. */
  const DEMO_ACCOUNT = { siteId: 'elecdesign-nashik-plant-k7m4', password: 'Wd7k-Qm4p-Zx9a' };

  /** Fictional company shown in the title bar beside the product mark. */
  const COMPANY_NAME = 'ElecDesign Technology';

  /** A PLC with this ID refuses its first delete request, to demonstrate the delete error and retry state. */
  const LOCKED_PLC_ID = 'GW-LEGACY';

  const MIN = 60_000;
  const iso = (now, minutesAgo) => new Date(now - minutesAgo * MIN).toISOString();
  const round = (n) => Math.round(n * 100) / 100;

  /** Small seeded generator so the demo history is the same on every load. */
  function seeded(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /**
   * Deterministic but realistic-looking history ending `endAgoMin` minutes before `now`: a slow cycle, a mean-reverting random walk
   * for sensor noise, a gentle drift and the occasional short spike. Nine samples per `count` step (about 24 hours at 10 minutes) so there is history to scroll back through.
   */
  function history(sensorKey, now, s) {
    const rand = seeded(sensorKey);
    const n = s.count * 9;
    const step = s.stepMin / 3;
    const phase = rand() * Math.PI * 2;
    let walk = 0;
    return Array.from({ length: n }, (_, i) => {
      walk = walk * 0.8 + (rand() - 0.5) * s.amp * 0.7;
      const spike = rand() < 0.04 ? (rand() - 0.5) * s.amp * 2.2 : 0;
      return {
        id: `${sensorKey}-r${i + 1}`,
        recordedAt: iso(now, s.endAgoMin + (n - 1 - i) * step),
        value: round(s.base + s.amp * 0.55 * Math.sin((i / n) * Math.PI * 3 + phase) + walk + spike + ((s.drift ?? 0) * i) / n),
      };
    });
  }

  function sensor(now, status, spec) {
    const readings = spec.series ? history(spec.key, now, spec.series) : [];
    const last = readings[readings.length - 1];
    return {
      key: spec.key,
      name: spec.name,
      type: spec.type,
      memoryAddress: spec.memoryAddress,
      // an unavailable controller shows no current value, even though history is kept
      latestValue: status === 'connected' || status === 'stale' ? last?.value ?? null : null,
      status: readings.length ? status : 'not-checked',
      lastResponse: readings.length && status !== 'not-checked' ? last.recordedAt : null,
      readings,
    };
  }

  const plc = (now, s) => ({
    key: s.key,
    id: s.id,
    name: s.name,
    type: s.type,
    ipAddress: s.ipAddress,
    status: s.status,
    lastResponse: s.responseAgoMin === null ? null : iso(now, s.responseAgoMin),
    sensors: s.sensors,
  });

  /**
   * Fixture plants, built relative to `now` so last-response times stay plausible.
   * Covers all four states across two plants, a PLC with no IP, a PLC with no sensors, and a plant with no PLCs.
   */
  function buildFixturePlants(now = Date.now()) {
    return [
      {
        id: 'PLT-0001',
        name: 'Northfield Packaging Plant',
        location: 'Riverside Industrial Park, Bay 3',
        phone: '+1 555 0142 301',
        plcs: [
          plc(now, {
            key: 'plc-a1', id: 'PLC-A1', name: 'Boiler house', type: 'Siemens S7-1200', ipAddress: '192.168.10.11', status: 'connected', responseAgoMin: 1,
            sensors: [
              sensor(now, 'connected', { key: 'sen-a1-1', name: 'Steam temperature', type: 'Temperature', memoryAddress: '40001', series: { count: 16, stepMin: 30, endAgoMin: 1, base: 182, amp: 4, drift: 3 } }),
              sensor(now, 'connected', { key: 'sen-a1-2', name: 'Steam pressure', type: 'Pressure', memoryAddress: '40003', series: { count: 16, stepMin: 30, endAgoMin: 1, base: 8.6, amp: 0.5, drift: -0.4 } }),
              sensor(now, 'connected', { key: 'sen-a1-3', name: 'Feedwater flow', type: 'Flow', memoryAddress: 'D100', series: { count: 16, stepMin: 30, endAgoMin: 1, base: 24.5, amp: 2.2 } }),
            ],
          }),
          plc(now, {
            key: 'plc-a2', id: 'PLC-A2', name: 'Compressor room', type: 'Mitsubishi FX5U', ipAddress: '192.168.10.12', status: 'stale', responseAgoMin: 190,
            sensors: [
              sensor(now, 'stale', { key: 'sen-a2-1', name: 'Discharge pressure', type: 'Pressure', memoryAddress: 'D200', series: { count: 12, stepMin: 30, endAgoMin: 190, base: 7.1, amp: 0.3 } }),
              sensor(now, 'stale', { key: 'sen-a2-2', name: 'Motor temperature', type: 'Temperature', memoryAddress: 'D210', series: { count: 12, stepMin: 30, endAgoMin: 190, base: 68, amp: 3, drift: 4 } }),
            ],
          }),
          plc(now, {
            key: 'plc-a3', id: 'PLC-A3', name: 'Packing line 2', type: 'Delta DVP-28SV', status: 'not-checked', responseAgoMin: null,
            sensors: [
              sensor(now, 'not-checked', { key: 'sen-a3-1', name: 'Line speed', type: 'Speed', memoryAddress: 'D300' }),
              sensor(now, 'not-checked', { key: 'sen-a3-2', name: 'Seal temperature', type: 'Temperature', memoryAddress: 'D310' }),
            ],
          }),
          plc(now, { key: 'plc-a4', id: 'PLC-A4', name: 'Spare controller', type: 'Siemens S7-1200', ipAddress: '192.168.10.14', status: 'not-checked', responseAgoMin: null, sensors: [] }),
        ],
      },
      {
        id: 'PLT-0002',
        name: 'Harbor Cold Storage and Distribution Centre, Building B North Dock',
        location: 'Harbor Road Logistics Zone, Dock 12',
        phone: '+1 555 0177 842',
        plcs: [
          plc(now, {
            key: 'plc-b1', id: 'CS-01', name: 'Cold room 1', type: 'Omron CJ2M', ipAddress: '10.20.20.21', status: 'connected', responseAgoMin: 2,
            sensors: [
              sensor(now, 'connected', { key: 'sen-b1-1', name: 'Room temperature', type: 'Temperature', memoryAddress: '40101', series: { count: 16, stepMin: 30, endAgoMin: 2, base: -18.5, amp: 0.4 } }),
              sensor(now, 'connected', { key: 'sen-b1-2', name: 'Door open time', type: 'Duration', memoryAddress: '40105', series: { count: 16, stepMin: 30, endAgoMin: 2, base: 42, amp: 12 } }),
            ],
          }),
          plc(now, {
            key: 'plc-b2', id: 'CS-02', name: 'Freezer tunnel', type: 'Allen-Bradley Micro850', ipAddress: '10.20.20.22', status: 'no-response', responseAgoMin: 2160,
            sensors: [
              sensor(now, 'no-response', { key: 'sen-b2-1', name: 'Tunnel air temperature', type: 'Temperature', memoryAddress: '40201', series: { count: 10, stepMin: 30, endAgoMin: 2160, base: -32, amp: 1.2 } }),
              sensor(now, 'no-response', { key: 'sen-b2-2', name: 'Evaporator fan current', type: 'Current', memoryAddress: '40203', series: { count: 10, stepMin: 30, endAgoMin: 2160, base: 11.4, amp: 0.8 } }),
            ],
          }),
          plc(now, {
            key: 'plc-b3', id: LOCKED_PLC_ID, name: 'Legacy gateway', type: 'Schneider Modicon M221', status: 'stale', responseAgoMin: 420,
            sensors: [
              sensor(now, 'stale', { key: 'sen-b3-1', name: 'Dock humidity', type: 'Humidity', memoryAddress: '40301', series: { count: 8, stepMin: 30, endAgoMin: 420, base: 61, amp: 3 } }),
            ],
          }),
        ],
      },
      { id: 'PLT-0003', name: 'Greenfield Pilot Line', location: 'Greenfield Business Estate, Unit 7', phone: '+1 555 0118 220', plcs: [] },
    ];
  }

  A.data.fixtures = { DEMO_ACCOUNT, COMPANY_NAME, buildFixturePlants };
})();
