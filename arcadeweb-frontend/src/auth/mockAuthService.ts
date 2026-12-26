import type { Account } from '../lib/registration';
import { AuthError, type AuthService, type AuthUser, type SignInInput, type SignUpInput } from './types';

/**
 * Development-only AuthService that keeps a fake user table and session in browser storage.
 * It exists so the screens, guards and session flow can be built and tested before the FastAPI contract exists.
 * Replace it with a real service in `App.tsx`; nothing here is secure (the hash is not cryptographic, storage is readable).
 */

/** Seeded account that sees the sample dashboard data. Every other account starts with an empty workspace. */
export const DEMO_USER_ID = 'user-demo';
export const DEMO_CREDENTIALS = { email: 'adi@elecdesign.example', password: 'Arcade@123' } as const;
export const isSampleWorkspace = (user: AuthUser) => user.id === DEMO_USER_ID;

interface StoredUser extends AuthUser { salt: string; passwordHash: string }
interface StoredSession { userId: string; expiresAt: number }

const USERS_KEY = 'arcade-mock-auth:users';
const SESSION_KEY = 'arcade-mock-auth:session';
const SESSION_HOURS = 8;
const REMEMBER_DAYS = 30;

export interface MockAuthOptions {
  /** Where users and "remembered" sessions live. Defaults to localStorage. */
  persistent?: Storage;
  /** Where sessions without "Keep me signed in" live (cleared when the tab closes). Defaults to sessionStorage. */
  session?: Storage;
  /** Simulated network delay in ms. Defaults to 350; tests pass 0. */
  latencyMs?: number;
}

const randomId = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);

/** cyrb53 string hash. Mock only; the real backend hashes passwords server-side. */
function mockHash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

