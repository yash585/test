import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SetupFlow, type SetupMode } from '../src/components/SetupFlow';
import type { Site } from '../src/lib/registration';
import { equipmentValidators as v, sensorType } from '../src/lib/equipment';

describe('equipment helpers', () => {
  it('maps sensor type to its unit', () => {
    expect(sensorType('temperature')?.unit).toBe('°C');
    expect(sensorType('pressure')?.unit).toBe('bar');
  });
  it('validates memory addresses', () => {
    for (const ok of ['40001', 'D100', 'MW10', ' 400 ']) expect(v.address(ok)).toBe('');
    for (const bad of ['', 'abc', '4000.1', '1234567']) expect(v.address(bad)).not.toBe('');
  });
});

describe('SetupFlow', () => {
  const NASHIK: Site = { name: 'Nashik Plant', location: 'Nashik, Maharashtra', phone: '+919876543211' };
  const setup = (mode: SetupMode = 'plc', sites: Site[] = [NASHIK]) => {
    const onSavePlc = vi.fn(); const onSaveSite = vi.fn(); const onClose = vi.fn();
    render(<SetupFlow open mode={mode} onClose={onClose} sites={sites} onSaveSite={onSaveSite} onSavePlc={onSavePlc} />);
    return { onSavePlc, onSaveSite, onClose, user: userEvent.setup() };
  };
  const pick = async (user: ReturnType<typeof userEvent.setup>, label: string, option: RegExp) => {
    await user.click(screen.getByRole('button', { name: new RegExp(label) }));
    await user.click(await screen.findByRole('menuitem', { name: option }));
  };
  const fillPlc = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByLabelText(/plc name/i), 'Boiler PLC');
    await pick(user, 'PLC type', /siemens s7/i);
    await user.click(screen.getByRole('button', { name: /continue/i }));
  };
  const fillSensor = async (user: ReturnType<typeof userEvent.setup>, name: string, type: RegExp, address: string) => {
    await user.type(screen.getByLabelText(/sensor name/i), name);
    await pick(user, 'Sensor type', type);
    await user.type(screen.getByLabelText(/memory address/i), address);
  };

  it('starts at the PLC step when a site already exists and blocks an incomplete PLC', async () => {
    const { user } = setup('plc');
    expect(screen.getByText(/Step 1 of 2/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByText('Enter a PLC name.')).toBeInTheDocument();
    expect(screen.getByText('Choose a PLC type.')).toBeInTheDocument();
  });

  it('runs site -> PLC -> sensors, saving the site first and keeping it selected', async () => {
    const { user, onSaveSite, onSavePlc, onClose } = setup('site', []);
    expect(screen.getByText(/Step 1 of 4/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByText('Enter a site name.')).toBeInTheDocument();
    expect(onSaveSite).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/site name/i), 'Nashik Plant');
    await user.type(screen.getByLabelText(/location/i), 'Nashik, Maharashtra');
    await user.type(screen.getByLabelText(/plant phone number/i), '+91 98765 43211');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(onSaveSite).toHaveBeenCalledWith({ ...NASHIK, credentials: expect.objectContaining({ siteId: expect.stringMatching(/^company-nashik-plant-[a-z2-9]{4}$/), password: expect.stringMatching(/^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){2}$/) }) });
    expect(screen.getByText(/Step 2 of 4/)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/plc name/i), 'Boiler PLC');
    await pick(user, 'PLC type', /siemens s7/i);
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await fillSensor(user, 'Boiler temperature', /temperature/i, '40001');
    await user.click(screen.getByRole('button', { name: /^finish$/i }));
    expect(onSavePlc.mock.calls[0][0]).toMatchObject({ site: 'Nashik Plant', name: 'Boiler PLC' });
    // a new site ends on its credentials, the same ones that were saved with the site
    const credentials = onSaveSite.mock.calls[0][0].credentials;
    expect(screen.getByText(/Step 4 of 4/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /your site credentials/i })).toBeInTheDocument();
    expect(screen.getByText(credentials.siteId)).toBeInTheDocument();
    expect(screen.getByText(credentials.password)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /^done$/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('rejects a duplicate site name', async () => {
    const { user, onSaveSite } = setup('site', [NASHIK]);
    await user.type(screen.getByLabelText(/site name/i), 'nashik plant');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByText('You already have a site with this name.')).toBeInTheDocument();
    expect(onSaveSite).not.toHaveBeenCalled();
  });

  it('adds several sensors then saves the PLC with all of them', async () => {
    const { user, onSavePlc, onClose } = setup();
    await fillPlc(user);
    expect(screen.getByText(/Step 2 of 2/)).toBeInTheDocument();
    await fillSensor(user, 'Boiler temperature', /temperature/i, '40001');
    await user.click(screen.getByRole('button', { name: /add another sensor/i }));
    expect(screen.getByText('Added (1)')).toBeInTheDocument();
    await fillSensor(user, 'Outlet pressure', /pressure/i, '40002');
    await user.click(screen.getByRole('button', { name: /^finish$/i }));

    expect(onSavePlc).toHaveBeenCalledTimes(1);
    const saved = onSavePlc.mock.calls[0][0];
    expect(saved).toMatchObject({ site: 'Nashik Plant', name: 'Boiler PLC', type: 'Siemens S7' });
    expect(saved.sensors.map((s: { name: string; address: string }) => [s.name, s.address])).toEqual([['Boiler temperature', '40001'], ['Outlet pressure', '40002']]);
    expect(onClose).toHaveBeenCalled();
  });

  it('requires at least one valid sensor before finishing', async () => {
    const { user, onSavePlc } = setup();
    await fillPlc(user);
    await user.click(screen.getByRole('button', { name: /^finish$/i }));
    expect(onSavePlc).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a sensor name.')).toBeInTheDocument();
  });

  it('returns to the PLC step for another PLC and keeps the site', async () => {
    const { user, onSavePlc } = setup();
    await fillPlc(user);
    await fillSensor(user, 'Boiler temperature', /temperature/i, '40001');
    await user.click(screen.getByRole('button', { name: /save and add another plc/i }));
    expect(onSavePlc).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Step 1 of 2/)).toBeInTheDocument();
    expect(screen.getByLabelText(/plc name/i)).toHaveValue('');
  });
});
