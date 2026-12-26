import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { DEMO_CREDENTIALS, createMockAuthService } from '../src/auth/mockAuthService';
import { AuthError } from '../src/auth/types';
import { MemoryStorage, testAuthService } from './helpers';

const newAccount = { firstName: 'Priya', lastName: 'Rao', email: 'priya@example.com', phone: '+919800000000', tenantId: 'priya-rao', password: 'long-password-1' };

describe('mock auth service', () => {
  it('signs in with valid credentials and rejects wrong ones with the same error', async () => {
    const service = testAuthService();
    await expect(service.signIn({ ...DEMO_CREDENTIALS, remember: false })).resolves.toMatchObject({ email: DEMO_CREDENTIALS.email });
    await expect(service.signIn({ email: DEMO_CREDENTIALS.email, password: 'wrong-password', remember: false })).rejects.toMatchObject({ code: 'invalid-credentials' });
    await expect(service.signIn({ email: 'nobody@example.com', password: 'x', remember: false })).rejects.toBeInstanceOf(AuthError);
  });
  it('matches email case-insensitively and never exposes password data', async () => {
    const user = await testAuthService().signIn({ email: DEMO_CREDENTIALS.email.toUpperCase(), password: DEMO_CREDENTIALS.password, remember: false });
    expect(Object.keys(user)).not.toContain('passwordHash');
    expect(Object.keys(user)).not.toContain('salt');
  });
  it('registers an account, signs it in and blocks duplicate email or workspace ID', async () => {
    const service = testAuthService();
    const created = await service.signUp(newAccount);
    expect(created).toMatchObject({ email: 'priya@example.com', tenantId: 'priya-rao' });
    expect(await service.getSession()).toMatchObject({ id: created.id });
    await expect(service.signUp({ ...newAccount, tenantId: 'other' })).rejects.toMatchObject({ code: 'email-taken' });
    await expect(service.signUp({ ...newAccount, email: 'other@example.com' })).rejects.toMatchObject({ code: 'tenant-taken' });
  });
  it('restores and ends sessions, and remembers only when asked', async () => {
    const persistent = new MemoryStorage(); const session = new MemoryStorage();
    const a = createMockAuthService({ persistent, session, latencyMs: 0 });
    await a.signIn({ ...DEMO_CREDENTIALS, remember: false });
    expect(await createMockAuthService({ persistent, session, latencyMs: 0 }).getSession()).not.toBeNull();
    // a closed tab loses the session-only login
    expect(await createMockAuthService({ persistent, session: new MemoryStorage(), latencyMs: 0 }).getSession()).toBeNull();
    await a.signIn({ ...DEMO_CREDENTIALS, remember: true });
    expect(await createMockAuthService({ persistent, session: new MemoryStorage(), latencyMs: 0 }).getSession()).not.toBeNull();
    await a.signOut();
    expect(await a.getSession()).toBeNull();
  });
  it('restores the demo account when its stored email or password was changed or taken', async () => {
    const service = testAuthService();
    const me = await service.signIn({ ...DEMO_CREDENTIALS, remember: false });
    await service.updateProfile({ ...me, email: 'changed@example.com' });
    await service.signOut();
    await service.signUp({ ...newAccount, email: DEMO_CREDENTIALS.email });
    await service.signOut();
    await expect(service.signIn({ ...DEMO_CREDENTIALS, remember: false })).resolves.toMatchObject({ id: 'user-demo', email: DEMO_CREDENTIALS.email });
    // the account that had taken the email keeps working under its renamed email
    await service.signOut();
    await expect(service.signIn({ email: `old-${DEMO_CREDENTIALS.email}`, password: newAccount.password, remember: false })).resolves.toMatchObject({ firstName: 'Priya' });
  });
  it('confirms the signed-in user\'s password without changing the session', async () => {
    const service = testAuthService();
    await expect(service.confirmPassword(DEMO_CREDENTIALS.password)).rejects.toMatchObject({ code: 'unauthenticated' });
    await service.signIn({ ...DEMO_CREDENTIALS, remember: false });
    await expect(service.confirmPassword(DEMO_CREDENTIALS.password)).resolves.toBeUndefined();
    await expect(service.confirmPassword('nope')).rejects.toMatchObject({ code: 'invalid-credentials' });
    expect(await service.getSession()).not.toBeNull();
  });
  it('updates the profile but not the workspace ID, and rejects an email another account uses', async () => {
    const service = testAuthService();
    const me = await service.signIn({ ...DEMO_CREDENTIALS, remember: false });
    await service.signUp(newAccount);
    await service.signIn({ ...DEMO_CREDENTIALS, remember: false });
    const next = await service.updateProfile({ ...me, firstName: 'Adinath', tenantId: 'hijack' });
    expect(next).toMatchObject({ firstName: 'Adinath', tenantId: 'elecdesign' });
    await expect(service.updateProfile({ ...me, email: newAccount.email })).rejects.toMatchObject({ code: 'email-taken' });
  });
});

describe('routing and guards', () => {
  beforeEach(() => { window.history.pushState({}, '', '/'); localStorage.clear(); });

  const open = (path: string) => { window.history.pushState({}, '', path); return render(<App authService={testAuthService()} />); };

  it('sends a signed-out visitor to sign-in, then returns them to the page they asked for', async () => {
    const user = userEvent.setup();
    open('/alerts');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/sign-in');
    await user.type(screen.getByLabelText(/work email/i), DEMO_CREDENTIALS.email);
    await user.type(screen.getByLabelText(/^password/i), DEMO_CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: /^sign in/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Alerts' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/alerts');
  });
  it('shows an error for wrong credentials and stays on sign-in', async () => {
    const user = userEvent.setup();
    open('/sign-in');
    await user.type(await screen.findByLabelText(/work email/i), DEMO_CREDENTIALS.email);
    await user.type(screen.getByLabelText(/^password/i), 'not-the-password');
    await user.click(screen.getByRole('button', { name: /^sign in/i }));
    expect(await screen.findByText('The email or password is incorrect.')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/sign-in');
  });
  it('navigates by URL, updates the URL from the sidebar and signs out', async () => {
    const user = userEvent.setup();
    const service = testAuthService();
    await service.signIn({ ...DEMO_CREDENTIALS, remember: false });
    window.history.pushState({}, '', '/');
    render(<App authService={service} />);
    expect(await screen.findByRole('heading', { level: 1, name: /good morning/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/overview');
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: /^Sites/ }));
    expect(window.location.pathname).toBe('/sites');
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(screen.getByRole('menuitem', { name: /sign out/i }));
    await waitFor(() => expect(window.location.pathname).toBe('/sign-in'));
    expect(await service.getSession()).toBeNull();
  });
  it('sends an unknown signed-in URL to the overview and keeps signed-in users off sign-in', async () => {
    const service = testAuthService();
    await service.signIn({ ...DEMO_CREDENTIALS, remember: false });
    window.history.pushState({}, '', '/sign-in');
    render(<App authService={service} />);
    await screen.findByRole('heading', { level: 1, name: /good morning/i });
    expect(window.location.pathname).toBe('/overview');
  });
});