const publicUser = ({ salt: _salt, passwordHash: _hash, ...user }: StoredUser): AuthUser => user;
const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function createMockAuthService(options: MockAuthOptions = {}): AuthService {
  const persistent = options.persistent ?? window.localStorage;
  const sessionStore = options.session ?? window.sessionStorage;
  const latency = options.latencyMs ?? 350;
  const wait = () => (latency > 0 ? new Promise<void>((resolve) => setTimeout(resolve, latency)) : Promise.resolve());
  const listeners = new Set<(user: AuthUser | null) => void>();

  const read = <T,>(store: Storage, key: string): T | null => {
    try { const raw = store.getItem(key); return raw ? (JSON.parse(raw) as T) : null; } catch { return null; }
  };
  const write = (store: Storage, key: string, value: unknown) => { try { store.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } };
  const remove = (store: Storage, key: string) => { try { store.removeItem(key); } catch { /* storage unavailable */ } };

  const users = (): StoredUser[] => {
    const existing = read<StoredUser[]>(persistent, USERS_KEY);
    if (existing) return existing;
    const salt = randomId();
    const seeded: StoredUser[] = [{
      id: DEMO_USER_ID, firstName: 'Adi', lastName: 'Sakhare', email: DEMO_CREDENTIALS.email, phone: '+919876500000', tenantId: 'elecdesign',
      salt, passwordHash: mockHash(salt + DEMO_CREDENTIALS.password),
    }];
    write(persistent, USERS_KEY, seeded);
    return seeded;
  };

  /** Puts the seeded demo account back with its documented email and password; an account that took its email is renamed. */
  const restoreDemo = () => {
    const all = users();
    const demo = all.find((u) => u.id === DEMO_USER_ID);
    const salt = demo?.salt ?? randomId();
    const restored: StoredUser = { id: DEMO_USER_ID, firstName: demo?.firstName ?? 'Adi', lastName: demo?.lastName ?? 'Sakhare', phone: demo?.phone ?? '+919876500000', tenantId: demo?.tenantId ?? 'elecdesign', email: DEMO_CREDENTIALS.email, salt, passwordHash: mockHash(salt + DEMO_CREDENTIALS.password) };
    const others = all.filter((u) => u.id !== DEMO_USER_ID).map((u) => (sameEmail(u.email, DEMO_CREDENTIALS.email) ? { ...u, email: `old-${u.email}` } : u));
    write(persistent, USERS_KEY, [restored, ...others]);
  };

  const startSession = (userId: string, remember: boolean) => {
    const ms = (remember ? REMEMBER_DAYS * 24 : SESSION_HOURS) * 3_600_000;
    const session: StoredSession = { userId, expiresAt: Date.now() + ms };
    remove(persistent, SESSION_KEY); remove(sessionStore, SESSION_KEY);
    write(remember ? persistent : sessionStore, SESSION_KEY, session);
  };
  const currentSession = (): StoredSession | null => {
    const session = read<StoredSession>(sessionStore, SESSION_KEY) ?? read<StoredSession>(persistent, SESSION_KEY);
    return session && session.expiresAt > Date.now() ? session : null;
  };
  const currentUser = (): StoredUser | null => {
    const session = currentSession();
    return session ? users().find((u) => u.id === session.userId) ?? null : null;
  };
  const notify = () => { const user = currentUser(); listeners.forEach((l) => l(user ? publicUser(user) : null)); };

  // Another tab signing in or out changes the persistent session key.
  const onStorage = (event: StorageEvent) => { if (event.storageArea === persistent && (event.key === SESSION_KEY || event.key === null)) notify(); };

  return {
    async getSession() { await wait(); const user = currentUser(); return user ? publicUser(user) : null; },

    async signIn({ email, password, remember }: SignInInput) {
      await wait();
      // The dev hint on the sign-in page always works: if the browser's stored demo account was edited (new email or password) or its
      // email was taken by another account, put the documented demo account back before checking.
      if (sameEmail(email, DEMO_CREDENTIALS.email) && password === DEMO_CREDENTIALS.password) restoreDemo();
      const user = users().find((u) => sameEmail(u.email, email));
      if (!user || user.passwordHash !== mockHash(user.salt + password)) throw new AuthError('invalid-credentials', 'The email or password is incorrect.');
      startSession(user.id, remember);
      return publicUser(user);
    },

    async signUp({ password, ...account }: SignUpInput) {
      await wait();
      const all = users();
      if (all.some((u) => sameEmail(u.email, account.email))) throw new AuthError('email-taken', 'An account with this email already exists.');
      if (all.some((u) => u.tenantId === account.tenantId)) throw new AuthError('tenant-taken', 'This workspace ID is taken. Choose another.');
      const salt = randomId();
      const created: StoredUser = { ...account, id: `user-${randomId()}`, salt, passwordHash: mockHash(salt + password) };
      write(persistent, USERS_KEY, [...all, created]);
      startSession(created.id, false);
      return publicUser(created);
    },

    async signOut() {
      await wait();
      remove(persistent, SESSION_KEY); remove(sessionStore, SESSION_KEY);
    },

    async updateProfile(next: Account) {
      await wait();
      const user = currentUser();
      if (!user) throw new AuthError('unauthenticated', 'Your session has ended. Sign in again.');
      const all = users();
      if (all.some((u) => u.id !== user.id && sameEmail(u.email, next.email))) throw new AuthError('email-taken', 'Another account already uses this email.');
      // The workspace ID is not editable from the profile.
      const updated: StoredUser = { ...user, firstName: next.firstName, lastName: next.lastName, email: next.email, phone: next.phone };
      write(persistent, USERS_KEY, all.map((u) => (u.id === user.id ? updated : u)));
      return publicUser(updated);
    },

    async confirmPassword(password: string) {
      await wait();
      const user = currentUser();
      if (!user) throw new AuthError('unauthenticated', 'Your session has ended. Sign in again.');
      if (user.passwordHash !== mockHash(user.salt + password)) throw new AuthError('invalid-credentials', 'The password is incorrect.');
    },

    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener('storage', onStorage);
      listeners.add(listener);
      return () => { listeners.delete(listener); if (listeners.size === 0) window.removeEventListener('storage', onStorage); };
    },
  };
}
