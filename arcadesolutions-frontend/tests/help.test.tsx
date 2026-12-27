import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpPage } from '../src/pages/HelpPage';
import { renderWithRouter } from './helpers';

describe('HelpPage', () => {
  it('shows FAQ cards where only one answer is open at a time', async () => {
    const user = userEvent.setup();
    renderWithRouter(<HelpPage />);
    const first = screen.getByRole('button', { name: /how are sites, plcs and sensors related/i });
    const second = screen.getByRole('button', { name: /what is a memory address/i });
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await user.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await user.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'false');
  });
});
