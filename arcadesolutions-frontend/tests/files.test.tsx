import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OverviewPage } from '../src/pages/OverviewPage';
import { checkToml, configFileName, generateConfig } from '../src/lib/configFiles';
import { samplePlcs, sampleSensors, sampleSites } from '../src/lib/sampleData';
import { renderWithRouter } from './helpers';
import { AuthError } from '../src/auth/types';

describe('config file naming and content', () => {
  it('names files <site>__<plc>.config.toml', () => {
    expect(configFileName('Nashik Plant', 'Nashik PLC 01')).toBe('nashik-plant__nashik-plc-01.config.toml');
    expect(configFileName('  Pune & Works!  ', 'PLC #2')).toBe('pune-works__plc-2.config.toml');
  });
  it('generates TOML listing the PLC and each sensor', () => {
    const plc = samplePlcs[0]; const sensors = sampleSensors.filter((s) => s.plcId === plc.id);
    const text = generateConfig(sampleSites[0], plc, sensors);
    expect(text).toContain('[plc]');
    expect(text.match(/\[\[sensors\]\]/g)).toHaveLength(sensors.length);
    expect(checkToml('x.toml', text)).toBe('');
  });
  it('rejects wrong extension, empty and malformed files', () => {
    expect(checkToml('a.txt', 'a = 1')).toMatch(/toml/i);
    expect(checkToml('a.toml', '  ')).toMatch(/empty/i);
    expect(checkToml('a.toml', 'name = "x"\nthis is not toml')).toMatch(/line 2/i);
  });
});

describe('Files page', () => {
  const open = () => renderWithRouter(<OverviewPage onSignOut={() => undefined} />, { route: '/files' });

  it('groups files under collapsible site cards as rows, not a table', async () => {
    const user = userEvent.setup();
    open();
    expect(screen.getByRole('heading', { level: 1, name: 'Files' })).toBeInTheDocument();
    const nashik = screen.getByRole('button', { name: /nashik plant/i });
    const pune = screen.getByRole('button', { name: /pune works/i });
    expect(nashik).toHaveAttribute('aria-expanded', 'true');
    expect(pune).toHaveAttribute('aria-expanded', 'false');
    await user.click(pune);
    expect(pune).toHaveAttribute('aria-expanded', 'true');
    expect(nashik).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader')).not.toBeInTheDocument();
    expect(screen.getAllByText('Nashik PLC 01').length).toBeGreaterThan(0);
    expect(screen.queryByText('nashik-plant__nashik-plc-01.config.toml', { selector: 'li *' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nashik PLC 01' })).not.toBeInTheDocument();
  });
  it('searching shows only matching sites, opened', async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText('Search files'), 'kolhapur');
    expect(screen.queryByRole('button', { name: /nashik plant/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /kolhapur facility/i })).toHaveAttribute('aria-expanded', 'true');
  });
  it('opens the preview when the PLC row is clicked', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('button', { name: 'Nashik PLC 02' }));
    expect(await screen.findByLabelText('File contents')).toBeInTheDocument();
  });
  it('previews a file as colour-formatted TOML', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('button', { name: /preview nashik-plant__nashik-plc-01/i }));
    const view = await screen.findByLabelText('File contents');
    expect([...view.querySelectorAll('.tok-table')].map((e) => e.textContent)).toEqual(expect.arrayContaining(['site', 'plc', 'sensors']));
    expect(view.querySelector('.tok-string')).toBeInTheDocument();
    expect(view.querySelector('.tok-comment')).toBeInTheDocument();
  });
  it('replaces a PLC\'s file with an uploaded one, keeping the convention name', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('button', { name: /replace nashik-plant__nashik-plc-01/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Replace config file')).toBeInTheDocument();
    const file = new File(['[plc]\nname = "Backup"\n\n[[sensors]]\nname = "T1"\n'], 'my-backup.toml', { type: 'application/toml' });
    fireEvent.change(dialog.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [file] } });
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Replace file' })).toBeEnabled());
    await user.click(within(dialog).getByRole('button', { name: 'Replace file' }));
    const row = (await screen.findByText(/^Replaced /)).closest('li') as HTMLElement;
    expect(within(row).getByText('Nashik PLC 01')).toBeInTheDocument();
  });
  it('rejects a non-toml replacement with a message', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('button', { name: /replace nashik-plant__nashik-plc-01/i }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(dialog.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [new File(['hello'], 'notes.txt')] } });
    expect(await within(dialog).findByText('Choose a .toml file.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Replace file' })).toBeDisabled();
  });
  it('shows a tooltip on the action icons', async () => {
    const user = userEvent.setup();
    open();
    await user.hover(screen.getByRole('button', { name: /download nashik-plant__nashik-plc-01/i }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Download');
  });
  it('redirects the old /reports URL to /files', () => {
    renderWithRouter(<OverviewPage onSignOut={() => undefined} />, { route: '/reports' });
    expect(screen.getByRole('heading', { level: 1, name: 'Files' })).toBeInTheDocument();
  });
});

describe('Files page password confirmation', () => {
  const confirm = vi.fn(async (password: string) => { if (password !== 'secret-pw') throw new AuthError('invalid-credentials', 'The password is incorrect.'); });
  const openGuarded = () => renderWithRouter(<OverviewPage onSignOut={() => undefined} onConfirmPassword={confirm} />, { route: '/files' });
  const type = async (user: ReturnType<typeof userEvent.setup>, password: string) => {
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/password/i), password);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    return dialog;
  };

  it('asks for the password before viewing, and stays closed on a wrong one', async () => {
    const user = userEvent.setup();
    openGuarded();
    await user.click(screen.getByRole('button', { name: 'Nashik PLC 01' }));
    expect(screen.queryByLabelText('File contents')).not.toBeInTheDocument();
    const dialog = await type(user, 'wrong');
    expect(await within(dialog).findByText('The password is incorrect.')).toBeInTheDocument();
    expect(screen.queryByLabelText('File contents')).not.toBeInTheDocument();
  });
  it('opens the preview after the right password', async () => {
    const user = userEvent.setup();
    openGuarded();
    await user.click(screen.getByRole('button', { name: /preview nashik-plant__nashik-plc-01/i }));
    await type(user, 'secret-pw');
    expect(await screen.findByLabelText('File contents')).toBeInTheDocument();
  });
  it('asks for the password before downloading and before replacing', async () => {
    const user = userEvent.setup();
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    openGuarded();
    await user.click(screen.getByRole('button', { name: /download nashik-plant__nashik-plc-01/i }));
    await type(user, 'secret-pw');
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: /replace nashik-plant__nashik-plc-01/i }));
    await type(user, 'secret-pw');
    expect(await screen.findByText('Replace config file')).toBeInTheDocument();
  });
  it('cancel closes the prompt without running the action', async () => {
    const user = userEvent.setup();
    openGuarded();
    await user.click(screen.getByRole('button', { name: 'Nashik PLC 01' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('File contents')).not.toBeInTheDocument();
  });
});
