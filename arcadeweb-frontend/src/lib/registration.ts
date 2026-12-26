import type { SiteCredentials } from './siteCredentials';

/** Frontend-only helpers for registration and site setup. Backend rules (password policy, tenant ID uniqueness) are unresolved; see docs/API.md. */

/** `company` is the workspace's company name. It comes from the backend and is optional: sign-up does not ask for it. */
export interface Account { firstName: string; lastName: string; email: string; phone: string; tenantId: string; company?: string }
export interface Site { name: string; location: string; phone: string; /** Generated when the site is created. */ credentials?: SiteCredentials }

export const MIN_PASSWORD_LENGTH = 8;
const TENANT_PATTERN = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

/** Lowercase letters, numbers and single hyphens, trimmed to the 30-character limit. */
export function slugifyTenantId(source: string): string {
  return source
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/g, '');
}

/** Keeps typed tenant IDs in the allowed alphabet while the user edits. */
export function sanitizeTenantId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-{2,}/g, '-').slice(0, 30);
}

export const normalizePhone = (value: string) => value.replace(/[\s().-]/g, '');

export const validators = {
  firstName: (v: string) => (v.trim() ? '' : 'Enter your first name.'),
  lastName: (v: string) => (v.trim() ? '' : 'Enter your last name.'),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.'),
  phone: (v: string) => (/^\+?\d{10,15}$/.test(normalizePhone(v)) ? '' : 'Enter a valid phone number (10–15 digits).'),
  password: (v: string) => (v.length < MIN_PASSWORD_LENGTH ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : ''),
  tenantId: (v: string) => (v.length < 3 ? 'Use at least 3 characters.' : TENANT_PATTERN.test(v) ? '' : 'Use letters, numbers and single hyphens; start and end with a letter or number.'),
  required: (label: string) => (v: string) => (v.trim().length < 2 ? `Enter ${label}.` : ''),
};
