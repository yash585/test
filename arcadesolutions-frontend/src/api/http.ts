/**
 * Talks to the ArcadeOT backend (the `arcadeweb-backend` FastAPI service): the base URL, the signed-in session and token refresh.
 * Everything else in `src/api/` goes through `apiFetch` / `apiJson`, so no page or hook handles tokens.
 *
 * Session: the backend issues a short-lived access token and a single-use refresh token. They are kept in `sessionStorage`
 * (gone when the tab closes) or, with "Keep me signed in", in `localStorage`. Any script on the page can read either store, so
 * the app must stay free of injected content; an httpOnly cookie would avoid that but needs a backend change (docs/API.md).
 */

/** `/api` by default: nginx forwards `/api` to the backend in production, and the dev server proxies it (vite.config.ts). */
export const API_BASE = (import.meta.env.VITE_API_BASE ?? '/api').replace(/\/+$/, '');

/** `status` 0 means the server could not be reached. `code` is the backend's short reason, e.g. `email-taken`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface Session { accessToken: string; refreshToken: string; expiresAt: number; deviceId: string }
export interface TokenResponse { access_token: string; refresh_token: string; expires_in: number }

const KEY = 'arcade-session';
const REFRESH_AHEAD_MS = 30_000;

/** sessionStorage first: a tab-only session wins over a remembered one. */
const stores = (): Storage[] => {
  try { return [window.sessionStorage, window.localStorage]; } catch { return []; }
};

function read(): { session: Session; store: Storage } | null {
  for (const store of stores()) {
    try {
      const raw = store.getItem(KEY);
      if (raw) return { session: JSON.parse(raw) as Session, store };
    } catch { /* unreadable: treat as signed out */ }
  }
  return null;
}

export const currentSession = (): Session | null => read()?.session ?? null;

export const newDeviceId = () => `web-${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)}`;

const toSession = (tokens: TokenResponse, deviceId: string): Session => ({
  accessToken: tokens.access_token, refreshToken: tokens.refresh_token, expiresAt: Date.now() + tokens.expires_in * 1000, deviceId,
});

type Listener = (signedIn: boolean) => void;
const listeners = new Set<Listener>();
const announce = (signedIn: boolean) => listeners.forEach((l) => l(signedIn));

/** Saves a new login. `remember` picks localStorage (until sign-out) over sessionStorage (until the tab closes). */
export function startSession(tokens: TokenResponse, deviceId: string, remember: boolean) {
  clearSession(false);
  const [tabStore, persistent] = stores();
  (remember ? persistent : tabStore)?.setItem(KEY, JSON.stringify(toSession(tokens, deviceId)));
}

export function clearSession(notify = true) {
  for (const store of stores()) { try { store.removeItem(KEY); } catch { /* storage unavailable */ } }
  if (notify) announce(false);
}

/**
 * Called when the session ends somewhere the app did not ask for (a refresh was refused, or another tab signed out) and when
 * another tab signs in. Returns the unsubscribe function.
 */
export function onSessionChange(listener: Listener): () => void {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => { listeners.delete(listener); if (listeners.size === 0) window.removeEventListener('storage', onStorage); };
}

function onStorage(event: StorageEvent) {
  if (event.storageArea === window.localStorage && (event.key === KEY || event.key === null)) announce(!!currentSession());
}

// ---- refresh ----------------------------------------------------------------------------------------------------------

let inflight: Promise<boolean> | null = null;

/** Refresh tokens are single-use, so one tab refreshing while another does the same would sign the loser out: take a lock across tabs. */
const withLock = <T,>(task: () => Promise<T>): Promise<T> =>
  typeof navigator !== 'undefined' && 'locks' in navigator ? (navigator.locks.request('arcade-token-refresh', task) as unknown as Promise<T>) : task();

async function refreshNow(usedAccessToken?: string): Promise<boolean> {
  const current = read();
  if (!current) return false;
  // another tab refreshed while this one waited for the lock: its tokens are already in storage
  if (usedAccessToken && current.session.accessToken !== usedAccessToken) return true;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: current.session.refreshToken, device_id: current.session.deviceId }),
    });
  } catch {
    throw new ApiError(0, 'We could not reach the server. Check your connection and try again.');
  }
  if (response.status === 401) { clearSession(); return false; }         // refused: the session is over
  if (!response.ok) throw new ApiError(response.status, 'We could not renew your session. Try again.');
  current.store.setItem(KEY, JSON.stringify(toSession((await response.json()) as TokenResponse, current.session.deviceId)));
  return true;
}

/** One refresh at a time in this tab; `usedAccessToken` is the token that was just refused (or about to expire). */
export function refreshSession(usedAccessToken?: string): Promise<boolean> {
  inflight ??= withLock(() => refreshNow(usedAccessToken)).finally(() => { inflight = null; });
  return inflight;
}

async function accessToken(): Promise<string | null> {
  let current = currentSession();
  if (!current) return null;
  if (current.expiresAt - Date.now() < REFRESH_AHEAD_MS) {
    if (!(await refreshSession(current.accessToken))) return null;
    current = currentSession();
  }
  return current?.accessToken ?? null;
}

// ---- requests ---------------------------------------------------------------------------------------------------------

export type ApiInit = RequestInit & { /** Send the access token (default). Login, sign-up and refresh pass `false`. */ auth?: boolean };

/** `fetch` against the API. Adds the access token, renews it when it is about to run out, and retries once after a 401. */
export async function apiFetch(path: string, init: ApiInit = {}): Promise<Response> {
  const { auth = true, ...rest } = init;
  const send = async (token: string | null) => {
    const headers = new Headers(rest.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    try { return await fetch(`${API_BASE}${path}`, { ...rest, headers }); }
    catch { throw new ApiError(0, 'We could not reach the server. Check your connection and try again.'); }
  };
  if (!auth) return send(null);

  const token = await accessToken();
  if (!token) throw new ApiError(401, 'Your session has ended. Sign in again.');
  let response = await send(token);
  if (response.status === 401) {
    if (await refreshSession(token)) response = await send(currentSession()?.accessToken ?? null);
    if (response.status === 401) clearSession();
  }
  return response;
}

async function toError(response: Response): Promise<ApiError> {
  let detail = '';
  let code: string | undefined;
  try {
    const body = (await response.json()) as { detail?: unknown; code?: unknown };
    if (typeof body.detail === 'string') detail = body.detail;
    else if (Array.isArray(body.detail) && body.detail[0] && typeof (body.detail[0] as { msg?: unknown }).msg === 'string') detail = (body.detail[0] as { msg: string }).msg;
    if (typeof body.code === 'string') code = body.code;
  } catch { /* not JSON */ }
  return new ApiError(response.status, detail || `The server answered ${response.status}.`, code);
}

/** JSON in, JSON out. Throws `ApiError` for any status outside 2xx. */
export async function apiJson<T = unknown>(path: string, { method = 'GET', body, auth = true }: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const response = await apiFetch(path, {
    method, auth,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw await toError(response);
  return (await response.json()) as T;
}

/** For callers that read text bodies themselves (config files). Throws `ApiError` for any status outside 2xx. */
export async function apiText(path: string, init: ApiInit = {}): Promise<string> {
  const response = await apiFetch(path, init);
  if (!response.ok) throw await toError(response);
  return response.text();
}
