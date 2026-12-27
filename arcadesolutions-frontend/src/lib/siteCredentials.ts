/**
 * Site credentials: when a site is created, the portal generates a Site ID and password. The Windows collector app signs in to that
 * site with them; there are no per-person logins or roles for the site. The admin can view them again from the site's details.
 * Frontend-only: real generation, storage and the reveal call belong to the backend (see docs/API.md).
 */

export interface SiteCredentials { siteId: string; password: string }

/**
 * A Site ID is built from the company name, the site name and a short scrambled suffix, all lowercase, for example
 * `elecdesign-nashik-plant-k7m4`. It is never an email address, and it is unique across every tenant and site (the backend
 * enforces that; the portal also avoids the IDs it already knows). The suffix keeps it unguessable from the names alone.
 */
export const SITE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+){2,}$/;
export const isSiteId = (value: string) => SITE_ID_PATTERN.test(value.trim().toLowerCase());

const slug = (text: string, max: number) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/g, '');

/** No look-alike characters (0/O, 1/I/l) so they are easy to read out and type. */
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const PASSWORD_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

function pick(alphabet: string, length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** A fresh `xxxx-xxxx-xxxx` password (used to regenerate; the Site ID never changes). */
export const generateSitePassword = () => [pick(PASSWORD_ALPHABET, 4), pick(PASSWORD_ALPHABET, 4), pick(PASSWORD_ALPHABET, 4)].join('-');

/**
 * `<company>-<site>-<suffix>` (lowercase; the company part is the first word of the company name) and a `xxxx-xxxx-xxxx` password.
 * `taken` lists Site IDs already in use so the new one is unique.
 */
export function generateSiteCredentials(companyName: string, siteName: string, taken: string[] = []): SiteCredentials {
  const base = `${slug(companyName.trim().split(/\s+/)[0] ?? '', 12) || 'company'}-${slug(siteName, 20) || 'site'}`;
  let siteId = `${base}-${pick(ID_ALPHABET, 4)}`;
  while (taken.includes(siteId)) siteId = `${base}-${pick(ID_ALPHABET, 4)}`;
  return { siteId, password: generateSitePassword() };
}
