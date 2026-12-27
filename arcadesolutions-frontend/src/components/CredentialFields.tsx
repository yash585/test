import { useRef, useState } from 'react';
import { Button, Modal } from '@ds/index';
import type { SiteCredentials } from '../lib/siteCredentials';

function CopyButton({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const copy = () => {
    void navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  };
  return <Button variant="tertiary" icon={copied ? 'check' : 'copy'} iconPosition="only" aria-label={copied ? `${label} copied` : `Copy ${label}`} onClick={copy} />;
}

/** Site ID and password as copyable rows. */
export function CredentialFields({ credentials }: { credentials: SiteCredentials }) {
  const rows = [{ label: 'Site ID', value: credentials.siteId }, { label: 'Password', value: credentials.password }];
  return <dl className="credential-list">
    {rows.map((r) => <div className="credential-row" key={r.label}>
      <dt>{r.label}</dt>
      <dd><code className="credential-value">{r.value}</code><CopyButton label={r.label} value={r.value} /></dd>
    </div>)}
  </dl>;
}

/**
 * Popup that shows a site's credentials. Opened from the site details after the admin confirms their password.
 * "Regenerate password" asks for confirmation, then replaces the password (the Site ID stays); the Windows app at the site must sign in again with the new one.
 */
export function SiteCredentialsDialog({ open, siteName, credentials, onRegenerate, onClose }: { open: boolean; siteName: string; credentials: SiteCredentials; onRegenerate: () => void; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return <Modal open={open} onClose={() => setConfirming(false)} tone="warning" icon="refresh-cw" width={480} title="Regenerate password?"
      description={`${siteName} gets a new password and the old one stops working. The Windows app at this site is signed out and needs the new password to sign in again. The Site ID does not change.`}
      primary={{ label: 'Regenerate', onClick: () => { onRegenerate(); setConfirming(false); } }} secondary={{ label: 'Cancel', onClick: () => setConfirming(false) }} />;
  }
  return <Modal open={open} onClose={onClose} tone="info" icon="key-round" width={480} title="Site credentials"
    description={`The Windows app signs in to ${siteName} with this Site ID and password. Share them only with the person setting up the collector.`}
    primary={{ label: 'Done', onClick: onClose }} secondary={{ label: 'Regenerate password', onClick: () => setConfirming(true) }}>
    <CredentialFields credentials={credentials} />
  </Modal>;
}
