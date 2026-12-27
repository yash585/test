import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { OverviewPage } from '../src/pages/OverviewPage';
import { createHttpAuthService } from '../src/api/httpAuthService';
import { apiJson, clearSession, currentSession, startSession } from '../src/api/http';
import { ago, bucketLabel, mapPlants, statusFor, type ApiPlant } from '../src/api/plantApi';
import { loadUploads, saveUpload } from '../src/api/configApi';
import type { Workspace } from '../src/api/useWorkspace';
import { renderWithRouter } from './helpers';

/** The backend, as far as these tests need it: `routes` maps "METHOD /path" to an answer. Every call is recorded in `calls`. */
const calls: { method: string; path: string; headers: Headers; body: string }[] = [];
const reply = (status: number, body: unknown = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
function backend(routes: Record<string, (call: (typeof calls)[number]) => Response | Promise<Response>>) {
  calls.length = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const call = { method: init.method ?? 'GET', path: String(url).replace(/^\/api/, ''), headers: new Headers(init.headers), body: typeof init.body === 'string' ? init.body : '' };
    calls.push(call);
    const handler = routes[`${call.method} ${call.path.split('?')[0]}`];
    if (!handler) throw new Error(`unexpected request ${call.method} ${call.path}`);
    return handler(call);
  }));
}
const tokens = (n = 1) => ({ access_token: `access-${n}`, refresh_token: `refresh-${n}`, expires_in: 900, tenant_id: 'T' });
const profile = { id: 'u1', first_name: 'Adi', last_name: 'Sakhare', email: 'adi@elecdesign.example', phone: '+919876500000', workspace_id: 'elecdesign', company: 'ElecDesign Technology', tenant_id: 'T' };

beforeEach(() => { sessionStorage.clear(); localStorage.clear(); window.history.pushState({}, '', '/'); });
afterEach(() => { vi.unstubAllGlobals(); clearSession(false); });

// ---- mapping -------------------------------------------------------------------------------------------------------------

const NOW = Date.parse('2026-12-26T12:00:00Z');
const plants: ApiPlant[] = [{
  id: 'p1', plant_name: 'Main Plant', plant_address: '1 Road', plant_city: '', plant_pincode: '411001', plant_contact_number: '+911234567890',
  plcs: [
    { id: 'c1', plc_name: 'Boiler PLC', status: 'connected', last_reading: '2026-12-26T11:59:50Z', online: true, sensors: [
      { id: 's1', sensor_name: 'Steam temperature', sensor_type: 'temperature', memory_address: '40001', unit: null, is_active: true, value: 129.456, timestamp: '2026-12-26T11:59:50Z' },
      { id: 's2', sensor_name: 'Spare', sensor_type: 'year sensor', memory_address: '40002', unit: 'YYYY', is_active: true, value: null, timestamp: null }] },
    { id: 'c2', plc_name: 'Pump PLC', status: 'no-response', last_reading: '2026-12-26T11:00:00Z', online: false, sensors: [] },
  ],
}];

