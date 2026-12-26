import { useState } from 'react';
import { Badge, Button, Input, ModalOption, Select, Tabs, Toggle } from '@ds/index';
import { PageHeader } from '../components/PageHeader';
import { usePrefs } from '../lib/usePrefs';
import type { ThemeMode } from '../theme';

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'India (IST, UTC+05:30)' }, { value: 'Asia/Dubai', label: 'Dubai (GST, UTC+04:00)' }, { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'America/New_York', label: 'New York (ET)' }, { value: 'UTC', label: 'UTC' },
];

const ALERT_PREFS = [
  { key: 'critical', title: 'Critical alerts', text: 'A site goes offline or a reading is out of safe range.' },
  { key: 'warning', title: 'Warnings', text: 'Readings drifting or sensors reporting late.' },
  { key: 'offline', title: 'Equipment offline', text: 'A PLC stops sending data.' },
  { key: 'weekly', title: 'Weekly site report', text: 'A summary of every site, once a week.' },
] as const;

export function SettingsPage({ companyName, onCompanyName, tenantId, theme, onTheme }: { companyName: string; onCompanyName: (name: string) => void | Promise<void>; tenantId: string; theme: ThemeMode; onTheme: (mode: ThemeMode) => void }) {
  const [tab, setTab] = useState('appearance');
  const [prefs, setPrefs] = usePrefs();
  const [company, setCompany] = useState(companyName);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveError, setSaveError] = useState('');
  const companyError = company.trim().length < 2 ? 'Enter a company name.' : '';

  const saveWorkspace = async () => {
    if (companyError) return;
    setSaveError('');
    try { await onCompanyName(company.trim()); setSaved(true); window.setTimeout(() => setSaved(false), 2000); }
    catch (e) { setSaveError(e instanceof Error ? e.message : 'We could not save your changes.'); }
  };
  const copyId = async () => { try { await navigator.clipboard.writeText(tenantId); setCopied(true); window.setTimeout(() => setCopied(false), 1600); } catch { /* clipboard unavailable */ } };

  return <>
    <PageHeader title="Settings" subtitle="Appearance, notifications and workspace." />
    <section className="panel page-panel">
      <Tabs className="page-tabs" value={tab} onChange={setTab} aria-label="Settings" items={[{ value: 'appearance', label: 'Appearance' }, { value: 'notifications', label: 'Notifications' }, { value: 'workspace', label: 'Workspace' }]} />

      {tab === 'appearance' && <div className="settings-block">
        <div><h2>Theme</h2><p>Choose how Arcade looks on this device.</p></div>
        <div className="theme-options" role="radiogroup" aria-label="Theme">
          <ModalOption name="theme" label="Light" meta="Bright background, dark text." selected={theme === 'light'} onSelect={() => onTheme('light')} />
          <ModalOption name="theme" label="Dark" meta="Dim background, easier at night." selected={theme === 'dark'} onSelect={() => onTheme('dark')} />
        </div>
      </div>}

      {tab === 'notifications' && <div className="settings-block">
        <div><h2>Alert notifications</h2><p>Choose what you want to hear about. Saved on this device.</p></div>
        <ul className="setting-list">
          {ALERT_PREFS.map((p) => <li key={p.key}><span><strong>{p.title}</strong><small>{p.text}</small></span><Toggle aria-label={p.title} checked={prefs[p.key]} onChange={(e) => setPrefs({ [p.key]: e.target.checked })} /></li>)}
        </ul>
        <div><h2>Channels</h2><p>Where notifications are sent.</p></div>
        <ul className="setting-list">
          <li><span><strong>Email</strong><small>To the address on your profile.</small></span><Toggle aria-label="Email" checked={prefs.email} onChange={(e) => setPrefs({ email: e.target.checked })} /></li>
          <li><span><strong>SMS</strong><small>To the phone number on your profile.</small></span><Toggle aria-label="SMS" checked={prefs.sms} onChange={(e) => setPrefs({ sms: e.target.checked })} /></li>
        </ul>
      </div>}

      {tab === 'workspace' && <form className="settings-block settings-form" onSubmit={(e) => { e.preventDefault(); void saveWorkspace(); }} noValidate>
        <div><h2>Workspace</h2><p>Details shared by everyone in this workspace.</p></div>
        <Input label="Company name" value={company} onChange={(e) => { setCompany(e.target.value); setSaveError(''); }} status={companyError || saveError ? 'error' : 'default'} hint={companyError || saveError || undefined} />
        <Input label="Workspace ID" readOnly value={tenantId ? `@${tenantId}` : 'Not available'} hint="Set when the account was created." trailingAddon={tenantId ? <Button htmlType="button" variant="tertiary" icon={copied ? 'check' : 'copy'} iconPosition="only" className="password-toggle" aria-label={copied ? 'Workspace ID copied' : 'Copy workspace ID'} onClick={copyId} /> : undefined} />
        <Select label="Time zone" options={TIMEZONES} value={prefs.timezone} onChange={(v) => setPrefs({ timezone: String(v) })} leadingIcon="globe" />
        <div className="settings-actions"><Button htmlType="submit">Save changes</Button>{saved && <Badge size="sm" color="success" icon="check">Saved</Badge>}</div>
      </form>}
    </section>
  </>;
}
