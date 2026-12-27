import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OverviewPage } from '../src/pages/OverviewPage';
import { generateSiteCredentials } from '../src/lib/siteCredentials';
import { sampleSites } from '../src/lib/sampleData';
import { AuthError } from '../src/auth/types';
import { renderWithRouter } from './helpers';

describe('site credentials', () => {
  it('builds the Site ID from company and site names plus a scrambled lowercase suffix, unique among the ones taken', () => {
    const a = generateSiteCredentials('ElecDesign Technology', 'Nashik Plant');
    expect(a.siteId).toMatch(/^elecdesign-nashik-plant-[abcdefghjkmnpqrstuvwxyz2-9]{4}$/);
    expect(a.siteId).not.toContain('@');
    expect(a.password).toMatch(/^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){2}$/);
    expect(a.password).not.toMatch(/[01OIl]/);
    expect(generateSiteCredentials('Acme', 'Plant #2 — North!').siteId).toMatch(/^acme-plant-2-north-[a-z2-9]{4}$/);
    const ids = new Set(Array.from({ length: 50 }, () => generateSiteCredentials('ElecDesign Technology', 'Nashik Plant', [a.siteId]).siteId));
    expect(ids.has(a.siteId)).toBe(false);
  });
  it('gives every sample site its own credentials', () => {
    expect(new Set(sampleSites.map((s) => s.credentials.siteId)).size).toBe(sampleSites.length);
  });
});

describe('site details credentials', () => {
  const nashik = sampleSites[0];
  const confirm = vi.fn(async (pw: string) => { if (pw !== 'secret-pw') throw new AuthError('invalid-credentials', 'The password is incorrect.'); });

  it('hides the credentials on the page', () => {
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />, { route: '/sites/nashik-plant' });
    expect(screen.getByText('Windows app sign-in')).toBeInTheDocument();
    expect(screen.queryByText(nashik.credentials.siteId)).not.toBeInTheDocument();
    expect(screen.queryByText(nashik.credentials.password)).not.toBeInTheDocument();
  });
  it('asks the admin for their password, then shows the credentials in a popup', async () => {
    const user = userEvent.setup();
    renderWithRouter(<OverviewPage onSignOut={() => undefined} onConfirmPassword={confirm} />, { route: '/sites/nashik-plant' });
    await user.click(screen.getByRole('button', { name: /view credentials/i }));
    let dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/password/i), 'wrong');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(await within(dialog).findByText('The password is incorrect.')).toBeInTheDocument();
    expect(screen.queryByText(nashik.credentials.siteId)).not.toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText(/password/i));
    await user.type(within(dialog).getByLabelText(/password/i), 'secret-pw');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText(nashik.credentials.siteId)).toBeInTheDocument();
    expect(screen.getByText(nashik.credentials.password)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /copy site id/i })).toBeInTheDocument();
    dialog = screen.getAllByRole('dialog').at(-1) as HTMLElement;
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByText(nashik.credentials.password)).not.toBeInTheDocument());
  });
});

describe('regenerate password', () => {
  it('replaces only the password after a confirmation, keeping the Site ID', async () => {
    const user = userEvent.setup();
    const nashik = sampleSites[0];
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />, { route: '/sites/nashik-plant' });
    await user.click(screen.getByRole('button', { name: /view credentials/i }));
    expect(await screen.findByText(nashik.credentials.password)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /regenerate password/i }));
    expect(await screen.findByText('Regenerate password?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText(nashik.credentials.password)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /regenerate password/i }));
    await user.click(await screen.findByRole('button', { name: 'Regenerate' }));
    expect(await screen.findByText(nashik.credentials.siteId)).toBeInTheDocument();
    expect(screen.queryByText(nashik.credentials.password)).not.toBeInTheDocument();
  });
});

describe('site ID rules', () => {
  it('accepts company-site-suffix IDs in lowercase, never an email', async () => {
    const { isSiteId } = await import('../src/lib/siteCredentials');
    expect(isSiteId('elecdesign-nashik-plant-k7m4')).toBe(true);
    expect(isSiteId(' ElecDesign-Nashik-Plant-K7M4 ')).toBe(true);
    expect(isSiteId('admin@company.com')).toBe(false);
    expect(isSiteId('nashik')).toBe(false);
  });
});
