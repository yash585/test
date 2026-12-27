import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../src/auth/AuthContext';
import { createMockAuthService } from '../src/auth/mockAuthService';
import type { AuthService } from '../src/auth/types';

/** In-memory Storage so each test gets a fresh mock auth database. */
export class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(key: string) { return this.map.get(key) ?? null; }
  key(index: number) { return [...this.map.keys()][index] ?? null; }
  removeItem(key: string) { this.map.delete(key); }
  setItem(key: string, value: string) { this.map.set(key, String(value)); }
}

export const testAuthService = () => createMockAuthService({ persistent: new MemoryStorage(), session: new MemoryStorage(), latencyMs: 0 });

export function renderWithRouter(ui: ReactElement, { route = '/' }: { route?: string } = {}) {
  return render(<MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>);
}

export function renderWithAuth(ui: ReactElement, { service = testAuthService(), route = '/' }: { service?: AuthService; route?: string } = {}) {
  return { service, ...render(<MemoryRouter initialEntries={[route]}><AuthProvider service={service}>{ui}</AuthProvider></MemoryRouter>) };
}
