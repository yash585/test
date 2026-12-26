import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Account } from '../lib/registration';
import type { AuthService, AuthUser, SignInInput, SignUpInput } from './types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  /** `loading` only until the first session check finishes. */
  status: AuthStatus;
  user: AuthUser | null;
  signIn: (input: SignInInput) => Promise<AuthUser>;
  signUp: (input: SignUpInput) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  updateProfile: (next: Account) => Promise<AuthUser>;
  confirmPassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Owns the session for the whole app. All backend access goes through the injected `service`. */
export function AuthProvider({ service, children }: { service: AuthService; children: ReactNode }) {
  const [state, setState] = useState<{ status: AuthStatus; user: AuthUser | null }>({ status: 'loading', user: null });
  const apply = useCallback((user: AuthUser | null) => setState({ status: user ? 'authenticated' : 'unauthenticated', user }), []);

  useEffect(() => {
    let active = true;
    service.getSession().then((user) => { if (active) apply(user); }, () => { if (active) apply(null); });
    const unsubscribe = service.subscribe?.((user) => { if (active) apply(user); });
    return () => { active = false; unsubscribe?.(); };
  }, [service, apply]);

  const value = useMemo<AuthContextValue>(() => ({
    ...state,
    signIn: async (input) => { const user = await service.signIn(input); apply(user); return user; },
    signUp: async (input) => { const user = await service.signUp(input); apply(user); return user; },
    signOut: async () => { try { await service.signOut(); } finally { apply(null); } },
    updateProfile: async (next) => { const user = await service.updateProfile(next); apply(user); return user; },
    confirmPassword: (password) => service.confirmPassword(password),
  }), [state, service, apply]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
