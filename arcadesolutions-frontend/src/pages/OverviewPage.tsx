import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import {
  Alert,
  Avatar,
  Badge,
  BadgeCount,
  Button,
  EmptyState,
  Icon,
  KpiCard,
} from '@ds/index';
import { Brand } from '../components/Brand';
import { NotificationDrawer, type AppNotification } from '../components/NotificationDrawer';
import { Spotlight, type SpotlightItem } from '../components/Spotlight';
import { SetupFlow, type SetupMode } from '../components/SetupFlow';
import { SetupCard } from '../components/SetupCard';
import { PageHeader } from '../components/PageHeader';
import type { Plc } from '../lib/equipment';
import type { Account, Site } from '../lib/registration';
import { mergeCreated, sampleAlerts } from '../lib/sampleData';
import { useTheme } from '../theme';
import { detailRoutes, labelForPath, pathByLabel, paths, sitePath } from '../routes';
import { SitesPage } from './SitesPage';
import { EquipmentPage } from './EquipmentPage';
import { AlertsPage } from './AlertsPage';
import { FilesPage } from './FilesPage';
import { HelpPage } from './HelpPage';
import { SettingsPage } from './SettingsPage';
import { ProfilePage } from './ProfilePage';
import { SubscriptionPage } from './SubscriptionPage';
import { SiteDetailPage } from './SiteDetailPage';
import { PlcDetailPage } from './PlcDetailPage';
import { SensorDetailPage } from './SensorDetailPage';
import { usePageTitle } from '../lib/usePageTitle';
import { configFileName, type ConfigUpload } from '../lib/configFiles';
import { loadUploads, saveUpload } from '../api/configApi';
import type { Workspace } from '../api/useWorkspace';
import { generateSitePassword } from '../lib/siteCredentials';
import type { SiteCredentials } from '../lib/siteCredentials';

const mainNav = [
  { label: 'Overview', icon: 'layout-dashboard' },
  { label: 'Sites', icon: 'factory' },
  { label: 'Equipment', icon: 'cpu' },
  { label: 'Alerts', icon: 'bell' },
  { label: 'Files', icon: 'files' },
];

const bottomNav = [
  { label: 'Help & support', icon: 'circle-help' },
  { label: 'Settings', icon: 'settings-2' },
];

/** Placeholder until the signed-in user's company comes from the API. */
const defaultCompanyName = 'ElecDesign Technology';

/** Used when someone signs in (no registration in this session) until the API provides the signed-in user. */
const sampleAccount: Account = { firstName: 'Adi', lastName: 'Sakhare', email: 'adi@elecdesign.example', phone: '+919876500000', tenantId: 'elecdesign' };

const initialNotifications: AppNotification[] = [
  { id: 'n1', message: 'Outlet pressure is drifting at Pune Works · Pump 02', time: '2 min ago', unread: true, tone: 'warning', icon: 'triangle-alert' },
  { id: 'n2', message: 'Kolhapur Facility has 1 sensor reporting late', time: '14 min ago', unread: true, tone: 'warning', icon: 'radio' },
  { id: 'n3', message: 'Firmware update is available for 3 PLCs', time: '1 hour ago', unread: true, tone: 'info', icon: 'cpu' },
  { id: 'n4', message: 'Nashik Plant is back online after a short outage', time: '3 hours ago', unread: false, tone: 'success', icon: 'circle-check' },
  { id: 'n5', message: 'Your weekly site report is ready to view', time: 'Yesterday', unread: false, tone: 'info', icon: 'chart-no-axes-combined' },
];

function Sidebar({ active, onNavigate, alertCount }: { active: string; onNavigate: (item: string) => void; alertCount: number }) {
  const renderItem = (item: { label: string; icon: string }) => (
    <Button key={item.label} variant="tertiary" icon={item.icon} iconPosition="leading" className={`nav-item ${active === item.label ? 'is-active' : ''}`} aria-current={active === item.label ? 'page' : undefined} onClick={() => onNavigate(item.label)}>
      {item.label}{item.label === 'Alerts' && alertCount > 0 && <BadgeCount count={alertCount} color="neutral" className="nav-count" />}
    </Button>
  );
  return <aside className="sidebar">
    <nav className="side-nav" aria-label="Main navigation">{mainNav.map(renderItem)}</nav>
    <div className="sidebar-bottom">{bottomNav.map(renderItem)}</div>
  </aside>;
}

