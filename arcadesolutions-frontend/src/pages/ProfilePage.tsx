import { useState } from 'react';
import { Avatar, Badge, Button, Input } from '@ds/index';
import { PageHeader } from '../components/PageHeader';
import { normalizePhone, validators, type Account } from '../lib/registration';

type Field = 'firstName' | 'lastName' | 'email' | 'phone';

export function ProfilePage({ account, role, onSave }: { account: Account; role: string; onSave: (next: Account) => void | Promise<void> }) {
  const [values, setValues] = useState({ firstName: account.firstName, lastName: account.lastName, email: account.email, phone: account.phone });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const errors: Record<Field, string> = { firstName: validators.firstName(values.firstName), lastName: validators.lastName(values.lastName), email: validators.email(values.email), phone: validators.phone(values.phone) };
  const shown = (f: Field) => (touched[f] ? errors[f] : f === 'email' ? saveError : '');
  const bind = (f: Field) => ({
    value: values[f], status: shown(f) ? 'error' as const : 'default' as const, hint: shown(f) || undefined,
    onChange: (e: { target: { value: string } }) => { setValues((v) => ({ ...v, [f]: e.target.value })); setSaved(false); setSaveError(''); },
    onBlur: () => setTouched((t) => ({ ...t, [f]: true })),
  });
  const dirty = values.firstName !== account.firstName || values.lastName !== account.lastName || values.email !== account.email || values.phone !== account.phone;
  const initials = `${values.firstName[0] ?? ''}${values.lastName[0] ?? ''}`.toUpperCase() || 'U';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched({ firstName: true, lastName: true, email: true, phone: true });
    if (Object.values(errors).some(Boolean)) return;
    const next = { firstName: values.firstName.trim(), lastName: values.lastName.trim(), email: values.email.trim(), phone: normalizePhone(values.phone) };
    try {
      await onSave({ ...account, ...next });
      setValues(next); setSaved(true);       // show what was stored (trimmed, phone without spaces); the form stays mounted so "Saved" is visible
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'We could not save your changes.');
    }
  };

  return <>
    <PageHeader title="Profile" subtitle="Your personal details." />
    <section className="panel page-panel profile-card">
      <div className="profile-summary">
        <Avatar type="initials" initials={initials} size="2xl" />
        <div><h2>{`${account.firstName} ${account.lastName}`.trim() || 'Your name'}</h2><p>{account.email}</p>
          <div className="profile-meta"><Badge size="sm" color="primary">{role}</Badge>{account.tenantId && <Badge size="sm" color="neutral">@{account.tenantId}</Badge>}</div></div>
      </div>
      <form className="settings-form" onSubmit={submit} noValidate>
        <div className="auth-row">
          <Input label="First name" autoComplete="given-name" required {...bind('firstName')} />
          <Input label="Last name" autoComplete="family-name" required {...bind('lastName')} />
        </div>
        <Input label="Email" type="email" autoComplete="email" required {...bind('email')} />
        <Input label="Phone number" type="tel" autoComplete="tel" leadingIcon="phone" required {...bind('phone')} />
        <div className="settings-actions"><Button htmlType="submit" disabled={!dirty}>Save changes</Button>{saved && <Badge size="sm" color="success" icon="check">Saved</Badge>}</div>
      </form>
    </section>
  </>;
}
