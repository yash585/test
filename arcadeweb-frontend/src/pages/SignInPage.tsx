import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Alert, Button, Checkbox, Icon, Input } from '@ds/index';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../auth/AuthContext';
import { AuthError } from '../auth/types';
import { DEMO_CREDENTIALS } from '../auth/mockAuthService';
import { paths } from '../routes';
import { usePageTitle } from '../lib/usePageTitle';

export function SignInPage() {
  usePageTitle('Sign in');
  const { signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      await signIn({ email: email.trim(), password, remember });
      // GuestOnly sees the new session and moves on to the requested page.
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'We could not sign you in. Try again.');
      setBusy(false);
    }
  };

  return <AuthLayout titleId="signin-title" art={{ title: 'Every site, sensor and alert in one view.', text: 'Check plant performance from anywhere, without a trip to the control-panel HMI.' }}>
    <h1 id="signin-title">Welcome back</h1>
    <p className="auth-intro">Sign in to see how your sites are doing.</p>

    <Button variant="outline" size="lg" icon="building-2" className="sso-button" disabled title="Organization sign-in is not available yet">Continue with your organization</Button>
    <div className="auth-divider"><span /> <span>or</span> <span /></div>

    <form onSubmit={handleSubmit} noValidate>
      {error && <Alert type="error" placement="inline" className="auth-error" title={error} />}
      <Input label="Work email" type="email" placeholder="you@company.com" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      <Input
        label="Password"
        type={showPassword ? 'text' : 'password'}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        trailingAddon={<Button htmlType="button" variant="tertiary" icon={showPassword ? 'eye-off' : 'eye'} iconPosition="only" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} />}
      />
      <div className="auth-options">
        <Checkbox label="Keep me signed in" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
        <a href="#reset">Forgot password?</a>
      </div>
      <Button htmlType="submit" size="lg" className="auth-submit" loading={busy}>Sign in <Icon name="arrow-right" size={18} /></Button>
    </form>
    {import.meta.env.DEV && import.meta.env.VITE_AUTH === 'mock' && <p className="auth-footnote">Demo account: {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}</p>}

    <p className="auth-footnote">New to Arcade? <Link className="auth-link" to={paths.signUp}>Create an account</Link></p>
  </AuthLayout>;
}