/** The sites and PLCs added through the setup flow, and how to save new ones. */
export interface EquipmentSetup { sites: Site[]; plcs: Plc[]; onSaveSite: (site: Site) => void; onSavePlc: (plc: Plc) => void }

export interface OverviewPageProps {
  onSignOut: () => void;
  companyName?: string;
  /** Registered account; sample details are used when absent (sign-in demo). */
  account?: Account;
  onAccountChange?: (account: Account) => void | Promise<void>;
  /** Re-checks the user's password before sensitive actions (config files). When absent (sample preview, isolated tests) no check is made. */
  onConfirmPassword?: (password: string) => Promise<void>;
  /** True for a just-registered account: shows the setup card. */
  onboarding?: boolean;
  setup?: EquipmentSetup;
  /**
   * Live data from the backend (`useWorkspace`). When absent the sample data is shown (sign-in preview, demo account, tests).
   * Live data is read-only: the plant comes from the desktop app, so the "Add site / Add PLC" setup and Windows-app credentials are not offered.
   */
  workspace?: Workspace;
  /** Saves the company name from Settings. */
  onCompanySave?: (name: string) => void | Promise<void>;
}

export function OverviewPage({ onSignOut, companyName: initialCompany = defaultCompanyName, account: accountProp, onAccountChange, onConfirmPassword, onboarding, setup, workspace, onCompanySave }: OverviewPageProps) {
  const [flow, setFlow] = useState<{ open: boolean; mode: SetupMode }>({ open: false, mode: 'site' });
  const closeFlow = useCallback(() => setFlow((f) => ({ ...f, open: false })), []);
  const startFlow = useCallback((mode: SetupMode) => setFlow({ open: true, mode }), []);
  const location = useLocation();
  const navigate = useNavigate();
  const active = labelForPath(location.pathname);
  // detail pages set their own title
  usePageTitle(location.pathname.split('/').filter(Boolean).length > 1 ? null : active);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(workspace ? [] : initialNotifications);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, toggleTheme, setTheme] = useTheme();
  const [company, setCompany] = useState(initialCompany);
  const [localAccount, setLocalAccount] = useState(sampleAccount);
  const account = accountProp ?? localAccount;
  const alerts = workspace ? workspace.data.alerts : sampleAlerts;
  const [configUploads, setConfigUploads] = useState<Record<string, ConfigUpload>>({});
  const [filesError, setFilesError] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  /** Sample and preview data can be extended in the setup flow; live data comes from the desktop app and cannot. */
  const canSetUp = !workspace;

  // passwords regenerated from the site details replace the generated or sample ones (memory only)
  const [credentialOverrides, setCredentialOverrides] = useState<Record<string, SiteCredentials>>({});
  const data = useMemo(() => {
    if (workspace) return { sites: workspace.data.sites, plcs: workspace.data.plcs, sensors: workspace.data.sensors };
    const merged = mergeCreated(setup?.sites ?? [], setup?.plcs ?? []);
    return { ...merged, sites: merged.sites.map((s) => (credentialOverrides[s.id] ? { ...s, credentials: credentialOverrides[s.id] } : s)) };
  }, [workspace?.data, setup?.sites, setup?.plcs, credentialOverrides]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Live: the file goes to the server first, so "Replaced" only shows once it is saved. Sample: memory only. */
  const saveConfigUpload = useCallback(async (plcId: string, content: string, uploadedName: string) => {
    if (workspace) {
      const plc = data.plcs.find((p) => p.id === plcId);
      const site = data.sites.find((s) => s.id === plc?.siteId);
      if (!plc || !site) throw new Error('That PLC is no longer in your workspace.');
      await saveUpload(configFileName(site.name, plc.name), content);
    }
    setConfigUploads((u) => ({ ...u, [plcId]: { content, uploadedName, updated: new Date().toISOString() } }));
  }, [!!workspace, data.plcs, data.sites]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live: load the files stored on the server each time the Files page is opened
  const onFilesPage = location.pathname === paths.files;
  const filesLoaded = useRef(false);
  useEffect(() => {
    if (!onFilesPage) { filesLoaded.current = false; return; }
    if (!workspace || workspace.status !== 'ready' || filesLoaded.current) return;
    filesLoaded.current = true;
    loadUploads(data.sites, data.plcs).then((uploads) => { setConfigUploads(uploads); setFilesError(''); }, (e: unknown) => setFilesError(e instanceof Error ? e.message : 'We could not load your files.'));
  }, [onFilesPage, workspace?.status, data.sites, data.plcs]); // eslint-disable-line react-hooks/exhaustive-deps
  const fullName = `${account.firstName} ${account.lastName}`.trim();
  const initials = `${account.firstName[0] ?? ''}${account.lastName[0] ?? ''}`.toUpperCase() || 'U';
  const offlineSites = data.sites.filter((s) => s.status === 'offline').length + (workspace?.error ? 1 : 0);
  const plcsOnline = data.plcs.filter((p) => p.status === 'online').length;
  const sensorsReporting = data.sensors.filter((s) => s.status === 'online').length;
  const reportingSites = data.sites.filter((s) => s.status === 'online' || s.status === 'delayed').length;
  const waitingSites = data.sites.filter((s) => s.status === 'pending').length;
  const totalPlcs = data.sites.reduce((n, s) => n + s.plcs, 0);
  const totalSensors = data.sites.reduce((n, s) => n + s.sensors, 0);
  const needReview = alerts.filter((a) => a.severity !== 'info').length;
  const hasUnread = notifications.some((n) => n.unread);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const closeSpotlight = useCallback(() => setSpotlightOpen(false), []);
  const go = useCallback((page: string) => { navigate(pathByLabel[page] ?? paths.overview); setMenuOpen(false); }, [navigate]);
  const spotlightItems = useMemo<SpotlightItem[]>(() => [
    ...[...mainNav, ...bottomNav, { label: 'Profile', icon: 'user-round' }, { label: 'Subscription', icon: 'credit-card' }].map((item) => ({ id: `page-${item.label}`, group: 'Pages', label: item.label, icon: item.icon, onSelect: () => go(item.label) })),
    ...data.sites.map((site) => ({ id: `site-${site.name}`, group: 'Sites', label: site.name, hint: site.city, icon: 'factory', onSelect: () => navigate(sitePath(site.id)) })),
  ], [data.sites, go, navigate]);

  // Cmd/Ctrl + K toggles the spotlight from anywhere on the page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSpotlightOpen((o) => !o); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // The account menu closes on an outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  const saveAccount = (next: Account) => (onAccountChange ?? setLocalAccount)(next);
  const saveCompany = useCallback(async (name: string) => { await onCompanySave?.(name); setCompany(name); }, [onCompanySave]);
  const companyLabel = company || (account.tenantId ? `@${account.tenantId}` : '');
  const flowSites: Site[] = data.sites.map((s) => ({ name: s.name, location: s.city, phone: s.phone, credentials: s.credentials }));

  const overview = <>
        <PageHeader title={`Good morning, ${account.firstName || 'there'}`} subtitle="Here’s what’s happening across your sites today." />
        {onboarding && setup && <SetupCard sites={setup.sites} plcs={setup.plcs} onStart={startFlow} />}
        <section className="metric-grid" aria-label="Site summary">
          <Link className="metric-link" to={paths.sites}><KpiCard className="metric-card metric-card--sites" label="Sites online" value={`${reportingSites} / ${data.sites.length}`} icon="factory" decoration="accent" trend={waitingSites ? { direction: 'flat', delta: String(waitingSites), note: 'waiting for data' } : { direction: 'up', delta: `${reportingSites}/${data.sites.length}`, note: 'All sites healthy' }} /></Link>
          <Link className="metric-link" to={paths.equipment}><KpiCard className="metric-card metric-card--equipment" label="PLCs connected" value={String(totalPlcs)} icon="cpu" decoration="accent" trend={{ direction: 'flat', delta: String(plcsOnline), note: 'online now' }} /></Link>
          <Link className="metric-link" to={paths.sites}><KpiCard className="metric-card metric-card--sensors" label="Sensors monitored" value={String(totalSensors)} icon="radio" decoration="accent" trend={{ direction: 'flat', delta: String(sensorsReporting), note: 'reporting now' }} /></Link>
          <Link className="metric-link" to={paths.alerts}><KpiCard className="metric-card metric-card--alert" label="Alerts" value={String(alerts.length)} icon="triangle-alert" decoration="accent" trend={{ direction: 'flat', delta: String(needReview), note: 'need attention' }} /></Link>
        </section>
        <section className="panel site-panel"><div className="panel-heading"><div><h2>Site status</h2><p>Health across your locations</p></div><Button variant="tertiary" className="text-action" onClick={() => go('Sites')}>All sites <Icon name="arrow-right" size={18} /></Button></div><div className="site-list">{workspace && !data.sites.length && <EmptyState size="card" scenario="no-results" title="No sites yet" description="Your sites appear here once the ArcadeOT desktop app signs in with this account and sends its plant." />}{data.sites.map((site) => <button className="site-row" key={site.id} onClick={() => navigate(sitePath(site.id))}><span className={`site-health site-health--${site.color}`}><Icon name={site.color === 'amber' ? 'triangle-alert' : 'factory'} size={18} /></span><span className="site-copy"><strong>{site.name}</strong><small>{site.city}</small></span><span className={`site-update ${site.status === 'online' ? '' : 'is-warning'}`}>{site.last}</span><span className="site-meta"><strong>{site.plcs} {site.plcs === 1 ? 'PLC' : 'PLCs'}</strong><small>{site.sensors} {site.sensors === 1 ? 'sensor' : 'sensors'}</small></span><span className="site-row-end"><span className={`site-dot site-dot--${site.color}`} /><Icon name="chevron-right" size={18} /></span></button>)}</div><div className="site-panel-footer"><span><i className="dot-green" /> {data.sites.filter((s) => s.status === 'online').length} healthy <i className="dot-amber" /> {data.sites.filter((s) => s.status !== 'online').length} attention</span><Button variant="tertiary" className="text-action" onClick={() => go('Sites')}>Open site overview <Icon name="arrow-right" size={18} /></Button></div></section>
  </>;

  return <div className="app-shell">
    <header className="topbar">
      <div className="topbar-brand"><Brand />{companyLabel && <><span className="topbar-divider" aria-hidden /><span className="topbar-company">{companyLabel}</span></>}<Badge size="sm" color={offlineSites ? 'error' : 'success'} dot>{offlineSites ? 'Offline' : 'Live'}</Badge></div>
      <div className="topbar-actions">
        <Button variant="tertiary" icon="search" iconPosition="only" className="icon-button" aria-label="Search (Ctrl K)" onClick={() => setSpotlightOpen(true)} />
        <Button variant="tertiary" icon={theme === 'dark' ? 'sun' : 'moon'} iconPosition="only" className="icon-button" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} />
        <Button variant="tertiary" icon="bell" iconPosition="only" className="icon-button notification-button" aria-label={hasUnread ? 'Notifications, unread' : 'Notifications'} onClick={() => { setDrawerOpen(true); setMenuOpen(false); }}>{hasUnread && <i />}</Button>
        <div className="popover-wrap" ref={menuRef}>
          <button type="button" className="account-button" aria-label="Account menu" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <Avatar type="initials" initials={initials} size="md" className="profile-avatar" />
          </button>
          {menuOpen && <div className="menu-popover account-popover" role="menu">
            <div className="account-popover__head"><Avatar type="initials" initials={initials} size="lg" /><span><strong>{fullName || 'Your account'}</strong><small>{account.email}</small></span></div>
            <button type="button" role="menuitem" onClick={() => go('Profile')}><span><strong>Profile</strong></span><Icon name="user-round" size={18} /></button>
            <button type="button" role="menuitem" onClick={() => go('Subscription')}><span><strong>Subscription</strong></span><Icon name="credit-card" size={18} /></button>
            <button type="button" role="menuitem" onClick={() => go('Settings')}><span><strong>Settings</strong></span><Icon name="settings-2" size={18} /></button>
            <button type="button" role="menuitem" onClick={() => go('Help & support')}><span><strong>Help & support</strong></span><Icon name="circle-help" size={18} /></button>
            <hr />
            <button type="button" role="menuitem" onClick={onSignOut}><span><strong>Sign out</strong></span><Icon name="log-out" size={18} /></button>
          </div>}
        </div>
      </div>
    </header>
    <Sidebar active={active} onNavigate={go} alertCount={alerts.length} />
    <main className="main-area">
      <div className="page-content" key={location.pathname}>
        {workspace?.error && <Alert placement="inline" type="warning" title="We can’t refresh your data right now" message={`${workspace.error} Showing the last data we received.`} />}
        {workspace?.status === 'loading' ? <div className="route-splash" role="status" aria-live="polite">Loading your sites…</div> : <Routes>
          <Route index element={<Navigate to={paths.overview} replace />} />
          <Route path={paths.overview} element={overview} />
          <Route path={paths.sites} element={<SitesPage sites={data.sites} onAddSite={canSetUp ? () => startFlow('site') : undefined} />} />
          <Route path={detailRoutes.site} element={<SiteDetailPage sites={data.sites} plcs={data.plcs} alerts={alerts} onAddPlc={canSetUp ? () => startFlow('plc') : undefined} onRegeneratePassword={canSetUp ? (site) => setCredentialOverrides((o) => ({ ...o, [site.id]: { siteId: site.credentials?.siteId ?? '', password: generateSitePassword() } })) : undefined} confirmPassword={onConfirmPassword} />} />
          <Route path={detailRoutes.plc} element={<PlcDetailPage sites={data.sites} plcs={data.plcs} sensors={data.sensors} alerts={alerts} />} />
          <Route path={detailRoutes.sensor} element={<SensorDetailPage sites={data.sites} plcs={data.plcs} sensors={data.sensors} loadHistory={workspace?.loadHistory} />} />
          <Route path={paths.equipment} element={<EquipmentPage sites={data.sites} plcs={data.plcs} onAddPlc={canSetUp ? () => startFlow('plc') : undefined} />} />
          <Route path={paths.alerts} element={<AlertsPage alerts={alerts} />} />
          <Route path={paths.files} element={<FilesPage sites={data.sites} plcs={data.plcs} sensors={data.sensors} uploads={configUploads} onUpload={saveConfigUpload} confirmPassword={onConfirmPassword} error={filesError} />} />
          <Route path={paths.reportsLegacy} element={<Navigate to={paths.files} replace />} />
          <Route path={paths.help} element={<HelpPage />} />
          <Route path={paths.settings} element={<SettingsPage companyName={company} onCompanyName={saveCompany} tenantId={account.tenantId} theme={theme} onTheme={setTheme} />} />
          <Route path={paths.profile} element={<ProfilePage account={account} role="Admin" onSave={saveAccount} />} />
          <Route path={paths.subscription} element={<SubscriptionPage account={account} company={company} />} />
          <Route path="*" element={<Navigate to={paths.overview} replace />} />
        </Routes>}
      </div>
    </main>
    {setup && <SetupFlow open={flow.open} mode={flow.mode} onClose={closeFlow} sites={flowSites} companyName={company} onSaveSite={setup.onSaveSite} onSavePlc={setup.onSavePlc} />}
    <Spotlight open={spotlightOpen} onClose={closeSpotlight} items={spotlightItems} />
    <NotificationDrawer open={drawerOpen} onClose={closeDrawer} notifications={notifications} onRead={(id) => setNotifications((list) => list.map((n) => (n.id === id ? { ...n, unread: false } : n)))} onMarkAllRead={() => setNotifications((list) => list.map((n) => ({ ...n, unread: false })))} onViewAll={() => go('Alerts')} />
  </div>;
}
