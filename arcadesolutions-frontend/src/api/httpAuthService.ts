import { AuthError, type AuthErrorCode, type AuthService, type AuthUser, type SignInInput, type SignUpInput } from '../auth/types';
import type { Account } from '../lib/registration';
import { ApiError, apiJson, clearSession, currentSession, newDeviceId, onSessionChange, startSession, type TokenResponse } from './http';

/**
 * The real `AuthService`: the backend's email + password login (see docs/API.md). Pages and guards use it exactly like the mock.
 * Endpoints: POST /auth/login, /auth/logout, /auth/confirm-password; POST /account/signup; GET and PATCH /account/me.
 */

interface ApiProfile { id: string; first_name: string; last_name: string; email: string; phone: string; workspace_id: string; company: string }

const toUser = (p: ApiProfile): AuthUser => ({
  id: p.id, firstName: p.first_name, lastName: p.last_name, email: p.email, phone: p.phone, tenantId: p.workspace_id, company: p.company,
});

const UNREACHABLE = 'We could not reach the server. Check your connection and try again.';

/** Turns whatever went wrong into an error a screen can show. `byStatus` gives the code and message for statuses with a fixed meaning. */
function asAuthError(error: unknown, fallback: string, byStatus: Record<number, [AuthErrorCode, string]> = {}): AuthError {
  if (error instanceof AuthError) return error;
  if (error instanceof ApiError) {
    if (error.status === 0) return new AuthError('unavailable', UNREACHABLE);
    const fixed = byStatus[error.status];
    if (fixed) return new AuthError(fixed[0], fixed[1]);
    if (error.code === 'email-taken' || error.code === 'tenant-taken') return new AuthError(error.code, error.message);
    if (error.status === 401) return new AuthError('unauthenticated', 'Your session has ended. Sign in again.');
    return new AuthError('unavailable', error.status === 429 || error.status === 422 ? error.message : fallback);
  }
  return new AuthError('unavailable', fallback);
}

const loadProfile = async () => toUser(await apiJson<ApiProfile>('/account/me'));

export function createHttpAuthService(): AuthService {
  const signIn = async ({ email, password, remember }: SignInInput): Promise<AuthUser> => {
    try {
      const deviceId = newDeviceId();
      const tokens = await apiJson<TokenResponse>('/auth/login', { method: 'POST', auth: false, body: { username: email.trim(), password, device_id: deviceId, device_name: 'web' } });
      startSession(tokens, deviceId, remember);
      try { return await loadProfile(); } catch (e) { clearSession(false); throw e; }
    } catch (e) {
      throw asAuthError(e, 'We could not sign you in. Try again.', { 401: ['invalid-credentials', 'The email or password is incorrect.'] });
    }
  };

  return {
    async getSession() {
      if (!currentSession()) return null;
      try { return await loadProfile(); }
      catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; }      // a server that is down is not a sign-out
    },

    signIn,

    async signUp({ password, ...account }: SignUpInput) {
      try {
        await apiJson('/account/signup', { method: 'POST', auth: false, body: {
          first_name: account.firstName, last_name: account.lastName, tenant_email: account.email, tenant_mob: account.phone, password, workspace_id: account.tenantId,
        } });
      } catch (e) {
        throw asAuthError(e, 'We could not create your account. Try again.');
      }
      return signIn({ email: account.email, password, remember: false });
    },

    async signOut() {
      const session = currentSession();
      try {
        if (session) await apiJson('/auth/logout', { method: 'POST', auth: false, body: { refresh_token: session.refreshToken, device_id: session.deviceId } });
      } catch { /* the server could not be told; the device forgets the session either way */ }
      finally { clearSession(); }
    },

    async updateProfile(next: Account) {
      try {
        return toUser(await apiJson<ApiProfile>('/account/me', { method: 'PATCH', body: {
          first_name: next.firstName, last_name: next.lastName, email: next.email, phone: next.phone,
          ...(next.company !== undefined ? { company: next.company } : {}),
        } }));
      } catch (e) {
        throw asAuthError(e, 'We could not save your changes. Try again.');
      }
    },

    async confirmPassword(password: string) {
      try {
        await apiJson('/auth/confirm-password', { method: 'POST', body: { password } });
      } catch (e) {
        throw asAuthError(e, 'We could not confirm your password. Try again.', { 403: ['invalid-credentials', 'The password is incorrect.'] });
      }
    },

    /** Another tab signed out (or the session was refused): signed out here too. Another tab signed in: load that person. */
    subscribe(listener) {
      return onSessionChange((signedIn) => {
        if (!signedIn) { listener(null); return; }
        loadProfile().then(listener, () => listener(null));
      });
    },
  };
}