describe('plant mapping', () => {
  it('turns the age of the last reading into a status', () => {
    expect(statusFor('2026-12-26T11:59:30Z', null, NOW)).toBe('online');
    expect(statusFor('2026-12-26T11:58:00Z', null, NOW)).toBe('delayed');
    expect(statusFor('2026-12-26T11:00:00Z', null, NOW)).toBe('offline');
    expect(statusFor(null, null, NOW)).toBe('pending');
    expect(statusFor('2026-12-26T11:59:59Z', 'no-response', NOW)).toBe('offline');      // the desktop app says the PLC does not answer
  });
  it('words elapsed time', () => {
    const at = (s: number) => new Date(NOW - s * 1000).toISOString();
    expect([2, 8, 300, 3600, 7300, 86400, 3 * 86400].map((s) => ago(at(s), NOW))).toEqual(['just now', '8 sec ago', '5 min ago', '1 hour ago', '2 hours ago', '1 day ago', '3 days ago']);
  });
  it('maps sites, PLCs, sensors and alerts to the rows the pages use', () => {
    const { sites, plcs, sensors, alerts } = mapPlants(plants, NOW);
    expect(sites).toEqual([expect.objectContaining({ id: 'p1', name: 'Main Plant', city: '1 Road', phone: '+911234567890', plcs: 2, sensors: 2, status: 'delayed', last: 'Updated 10 sec ago' })]);
    expect(sites[0].credentials).toBeUndefined();
    expect(plcs.map((p) => [p.name, p.siteId, p.site, p.type, p.sensors, p.status, p.last])).toEqual([
      ['Boiler PLC', 'p1', 'Main Plant', 'Modbus TCP', 2, 'online', 'Updated 10 sec ago'], ['Pump PLC', 'p1', 'Main Plant', 'Modbus TCP', 0, 'offline', 'Updated 1 hour ago']]);
    expect(sensors[0]).toMatchObject({ id: 's1', plcId: 'c1', siteId: 'p1', typeLabel: 'Temperature', unit: '°C', address: '40001', value: '129.46', status: 'online' });
    expect(sensors[1]).toMatchObject({ typeLabel: 'year sensor', unit: 'YYYY', value: '—', status: 'pending' });
    expect(alerts).toEqual([expect.objectContaining({ severity: 'critical', title: 'PLC not responding', source: 'Main Plant · Pump PLC', time: 'last data 1 hour ago' })]);
  });
  it('rates a site by its PLCs and says so when nothing has reported', () => {
    const plant = (...last: (string | null)[]): ApiPlant => ({ ...plants[0], plcs: last.map((l, i) => ({ id: `c${i}`, plc_name: `P${i}`, status: null, last_reading: l, online: false, sensors: [] })) });
    const status = (p: ApiPlant) => mapPlants([p], NOW).sites[0].status;
    expect(status(plant())).toBe('pending');
    expect(status(plant(null, null))).toBe('pending');
    expect(status(plant('2026-12-26T11:59:59Z', '2026-12-26T11:59:59Z'))).toBe('online');
    expect(status(plant('2026-12-26T11:59:59Z', '2026-12-26T11:00:00Z'))).toBe('delayed');
    expect(status(plant('2026-12-26T11:00:00Z', '2026-12-26T10:00:00Z'))).toBe('offline');
    expect(mapPlants([plant(null)], NOW).sites[0].last).toBe('Waiting for data');
    expect(mapPlants([], NOW)).toEqual({ sites: [], plcs: [], sensors: [], alerts: [] });
  });
  it('labels history buckets by hour, weekday or date', () => {
    const iso = '2026-12-26T09:30:00Z'; const d = new Date(iso);
    expect(bucketLabel('24h', iso)).toBe(String(d.getHours()).padStart(2, '0'));
    expect(bucketLabel('7d', iso)).toBe(d.toLocaleDateString([], { weekday: 'short' }));
    expect(bucketLabel('30d', iso)).toBe(d.toLocaleDateString([], { day: 'numeric', month: 'short' }));
  });
});

// ---- the real AuthService -------------------------------------------------------------------------------------------------

