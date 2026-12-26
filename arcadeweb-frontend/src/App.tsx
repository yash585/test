import { useMemo, useState } from 'react';
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router';
import './pages/pages.css';
import './pages/app-pages.css';
import { OverviewPage } from './pages/OverviewPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { GuestOnly, RequireAuth } from './auth/guards';
import { createMockAuthService, isSampleWorkspace } from './auth/mockAuthService';
import type { AuthService } from './auth/types';
import { createHttpAuthService } from './api/httpAuthService';
import { useWorkspace } from './api/useWorkspace';
import type { Site } from './lib/registration';
import type { Plc } from './lib/equipment';
import { paths } from './routes';

/** `?preview=dashboard` renders the dashboard alone; the sign-in art panel embeds it as its product mockup. */
const isDashboardPreview = new URLSearchParams(window.location.search).get('preview') === 'dashboard';
// The mockup is a picture, not an app: inert (no focus, clicks, keyboard shortcuts or scrolling) and still (no entrance animations).
if (isDashboardPreview) {
  document.documentElement.classList.add('is-preview');
  document.documentElement.setAttribute('inert', '');
}

/** The signed-in app. Equipment created in the setup flow lives here (memory only until the backend contracts exist). */
function Workspace() {
  const { user, signOut, updateProfile, confirmPassword } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [plcs, setPlcs] = useState<Plc[]>([]);
  if (!user) return null;
  return <OverviewPage
    account={user}
    onAccountChange={async (next) => { await updateProfile(next); }}
    onConfirmPassword={confirmPassword}
    onboarding={!isSampleWorkspace(user)}
    setup={{ sites, plcs, onSaveSite: (site) => setSites((list) => [...list, site]), onSavePlc: (plc) => setPlcs((list) => [...list, plc]) }}
    onSignOut={() => { void signOut(); }}
  />;
}

/** The signed-in app on live data: sites, PLCs, sensors and files come from the backend. Read-only; the desktop app creates the plant. */
function LiveWorkspace() {
  const { user, signOut, updateProfile, confirmPassword } = useAuth();
  const workspace = useWorkspace();
  if (!user) return null;
  return <OverviewPage
    account={user}
    companyName={user.company ?? ''}
    onAccountChange={async (next) => { await updateProfile(next); }}
    onCompanySave={async (name) => { await updateProfile({ ...user, company: name }); }}
    onConfirmPassword={confirmPassword}
    workspace={workspace}
    onSignOut={() => { void signOut(); }}
  />;
}

/**
 * Talks to the backend (docs/API.md) unless an `authService` is passed (tests) or the build sets `VITE_AUTH=mock`, which runs the
 * whole app on the in-browser mock service and sample data with no backend.
 */
export function App({ authService }: { authService?: AuthService }) {
  const live = !authService && import.meta.env.VITE_AUTH !== 'mock';
  const service = useMemo(() => authService ?? (live ? createHttpAuthService() : createMockAuthService()), [authService, live]);

  if (isDashboardPreview) {
    return <MemoryRouter initialEntries={[paths.overview]}><OverviewPage onSignOut={() => undefined} companyName="XYZ Technologies" /></MemoryRouter>;
  }
  return <BrowserRouter>
    <AuthProvider service={service}>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path={paths.signIn} element={<SignInPage />} />
          <Route path={paths.signUp} element={<SignUpPage />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="/*" element={live ? <LiveWorkspace /> : <Workspace />} />
        </Route>
        <Route path="*" element={<Navigate to={paths.overview} replace />} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>;
}
