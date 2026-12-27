import { useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { paths } from '../routes';
import { useAuth } from './AuthContext';

function Splash() {
  return <div className="route-splash" role="status" aria-live="polite">Loading…</div>;
}

/** Signed-in pages. Signed-out visitors go to sign-in and come back to the page they asked for afterwards. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  // This layout stays mounted across sign-out, so a person who signs out is not sent back to that page when they sign in again.
  const wasSignedIn = useRef(false);
  if (status === 'authenticated') wasSignedIn.current = true;

  if (status === 'loading') return <Splash />;
  if (status === 'unauthenticated') return <Navigate to={paths.signIn} replace state={wasSignedIn.current ? undefined : { from: location }} />;
  return <Outlet />;
}

/** Sign-in and sign-up. Signed-in visitors skip them. */
export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Splash />;
  if (status === 'authenticated') {
    const from = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
    return <Navigate to={from ? `${from.pathname}${from.search ?? ''}` : paths.overview} replace />;
  }
  return <Outlet />;
}
