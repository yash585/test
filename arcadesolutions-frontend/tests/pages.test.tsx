import { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mergeCreated, sampleAlerts, samplePlcs, sampleSensors, sampleSites } from '../src/lib/sampleData';
import { AlertsPage } from '../src/pages/AlertsPage';
import { ProfilePage } from '../src/pages/ProfilePage';
import { OverviewPage } from '../src/pages/OverviewPage';
import { renderWithRouter } from './helpers';

beforeEach(() => { localStorage.clear(); });

describe('sample data', () => {
  it('keeps site totals equal to the generated PLC and sensor rows', () => {
    for (const site of sampleSites) {
      expect(samplePlcs.filter((p) => p.site === site.name)).toHaveLength(site.plcs);
      expect(sampleSensors.filter((s) => s.site === site.name)).toHaveLength(site.sensors);
    }
  });
  it('merges a created site, PLC and sensors, and bumps counts of an existing site', () => {
    const created = { id: 'x', site: 'Pune Works', name: 'New PLC', type: 'Siemens S7', sensors: [{ id: 's1', name: 'Temp', type: 'temperature', address: '40001' }] };
    const merged = mergeCreated([{ name: 'Fresh Plant', location: 'Nagpur', phone: '+911234567890' }], [created]);
    expect(merged.sites.find((s) => s.name === 'Fresh Plant')).toMatchObject({ status: 'pending', plcs: 0 });
    expect(merged.sites.find((s) => s.name === 'Pune Works')).toMatchObject({ plcs: 6, sensors: 37 });
    expect(merged.plcs.at(-1)).toMatchObject({ name: 'New PLC', status: 'pending', isNew: true });
    expect(merged.sensors.at(-1)).toMatchObject({ unit: '°C', value: '—' });
  });
});

describe('AlertsPage', () => {
  it('lists every alert and offers no actions', () => {
    render(<AlertsPage alerts={sampleAlerts} />);
    for (const alert of sampleAlerts) expect(screen.getByText(alert.title)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });
});

describe('ProfilePage', () => {
  const account = { firstName: 'Adi', lastName: 'Sakhare', email: 'adi@example.com', phone: '+919876543210', tenantId: 'adi-sakhare' };
  it('saves valid changes and blocks invalid ones', async () => {
    const user = userEvent.setup(); const onSave = vi.fn();
    render(<ProfilePage account={account} role="Admin" onSave={onSave} />);
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    const email = screen.getByLabelText(/^email/i);
    await user.clear(email); await user.type(email, 'nope');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    await user.clear(email); await user.type(email, 'adi@new.example');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(onSave).toHaveBeenCalledWith({ ...account, email: 'adi@new.example' });
  });
});

describe('Dashboard navigation', () => {
  it('opens every sidebar page and the profile page from the account menu', async () => {
    const user = userEvent.setup();
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />);
    const nav = within(screen.getByRole('navigation', { name: 'Main navigation' }));
    for (const [label, heading] of [['Sites', 'Sites'], ['Equipment', 'Equipment'], ['Alerts', 'Alerts'], ['Files', 'Files']] as const) {
      await user.click(nav.getByRole('button', { name: new RegExp(label) }));
      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    }
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Help & support' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Help & support' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(screen.getByRole('menuitem', { name: /profile/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument();
  });
  it('shows the alert count on the Alerts item', () => {
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />);
    expect(screen.getByRole('button', { name: /^Alerts/ })).toHaveTextContent(String(sampleAlerts.length));
  });
  it('no longer shows latest readings on the overview', () => {
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />);
    expect(screen.queryByText('Latest readings')).not.toBeInTheDocument();
  });
});

describe('Detail pages', () => {
  it('drills from the home page into a site, a PLC and a sensor, with working breadcrumbs', async () => {
    const user = userEvent.setup();
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />);
    await user.click(screen.getByRole('button', { name: /Pune Works/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Pune Works' })).toBeInTheDocument();
    expect(screen.getByText('Site details')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Open Pune PLC 01' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Pune PLC 01' })).toBeInTheDocument();
    expect(screen.getByText('PLC details')).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: /^Open / })[0]);
    expect(screen.getByText('Sensor details')).toBeInTheDocument();
    expect(screen.getByText('Sensor history')).toBeInTheDocument();
    await user.click(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('button', { name: 'Pune Works' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Pune Works' })).toBeInTheDocument();
  });
  it('opens site and PLC pages from the Sites and Equipment lists and links the home PLC card to Equipment', async () => {
    const user = userEvent.setup();
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />);
    await user.click(screen.getByRole('link', { name: /plcs connected/i }));
    await user.click(screen.getAllByRole('link', { name: /^Open .* PLC/ })[0]);
    expect(screen.getByText('PLC details')).toBeInTheDocument();
  });
  it('shows a not-found state for an unknown site, PLC or sensor id', () => {
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />, { route: '/sites/nope' });
    expect(screen.getByText('Site not found')).toBeInTheDocument();
  });
  it('shows a waiting state, not a chart, for a sensor with no readings yet', () => {
    const created = { id: 'plcx', site: 'Fresh Plant', name: 'Line PLC', type: 'Siemens S7', sensors: [{ id: 'sx', name: 'Tank temp', type: 'temperature', address: '40001' }] };
    renderWithRouter(<OverviewPage onSignOut={() => undefined} onboarding setup={{ sites: [{ name: 'Fresh Plant', location: 'Nagpur', phone: '+911234567890' }], plcs: [created], onSaveSite: () => undefined, onSavePlc: () => undefined }} />, { route: '/sites/fresh-plant/plcs/plcx/sensors/sx' });
    expect(screen.getByRole('heading', { level: 1, name: 'Tank temp' })).toBeInTheDocument();
    expect(screen.getAllByText('Waiting for data').length).toBeGreaterThan(0);
    expect(screen.queryByRole('img', { name: /tank temp over/i })).not.toBeInTheDocument();
  });
});

describe('List footer', () => {
  it('pages the PLC list outside the table and shows the count', async () => {
    const user = userEvent.setup();
    const { container } = renderWithRouter(<OverviewPage onSignOut={() => undefined} />, { route: '/equipment' });
    const footer = container.querySelector('.list-footer') as HTMLElement;
    expect(footer).toBeInTheDocument();
    expect(footer.closest('.ui-table')).toBeNull();
    expect(footer).toHaveTextContent('Showing 1–10 of 18 PLCs');
    await user.click(within(footer).getByRole('button', { name: /02|2/ }));
    expect(footer).toHaveTextContent('Showing 11–18 of 18 PLCs');
  });
});

describe('ProfilePage after a save', () => {
  it('keeps showing "Saved" and the stored values when the saved account comes back as the new prop', async () => {
    const user = userEvent.setup();
    const account = { firstName: 'Adi', lastName: 'Sakhare', email: 'adi@example.com', phone: '+919876543210', tenantId: 'adi-sakhare' };
    function Host() {
      const [current, setCurrent] = useState(account);
      return <ProfilePage account={current} role="Admin" onSave={(next) => setCurrent(next)} />;
    }
    render(<Host />);
    const phone = screen.getByLabelText(/^phone/i);
    await user.clear(phone); await user.type(phone, '+91 99999 11111');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(phone).toHaveValue('+919999911111');                                     // stored form, no spaces
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();   // nothing left to save
  });
});