describe('http auth service', () => {
  const signedInBackend = () => backend({
    'POST /auth/login': () => reply(200, tokens()),
    'GET /account/me': () => reply(200, profile),
  });
  const creds = { email: ' adi@elecdesign.example ', password: 'Arcade@123', remember: false };

  it('signs in, keeps the session in this tab only, and returns the person', async () => {
    signedInBackend();
    const user = await createHttpAuthService().signIn(creds);
    expect(user).toEqual({ id: 'u1', firstName: 'Adi', lastName: 'Sakhare', email: 'adi@elecdesign.example', phone: '+919876500000', tenantId: 'elecdesign', company: 'ElecDesign Technology' });
    const login = JSON.parse(calls[0].body);
    expect(login).toMatchObject({ username: 'adi@elecdesign.example', password: 'Arcade@123', device_name: 'web' });
    expect(login.device_id).toMatch(/^web-/);
    expect(calls[0].headers.get('Authorization')).toBeNull();                      // login carries no token
    expect(calls[1].headers.get('Authorization')).toBe('Bearer access-1');
    expect(sessionStorage.getItem('arcade-session')).toContain('refresh-1');
    expect(localStorage.getItem('arcade-session')).toBeNull();
  });
  it('"Keep me signed in" uses localStorage instead', async () => {
    signedInBackend();
    await createHttpAuthService().signIn({ ...creds, remember: true });
    expect(localStorage.getItem('arcade-session')).toContain('refresh-1');
    expect(sessionStorage.getItem('arcade-session')).toBeNull();
  });
  it('maps a wrong password, a lock-out and an unreachable server to messages', async () => {
    backend({ 'POST /auth/login': () => reply(401, { detail: 'Invalid username or password' }) });
    await expect(createHttpAuthService().signIn(creds)).rejects.toMatchObject({ code: 'invalid-credentials', message: 'The email or password is incorrect.' });
    backend({ 'POST /auth/login': () => reply(429, { detail: 'Too many failed logins. Try again in a few minutes.' }) });
    await expect(createHttpAuthService().signIn(creds)).rejects.toMatchObject({ code: 'unavailable', message: 'Too many failed logins. Try again in a few minutes.' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(createHttpAuthService().signIn(creds)).rejects.toMatchObject({ code: 'unavailable', message: expect.stringMatching(/could not reach the server/i) });
    expect(currentSession()).toBeNull();
  });
  it('sign-up sends the form as the backend names it, then signs in', async () => {
    backend({ 'POST /account/signup': () => reply(201, { tenant_id: 'T', workspace_id: 'elecdesign' }), 'POST /auth/login': () => reply(200, tokens()), 'GET /account/me': () => reply(200, profile) });
    const user = await createHttpAuthService().signUp({ firstName: 'Adi', lastName: 'Sakhare', email: 'adi@elecdesign.example', phone: '+919876500000', tenantId: 'elecdesign', password: 'Arcade@123' });
    expect(JSON.parse(calls[0].body)).toEqual({ first_name: 'Adi', last_name: 'Sakhare', tenant_email: 'adi@elecdesign.example', tenant_mob: '+919876500000', password: 'Arcade@123', workspace_id: 'elecdesign' });
    expect(calls.map((c) => c.path)).toEqual(['/account/signup', '/auth/login', '/account/me']);
    expect(user.tenantId).toBe('elecdesign');
  });
  it('sign-up errors name the field: email-taken and tenant-taken', async () => {
    const input = { firstName: 'A', lastName: 'B', email: 'a@b.example', phone: '+919876500000', tenantId: 'abc', password: 'Arcade@123' };
    backend({ 'POST /account/signup': () => reply(409, { detail: 'An account with this e-mail address already exists.', code: 'email-taken' }) });
    await expect(createHttpAuthService().signUp(input)).rejects.toMatchObject({ code: 'email-taken', message: 'An account with this e-mail address already exists.' });
    backend({ 'POST /account/signup': () => reply(409, { detail: 'This workspace ID is taken. Choose another.', code: 'tenant-taken' }) });
    await expect(createHttpAuthService().signUp(input)).rejects.toMatchObject({ code: 'tenant-taken' });
    backend({ 'POST /account/signup': () => reply(422, { detail: [{ msg: 'Value error, bad phone' }] }) });
    await expect(createHttpAuthService().signUp(input)).rejects.toMatchObject({ code: 'unavailable', message: 'Value error, bad phone' });
  });
  it('restores a session on load, and reports none when signed out', async () => {
    signedInBackend();
    const service = createHttpAuthService();
    expect(await service.getSession()).toBeNull();
    expect(calls).toHaveLength(0);                                                  // nothing to ask the server
    await service.signIn(creds);
    expect(await service.getSession()).toMatchObject({ email: 'adi@elecdesign.example' });
  });
  it('renews the access token once after a 401 and repeats the request', async () => {
    let expire = false;
    backend({
      'POST /auth/login': () => reply(200, tokens(1)),
      'GET /account/me': (c) => (c.headers.get('Authorization') === 'Bearer access-1' && expire ? reply(401, { detail: 'Invalid or expired token' }) : reply(200, profile)),
      'POST /auth/refresh': () => reply(200, tokens(2)),
    });
    const service = createHttpAuthService();
    await service.signIn(creds);
    expire = true;                                                                  // from now on the server refuses the first access token
    calls.length = 0;
    expect(await service.getSession()).toMatchObject({ firstName: 'Adi' });
    expect(calls.map((c) => [c.method, c.path, c.headers.get('Authorization')])).toEqual([
      ['GET', '/account/me', 'Bearer access-1'], ['POST', '/auth/refresh', null], ['GET', '/account/me', 'Bearer access-2']]);
    expect(JSON.parse(calls[1].body)).toMatchObject({ refresh_token: 'refresh-1', device_id: expect.stringMatching(/^web-/) });
    expect(sessionStorage.getItem('arcade-session')).toContain('refresh-2');
  });
  it('ends the session when the refresh is refused', async () => {
    backend({ 'POST /auth/login': () => reply(200, tokens()), 'GET /account/me': () => reply(401, {}), 'POST /auth/refresh': () => reply(401, {}) });
    const service = createHttpAuthService();
    const seen: unknown[] = [];
    const stop = service.subscribe!((u) => seen.push(u));
    await service.signIn(creds).catch(() => undefined);                             // login's own profile call is refused: no session is left behind
    expect(currentSession()).toBeNull();
    startSession(tokens(), 'web-x', false);
    expect(await service.getSession()).toBeNull();
    expect(currentSession()).toBeNull();
    expect(seen).toContain(null);
    stop();
  });
  it('renews an almost-expired token before asking, and only once for simultaneous requests', async () => {
    let refreshes = 0;
    backend({ 'POST /auth/refresh': () => { refreshes += 1; return reply(200, tokens(2)); }, 'GET /v1/plants': () => reply(200, { plants: [] }) });
    startSession({ ...tokens(1), expires_in: 5 }, 'web-x', false);                  // runs out in 5 s: inside the 30 s margin
    await Promise.all([apiJson('/v1/plants'), apiJson('/v1/plants'), apiJson('/v1/plants')]);
    expect(refreshes).toBe(1);
    expect(calls.filter((c) => c.path === '/v1/plants').map((c) => c.headers.get('Authorization'))).toEqual(Array(3).fill('Bearer access-2'));
  });
  it('a server that is down is not a sign-out', async () => {
    startSession(tokens(), 'web-x', false);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(createHttpAuthService().getSession()).rejects.toMatchObject({ status: 0 });
    expect(currentSession()).not.toBeNull();
  });
  it('confirms the password, telling a wrong one from an ended session', async () => {
    startSession(tokens(), 'web-x', false);
    backend({ 'POST /auth/confirm-password': (c) => (JSON.parse(c.body).password === 'right' ? reply(200, { ok: true }) : reply(403, { detail: 'The password is incorrect.', code: 'invalid-credentials' })) });
    const service = createHttpAuthService();
    await expect(service.confirmPassword('right')).resolves.toBeUndefined();
    await expect(service.confirmPassword('wrong')).rejects.toMatchObject({ code: 'invalid-credentials', message: 'The password is incorrect.' });
    expect(currentSession()).not.toBeNull();                                         // a wrong password is not a sign-out
  });
  it('saves the profile, including the company name, and reports a taken email', async () => {
    startSession(tokens(), 'web-x', false);
    backend({ 'PATCH /account/me': (c) => (JSON.parse(c.body).email === 'taken@x.example' ? reply(409, { detail: 'Another account already uses this email.', code: 'email-taken' }) : reply(200, { ...profile, company: JSON.parse(c.body).company })) });
    const service = createHttpAuthService();
    const me = { firstName: 'Adi', lastName: 'Sakhare', email: 'adi@elecdesign.example', phone: '+919876500000', tenantId: 'elecdesign' };
    expect(await service.updateProfile({ ...me, company: 'New Co' })).toMatchObject({ company: 'New Co' });
    expect(JSON.parse(calls[0].body)).toEqual({ first_name: 'Adi', last_name: 'Sakhare', email: 'adi@elecdesign.example', phone: '+919876500000', company: 'New Co' });
    await service.updateProfile(me);
    expect(JSON.parse(calls[1].body)).not.toHaveProperty('company');               // not sent unless it was given
    await expect(service.updateProfile({ ...me, email: 'taken@x.example' })).rejects.toMatchObject({ code: 'email-taken' });
  });
  it('signs out: tells the server, forgets the session even if that fails', async () => {
    backend({ 'POST /auth/login': () => reply(200, tokens()), 'GET /account/me': () => reply(200, profile), 'POST /auth/logout': () => reply(500, {}) });
    const service = createHttpAuthService();
    await service.signIn(creds);
    await service.signOut();
    expect(JSON.parse(calls.at(-1)!.body)).toMatchObject({ refresh_token: 'refresh-1' });
    expect(currentSession()).toBeNull();
  });
  it('signs out here when another tab signs out', async () => {
    const service = createHttpAuthService();
    const seen: unknown[] = [];
    const stop = service.subscribe!((u) => seen.push(u));
    window.dispatchEvent(new StorageEvent('storage', { key: 'arcade-session', storageArea: window.localStorage }));
    expect(seen).toEqual([null]);
    stop();
  });
});

// ---- the app on live data -------------------------------------------------------------------------------------------------

const workspaceOf = (over: Partial<Workspace> = {}): Workspace => ({ status: 'ready', error: '', data: mapPlants(plants, NOW), loadHistory: vi.fn(async () => ({ labels: ['00', '03', '06'], values: [10, 20, 30], summary: { min: 10, avg: 20, max: 30 } })), ...over });
const live = (workspace: Workspace, route: string, extra: Partial<React.ComponentProps<typeof OverviewPage>> = {}) =>
  renderWithRouter(<OverviewPage onSignOut={() => undefined} companyName="" account={{ firstName: 'Adi', lastName: 'Sakhare', email: 'a@b.example', phone: '+919876500000', tenantId: 'elecdesign' }} workspace={workspace} {...extra} />, { route });

describe('live workspace', () => {
  it('shows the real sites, with counts and a status taken from the readings', () => {
    live(workspaceOf(), '/overview');
    expect(screen.getByRole('button', { name: /main plant/i })).toBeInTheDocument();
    expect(screen.queryByText('Nashik Plant')).not.toBeInTheDocument();                 // no sample data mixed in
    expect(screen.getByText('1 / 1')).toBeInTheDocument();                              // sites online
    expect(screen.getByText('@elecdesign')).toBeInTheDocument();                        // no company name yet: the workspace ID stands in
    expect(screen.getByText('online now').parentElement).toHaveTextContent('1');       // a real count, not an invented "+2 this month"
  });
  it('lists alerts derived from the PLCs, and none of the sample ones', async () => {
    live(workspaceOf(), '/alerts');
    expect(await screen.findByText('PLC not responding')).toBeInTheDocument();
    expect(screen.getByText(/Main Plant · Pump PLC/)).toBeInTheDocument();
    expect(screen.queryByText('Outlet pressure drifting')).not.toBeInTheDocument();
  });
  it('offers no site or PLC creation and no Windows-app credentials: the desktop app creates the plant', async () => {
    const sites = live(workspaceOf(), '/sites'); expect(screen.queryByRole('button', { name: /add site/i })).not.toBeInTheDocument(); sites.unmount();
    const equipment = live(workspaceOf(), '/equipment'); expect(screen.queryByRole('button', { name: /add plc/i })).not.toBeInTheDocument(); equipment.unmount();
    live(workspaceOf(), '/sites/p1');
    expect(screen.queryByRole('button', { name: /add plc/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Windows app sign-in')).not.toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Open Boiler PLC' })).toBeInTheDocument();
  });
  it('says why an empty workspace is empty', () => {
    live(workspaceOf({ data: mapPlants([], NOW) }), '/overview');
    expect(screen.getByText('No sites yet')).toBeInTheDocument();
    expect(screen.getByText(/desktop app signs in with this account/i)).toBeInTheDocument();
    expect(screen.queryByText(/set up your first site/i)).not.toBeInTheDocument();
  });
  it('waits for the first answer, and warns when refreshing fails while keeping the last data', () => {
    const { unmount } = live(workspaceOf({ status: 'loading', data: mapPlants([], NOW) }), '/overview');
    expect(screen.getByText('Loading your sites…')).toBeInTheDocument();
    unmount();
    live(workspaceOf({ error: 'We could not reach the server. Check your connection and try again.' }), '/sites');
    expect(screen.getByText(/can.t refresh your data/i)).toBeInTheDocument();
    expect(screen.getByText('Offline')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open main plant/i })).toBeInTheDocument();
  });
  it('saves the company name through the backend and shows it', async () => {
    const user = userEvent.setup();
    const save = vi.fn(async () => undefined);
    live(workspaceOf(), '/settings', { onCompanySave: save });
    await user.click(screen.getByRole('tab', { name: 'Workspace' }));
    const field = screen.getByLabelText('Company name');
    await user.type(field, 'ElecDesign Technology');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(save).toHaveBeenCalledWith('ElecDesign Technology');
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(screen.getAllByText('ElecDesign Technology').length).toBeGreaterThan(0);
  });
  it('keeps the old company name and shows the reason when saving fails', async () => {
    const user = userEvent.setup();
    live(workspaceOf(), '/settings', { onCompanySave: async () => { throw new Error('Another account already uses this.'); } });
    await user.click(screen.getByRole('tab', { name: 'Workspace' }));
    await user.type(screen.getByLabelText('Company name'), 'X Co');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Another account already uses this.')).toBeInTheDocument();
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});

describe('live sensor history', () => {
  const sensorRoute = '/sites/p1/plcs/c1/sensors/s1';

  it('draws the chart and the min / average / max from the backend, and asks again for another range', async () => {
    const user = userEvent.setup();
    const workspace = workspaceOf();
    live(workspace, sensorRoute);
    expect(await screen.findByRole('img', { name: /steam temperature over last 24 hours/i })).toBeInTheDocument();
    expect(workspace.loadHistory).toHaveBeenCalledWith('s1', '24h');
    expect(screen.getByText(/Minimum · 24 hours/).closest('.ui-kpi')).toHaveTextContent('10');
    expect(screen.getByText(/Average · 24 hours/).closest('.ui-kpi')).toHaveTextContent('20');
    expect(screen.getByText(/Maximum · 24 hours/).closest('.ui-kpi')).toHaveTextContent('30');
    expect(screen.getByText('Latest value').closest('.ui-kpi')).toHaveTextContent('129.46');
    await user.click(screen.getByRole('tab', { name: '7 days' }));
    await waitFor(() => expect(workspace.loadHistory).toHaveBeenCalledWith('s1', '7d'));
    expect(await screen.findByRole('img', { name: /last 7 days/i })).toBeInTheDocument();
  });
  it('says so when a range holds no readings, and when loading fails', async () => {
    const { unmount } = live(workspaceOf({ loadHistory: vi.fn(async () => ({ labels: [], values: [], summary: null })) }), sensorRoute);
    expect(await screen.findByText('No readings in this period')).toBeInTheDocument();
    unmount();
    live(workspaceOf({ loadHistory: vi.fn(async () => { throw new Error('The readings database is not available. Try again later.'); }) }), sensorRoute);
    expect(await screen.findByText('We could not load the readings')).toBeInTheDocument();
    expect(screen.getByText('The readings database is not available. Try again later.')).toBeInTheDocument();
  });
  it('does not ask for history of a sensor that has never reported', async () => {
    const workspace = workspaceOf();
    live(workspace, '/sites/p1/plcs/c1/sensors/s2');
    expect(await screen.findByText('Waiting for data')).toBeInTheDocument();
    expect(workspace.loadHistory).not.toHaveBeenCalled();
  });
});

describe('live config files', () => {
  const TOML = '[plc]\nname = "Boiler PLC"\n';
  const goodRoutes = {
    'GET /v1/configs': () => reply(200, [{ config_id: 'cfg1', file_name: 'main-plant__boiler-plc.config.toml', size: TOML.length, updated: '2026-12-26T10:00:00Z' }, { config_id: 'cfg2', file_name: 'unrelated.toml', size: 3, updated: null }]),
    'GET /v1/configs/cfg1/download': () => new Response(TOML, { status: 200 }),
  };
  const pick = async (dialog: HTMLElement, text: string) => {
    fireEvent.change(dialog.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [new File([text], 'backup.toml', { type: 'application/toml' })] } });
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Replace file' })).toBeEnabled());
  };

  it('matches stored files to PLCs by the <site>__<plc> name', async () => {
    startSession(tokens(), 'web-x', false);
    backend(goodRoutes);
    const { sites, plcs } = mapPlants(plants, NOW);
    const uploads = await loadUploads(sites, plcs);
    expect(Object.keys(uploads)).toEqual(['c1']);                                       // "unrelated.toml" belongs to no PLC
    expect(uploads.c1).toEqual({ content: TOML, uploadedName: 'main-plant__boiler-plc.config.toml', updated: '2026-12-26T10:00:00Z' });
  });
  it('stores a file under its name as plain text', async () => {
    startSession(tokens(), 'web-x', false);
    backend({ 'PUT /v1/configs/main-plant__boiler-plc.config.toml': () => reply(200, { config_id: 'x' }) });
    await saveUpload('main-plant__boiler-plc.config.toml', TOML);
    expect(calls[0].body).toBe(TOML);
    expect(calls[0].headers.get('Content-Type')).toBe('text/plain');
    backend({ 'PUT /v1/configs/a.config.toml': () => reply(422, { detail: 'The file is not valid TOML: nope' }) });
    await expect(saveUpload('a.config.toml', 'x')).rejects.toMatchObject({ message: 'The file is not valid TOML: nope' });
  });
  it('loads the stored files when the page opens, and a replacement is saved on the server before it shows', async () => {
    const user = userEvent.setup();
    startSession(tokens(), 'web-x', false);
    let putStatus = 422;
    backend({ ...goodRoutes, 'PUT /v1/configs/main-plant__boiler-plc.config.toml': () => (putStatus === 422 ? reply(422, { detail: 'The file is not valid TOML: nope' }) : reply(200, { config_id: 'cfg1' })) });
    live(workspaceOf(), '/files');
    const row = (await screen.findByText(/^Replaced /)).closest('li') as HTMLElement;     // the file stored on the server
    expect(within(row).getByText('Boiler PLC')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /replace main-plant__boiler-plc/i }));
    const dialog = await screen.findByRole('dialog');
    await pick(dialog, '[plc]\nname = "New"\n');
    await user.click(within(dialog).getByRole('button', { name: 'Replace file' }));
    expect(await within(dialog).findByText('The file is not valid TOML: nope')).toBeInTheDocument();   // refused: the dialog stays, with the reason
    putStatus = 200;
    await user.click(within(dialog).getByRole('button', { name: 'Replace file' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calls.filter((c) => c.method === 'PUT')).toHaveLength(2);
    expect(calls.at(-1)!.body).toBe('[plc]\nname = "New"\n');
  });
  it('shows why the stored files could not be loaded', async () => {
    startSession(tokens(), 'web-x', false);
    backend({ 'GET /v1/configs': () => reply(503, { detail: 'The server cannot read its configuration folder.' }) });
    live(workspaceOf(), '/files');
    expect(await screen.findByText('We could not load your uploaded files')).toBeInTheDocument();
    expect(screen.getByText('The server cannot read its configuration folder.')).toBeInTheDocument();
  });
});

