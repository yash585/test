import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Alert, Button, Icon, Input } from '@ds/index';
import { AuthLayout } from '../components/AuthLayout';
import { normalizePhone, sanitizeTenantId, slugifyTenantId, validators } from '../lib/registration';
import { useAuth } from '../auth/AuthContext';
import { AuthError } from '../auth/types';
import { paths } from '../routes';
import { usePageTitle } from '../lib/usePageTitle';

type Field = 'firstName' | 'lastName' | 'email' | 'phone' | 'password' | 'tenantId';

export function SignUpPage() {
  usePageTitle('Create account');
  const { signUp } = useAuth();
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', tenantId: '' });
  const [tenantEdited, setTenantEdited] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [showPassword, setShowPassword] = useState(false);

  const errors: Record<Field, string> = {
    firstName: validators.firstName(values.firstName), lastName: validators.lastName(values.lastName), email: validators.email(values.email),
    phone: validators.phone(values.phone), password: validators.password(values.password), tenantId: validators.tenantId(values.tenantId),
  };
  const shown = (field: Field) => (touched[field] ? errors[field] || serverErrors[field] || '' : '');
  const touch = (field: Field) => () => setTouched((t) => ({ ...t, [field]: true }));
  const status = (field: Field) => (shown(field) ? 'error' as const : 'default' as const);

  /** Typing a name keeps the workspace ID in sync until the user edits the ID themselves. */
  const setName = (field: 'firstName' | 'lastName') => (value: string) => setValues((v) => {
    const next = { ...v, [field]: value };
    return tenantEdited ? next : { ...next, tenantId: slugifyTenantId(`${next.firstName} ${next.lastName}`) };
  });
  const clearServer = (field: Field) => setServerErrors((e) => ({ ...e, [field]: undefined }));
  const setField = (field: 'email' | 'phone' | 'password') => (value: string) => { clearServer(field); setValues((v) => ({ ...v, [field]: value })); };
  const setTenant = (value: string) => { clearServer('tenantId'); setTenantEdited(true); setValues((v) => ({ ...v, tenantId: sanitizeTenantId(value) })); };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setTouched({ firstName: true, lastName: true, email: true, phone: true, password: true, tenantId: true });
    if (Object.values(errors).some(Boolean)) return;
    setBusy(true); setFormError('');
    try {
      await signUp({ firstName: values.firstName.trim(), lastName: values.lastName.trim(), email: values.email.trim(), phone: normalizePhone(values.phone), tenantId: values.tenantId, password: values.password });
      // GuestOnly sees the new session and opens the dashboard.
    } catch (e) {
      if (e instanceof AuthError && e.code === 'email-taken') setServerErrors({ email: e.message });
      else if (e instanceof AuthError && e.code === 'tenant-taken') setServerErrors({ tenantId: e.message });
      else setFormError('We could not create your account. Try again.');
      setBusy(false);
    }
  };

  return <AuthLayout titleId="signup-title" art={{ title: 'Set up once. Monitor from anywhere.', text: 'Create your account, then add your sites, controllers and sensors from your dashboard.' }}>
    <h1 id="signup-title">Create your account</h1>
    <p className="auth-intro">It only takes a minute.</p>

    <form onSubmit={handleSubmit} noValidate>
      {formError && <Alert type="error" placement="inline" className="auth-error" title={formError} />}
      <div className="auth-row">
        <Input label="First name" placeholder="First name" autoComplete="given-name" required value={values.firstName} onChange={(e) => setName('firstName')(e.target.value)} onBlur={touch('firstName')} status={status('firstName')} hint={shown('firstName') || undefined} />
        <Input label="Last name" placeholder="Last name" autoComplete="family-name" required value={values.lastName} onChange={(e) => setName('lastName')(e.target.value)} onBlur={touch('lastName')} status={status('lastName')} hint={shown('lastName') || undefined} />
      </div>
      <Input label="Work email" type="email" placeholder="you@company.com" autoComplete="email" required value={values.email} onChange={(e) => setField('email')(e.target.value)} onBlur={touch('email')} status={status('email')} hint={shown('email') || undefined} />
      <Input label="Phone number" type="tel" placeholder="+91 98765 43210" autoComplete="tel" leadingIcon="phone" required value={values.phone} onChange={(e) => setField('phone')(e.target.value)} onBlur={touch('phone')} status={status('phone')} hint={shown('phone') || undefined} />
      <Input
        label="Password"
        type={showPassword ? 'text' : 'password'}
        placeholder="Create a password"
        autoComplete="new-password"
        required
        value={values.password}
        onChange={(e) => setField('password')(e.target.value)}
        onBlur={touch('password')}
        status={status('password')}
        hint={shown('password') || 'At least 8 characters.'}
        trailingAddon={<Button htmlType="button" variant="tertiary" icon={showPassword ? 'eye-off' : 'eye'} iconPosition="only" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} />}
      />
      <Input label="Workspace ID" placeholder="your-workspace" autoComplete="off" autoCapitalize="none" spellCheck={false} leadingText="@" required value={values.tenantId} onChange={(e) => setTenant(e.target.value)} onBlur={touch('tenantId')} status={status('tenantId')} hint={shown('tenantId') || 'Created from your name. Edit it to anything you like.'} />
      <Button htmlType="submit" size="lg" className="auth-submit" loading={busy}>Create account <Icon name="arrow-right" size={18} /></Button>
    </form>

    <p className="auth-footnote">Already have an account? <Link className="auth-link" to={paths.signIn}>Sign in</Link></p>
  </AuthLayout>;
}
