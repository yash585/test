import type { Account } from '../lib/registration';

/**
 * Frontend auth contract. Pages and guards depend only on this file and `AuthContext`, never on how sessions are stored.
 * To connect the real backend, implement `AuthService` against the FastAPI endpoints and pass it to `<AuthProvider>` in `App.tsx`.
 * The backend login/session contract is unresolved (see docs/API.md), so `mockAuthService.ts` is the only implementation today.
 */

/** The signed-in person. `id` is opaque; the backend decides authorization, the client never does. */
export type AuthUser = Account & { id: string };

export interface SignInInput { email: string; password: string; remember: boolean }
export type SignUpInput = Account & { password: string };

export type AuthErrorCode = 'invalid-credentials' | 'email-taken' | 'tenant-taken' | 'unauthenticated' | 'unavailable';

/** A failure a screen can show. Services translate transport/backend errors into one of these codes. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export interface AuthService {
  /** The current session's user, or null when signed out or expired. Called once on app start to restore a session. */
  getSession(): Promise<AuthUser | null>;
  signIn(input: SignInInput): Promise<AuthUser>;
  /** Creates the account and signs it in (assumed; whether the backend does that is unresolved). */
  signUp(input: SignUpInput): Promise<AuthUser>;
  signOut(): Promise<void>;
  updateProfile(next: Account): Promise<AuthUser>;
  /** Re-checks the signed-in user's password before a sensitive action (viewing, downloading or replacing config files). Rejects with `invalid-credentials` when wrong. Does not change the session. */
  confirmPassword(password: string): Promise<void>;
  /** Optional: be told when the session changes elsewhere (another tab signed out, or the session expired). */
  subscribe?(listener: (user: AuthUser | null) => void): () => void;
}