// ---- the whole app, against the backend -------------------------------------------------------------------------------------

describe('App on the backend', () => {
  it('signs in, loads the workspace, and signs out', async () => {
    const user = userEvent.setup();
    backend({
      'POST /auth/login': () => reply(200, tokens()), 'GET /account/me': () => reply(200, profile),
      'GET /v1/plants': () => reply(200, { plants: [{ ...plants[0], plcs: [{ ...plants[0].plcs[0], last_reading: new Date().toISOString(), status: null }] }] }),
      'POST /auth/logout': () => reply(200, { ok: true }),
    });
    window.history.pushState({}, '', '/sites');
    render(<App />);                                                                       // no service passed: the real one
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.queryByText(/demo account/i)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/work email/i), 'adi@elecdesign.example');
    await user.type(screen.getByLabelText(/^password/i), 'Arcade@123');
    await user.click(screen.getByRole('button', { name: /^sign in/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Sites' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Open Main Plant' })).toBeInTheDocument();
    expect(screen.getByText('ElecDesign Technology')).toBeInTheDocument();                  // the company name from the account
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(screen.getByRole('menuitem', { name: /sign out/i }));
    await waitFor(() => expect(window.location.pathname).toBe('/sign-in'));
    expect(calls.some((c) => c.path === '/auth/logout')).toBe(true);
    expect(currentSession()).toBeNull();
  });
  it('shows the server\'s answer for a wrong password', async () => {
    const user = userEvent.setup();
    backend({ 'POST /auth/login': () => reply(401, { detail: 'Invalid username or password' }) });
    window.history.pushState({}, '', '/sign-in');
    render(<App />);
    await user.type(await screen.findByLabelText(/work email/i), 'adi@elecdesign.example');
    await user.type(screen.getByLabelText(/^password/i), 'nope');
    await user.click(screen.getByRole('button', { name: /^sign in/i }));
    expect(await screen.findByText('The email or password is incorrect.')).toBeInTheDocument();
  });
});
