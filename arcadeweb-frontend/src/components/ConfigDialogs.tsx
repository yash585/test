import { useEffect, useRef, useState } from 'react';
import { Dropzone, FileItem, Input, Modal } from '@ds/index';
import { AuthError } from '../auth/types';
import { checkToml, downloadText, formatBytes, type ConfigFile } from '../lib/configFiles';
import { TomlView } from './TomlView';

/** Read-only, colour-formatted view of a config file. */
export function ConfigPreviewDialog({ file, onClose }: { file: ConfigFile | null; onClose: () => void }) {
  return <Modal open={!!file} onClose={onClose} tone="info" icon="file-text" width={960} className="config-modal" title={file?.name ?? ''} description={file ? `${file.siteName} · ${file.plcName}` : undefined}
    primary={{ label: 'Download', onClick: () => file && downloadText(file.name, file.content) }} secondary={{ label: 'Close', onClick: onClose }}>
    {file && <TomlView code={file.content} />}
  </Modal>;
}

/** Replace a PLC's existing config file with an uploaded .toml. The new file keeps the convention name. */
export function ConfigReplaceDialog({ file, open, onClose, onSave }: { file: ConfigFile; open: boolean; onClose: () => void; onSave: (plcId: string, content: string, uploadedName: string) => void | Promise<void> }) {
  const [picked, setPicked] = useState<{ name: string; size: number; content: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async (files: File[]) => {
    const chosen = files[0];
    const text = await chosen.text();
    const problem = checkToml(chosen.name, text);
    setError(problem); setPicked(problem ? null : { name: chosen.name, size: chosen.size, content: text });
  };

  return <Modal open={open} onClose={onClose} tone="info" icon="upload" width={480} title="Replace config file"
    description={`${file.siteName} · ${file.plcName}. The current file (${formatBytes(file.bytes)}) is replaced and keeps its name.`}
    primary={{ label: 'Replace file', disabled: !picked, loading: busy, onClick: async () => {
      if (!picked || busy) return;
      setBusy(true); setError('');
      try { await onSave(file.plcId, picked.content, picked.name); onClose(); }
      catch (e) { setError(e instanceof Error ? e.message : 'We could not save the file. Try again.'); setBusy(false); }
    } }} secondary={{ label: 'Cancel', onClick: onClose }}>
    <div className="dialog-fields">
      {picked
        ? <><FileItem name={picked.name} meta={formatBytes(picked.size)} onRemove={() => { setPicked(null); setError(''); }} />{error && <p className="dialog-note" role="alert">{error}</p>}</>
        : <Dropzone size="compact" multiple={false} accept=".toml" error={!!error} title="Drop a .toml file here" supportText={error || 'Max 256 KB • or '} linkText="Browse" onFiles={pick} />}
      <p className="dialog-note">Saved as <code>{file.name}</code></p>
    </div>
  </Modal>;
}

/** Asks for the signed-in user's password before a sensitive file action. */
export function PasswordConfirmDialog({ open, description, onClose, onConfirm }: { open: boolean; description: string; onClose: () => void; onConfirm: (password: string) => Promise<void> }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  // the design-system Modal focuses its panel when it opens; move focus on to the field
  useEffect(() => { if (!open) return; const id = window.setTimeout(() => form.current?.querySelector('input')?.focus(), 60); return () => window.clearTimeout(id); }, [open]);

  const submit = async () => {
    if (busy) return;
    if (!password) { setError('Enter your password.'); return; }
    setBusy(true); setError('');
    try { await onConfirm(password); }
    catch (e) { setError(e instanceof AuthError ? e.message : 'We could not confirm your password. Try again.'); setBusy(false); }
  };

  return <Modal open={open} onClose={onClose} tone="info" icon="lock" width={400} title="Confirm your password" description={description}
    primary={{ label: 'Confirm', loading: busy, onClick: submit }} secondary={{ label: 'Cancel', onClick: onClose }}>
    <form ref={form} className="dialog-fields" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate>
      <Input label="Password" type="password" autoComplete="current-password" required placeholder="Enter your password" value={password}
        onChange={(e) => { setPassword(e.target.value); setError(''); }} status={error ? 'error' : 'default'} hint={error || undefined} />
    </form>
  </Modal>;
}
