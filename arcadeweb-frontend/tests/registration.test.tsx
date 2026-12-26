import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sanitizeTenantId, slugifyTenantId, validators } from '../src/lib/registration';
import { SignUpPage } from '../src/pages/SignUpPage';
import { DEMO_CREDENTIALS } from '../src/auth/mockAuthService';
import { renderWithAuth } from './helpers';

describe('registration helpers', () => {
  it('derives a tenant ID from a name', () => {
    expect(slugifyTenantId('Adi Sakhare')).toBe('adi-sakhare');
    expect(slugifyTenantId('  Élan & Co.  ')).toBe('elan-co');
    expect(slugifyTenantId('x'.repeat(50))).toHaveLength(30);
  });
  it('keeps typed tenant IDs in the allowed alphabet', () => {
    expect(sanitizeTenantId('My Plant!!--1')).toBe('myplant-1');
  });
  it('validates tenant ID, phone and email', () => {
    expect(validators.tenantId('ab')).not.toBe('');
    expect(validators.tenantId('-ab-')).not.toBe('');
    expect(validators.tenantId('adi-sakhare')).toBe('');
    expect(validators.phone('+91 98765 43210')).toBe('');
    expect(validators.phone('12345')).not.toBe('');
    expect(validators.email('a@b.co')).toBe('');
    expect(validators.email('nope')).not.toBe('');
  });
});

describe('SignUpPage', () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>, email = 'adi@example.com') => {
    await user.type(screen.getByLabelText(/first name/i), 'Adi');
    await user.type(screen.getByLabelText(/last name/i), 'Sakhare');
    await user.type(screen.getByLabelText(/work email/i), email);
    await user.type(screen.getByLabelText(/phone number/i), '+91 98765 43210');
    await user.type(screen.getByLabelText(/^password/i), 'a-long-password');
  };

  it('shows errors and does not submit an empty form', async () => {
    const user = userEvent.setup();
    const { service } = renderWithAuth(<SignUpPage />);
    const spy = vi.spyOn(service, 'signUp');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByText('Enter your first name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
  });
  it('auto-fills the workspace ID from the names', async () => {
    const user = userEvent.setup();
    renderWithAuth(<SignUpPage />);
    await user.type(screen.getByLabelText(/first name/i), 'Adi');
    await user.type(screen.getByLabelText(/last name/i), 'Sakhare');
    expect(screen.getByLabelText(/workspace id/i)).toHaveValue('adi-sakhare');
  });
  it('registers and signs the new account in', async () => {
    const user = userEvent.setup();
    const { service } = renderWithAuth(<SignUpPage />);
    const spy = vi.spyOn(service, 'signUp');
    await fill(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(spy.mock.calls[0][0]).toMatchObject({ firstName: 'Adi', lastName: 'Sakhare', email: 'adi@example.com', phone: '+919876543210', tenantId: 'adi-sakhare', password: 'a-long-password' });
    expect(await service.getSession()).toMatchObject({ email: 'adi@example.com' });
  });
  it('reports an email that is already registered on the email field', async () => {
    const user = userEvent.setup();
    renderWithAuth(<SignUpPage />);
    await fill(user, DEMO_CREDENTIALS.email);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('An account with this email already exists.')).toBeInTheDocument();
  });
});
